import "server-only";
import { Redis } from "@upstash/redis";
import fs from "node:fs";
import path from "node:path";

/**
 * Tiny key-value layer.
 * - On Vercel: Upstash Redis (env vars are added automatically when you connect
 *   an Upstash Redis store from the Vercel Marketplace).
 * - Locally without Redis: an in-memory store mirrored to .data/db.json.
 */
export interface KV {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, opts?: { nx?: boolean }): Promise<boolean>;
  del(key: string): Promise<void>;
  sadd(key: string, member: string): Promise<void>;
  srem(key: string, member: string): Promise<void>;
  smembers(key: string): Promise<string[]>;
  mget<T>(keys: string[]): Promise<(T | null)[]>;
  hset(key: string, field: string, value: string): Promise<void>;
  hgetall(key: string): Promise<Record<string, string>>;
  lpush(key: string, value: unknown, cap: number): Promise<void>;
  lrange<T>(key: string, count: number): Promise<T[]>;
}

// Vercel may prefix these with the store name (e.g. MURDERMYSTERYRUN_KV_REST_API_URL), so match by suffix.
function env(...suffixes: string[]) {
  for (const s of suffixes) if (process.env[s]) return process.env[s];
  for (const s of suffixes) {
    const k = Object.keys(process.env).find((key) => key.endsWith(`_${s}`) && !key.includes("READ_ONLY"));
    if (k && process.env[k]) return process.env[k];
  }
  return undefined;
}
const url = env("KV_REST_API_URL", "UPSTASH_REDIS_REST_URL");
const token = env("KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN");

export const usingRedis = Boolean(url && token);

function redisKV(): KV {
  const r = new Redis({ url: url!, token: token! });
  return {
    async get<T>(key: string) {
      return ((await r.get(key)) as T) ?? null;
    },
    async set(key, value, opts) {
      const res = opts?.nx ? await r.set(key, value, { nx: true }) : await r.set(key, value);
      return res === "OK";
    },
    async del(key) {
      await r.del(key);
    },
    async sadd(key, member) {
      await r.sadd(key, member);
    },
    async srem(key, member) {
      await r.srem(key, member);
    },
    async smembers(key) {
      return ((await r.smembers(key)) as string[]) ?? [];
    },
    async mget<T>(keys: string[]) {
      if (!keys.length) return [];
      return (await r.mget(...keys)) as (T | null)[];
    },
    async hset(key, field, value) {
      await r.hset(key, { [field]: value });
    },
    async hgetall(key) {
      const res = (await r.hgetall(key)) as Record<string, unknown> | null;
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(res ?? {})) out[k] = typeof v === "string" ? v : JSON.stringify(v);
      return out;
    },
    async lpush(key, value, cap) {
      await r.lpush(key, value);
      await r.ltrim(key, 0, cap - 1);
    },
    async lrange<T>(key: string, count: number) {
      return (await r.lrange(key, 0, count - 1)) as T[];
    },
  };
}

type Mem = { kv: Record<string, unknown> };
const g = globalThis as unknown as { __mem?: Mem };
const FILE = path.join(process.cwd(), ".data", "db.json");

function memKV(): KV {
  if (!g.__mem) {
    try {
      g.__mem = JSON.parse(fs.readFileSync(FILE, "utf8"));
    } catch {
      g.__mem = { kv: {} };
    }
  }
  const m = g.__mem!;
  const save = () => {
    try {
      fs.mkdirSync(path.dirname(FILE), { recursive: true });
      fs.writeFileSync(FILE, JSON.stringify(m));
    } catch {
      /* read-only FS (e.g. Vercel without Redis) — keep in memory only */
    }
  };
  const clone = <T,>(v: unknown) => (v === undefined ? null : (JSON.parse(JSON.stringify(v)) as T));
  return {
    async get<T>(key: string) {
      return clone<T>(m.kv[key]);
    },
    async set(key, value, opts) {
      if (opts?.nx && key in m.kv) return false;
      m.kv[key] = clone(value);
      save();
      return true;
    },
    async del(key) {
      delete m.kv[key];
      save();
    },
    async sadd(key, member) {
      const s = new Set((m.kv[key] as string[]) ?? []);
      s.add(member);
      m.kv[key] = [...s];
      save();
    },
    async srem(key, member) {
      m.kv[key] = ((m.kv[key] as string[]) ?? []).filter((x) => x !== member);
      save();
    },
    async smembers(key) {
      return [...((m.kv[key] as string[]) ?? [])];
    },
    async mget<T>(keys: string[]) {
      return keys.map((k) => clone<T>(m.kv[k]));
    },
    async hset(key, field, value) {
      const h = (m.kv[key] as Record<string, string>) ?? {};
      h[field] = value;
      m.kv[key] = h;
      save();
    },
    async hgetall(key) {
      return { ...((m.kv[key] as Record<string, string>) ?? {}) };
    },
    async lpush(key, value, cap) {
      const l = (m.kv[key] as unknown[]) ?? [];
      l.unshift(clone(value));
      m.kv[key] = l.slice(0, cap);
      save();
    },
    async lrange<T>(key: string, count: number) {
      return clone<T[]>(((m.kv[key] as unknown[]) ?? []).slice(0, count)) ?? [];
    },
  };
}

export const kv: KV = usingRedis ? redisKV() : memKV();
