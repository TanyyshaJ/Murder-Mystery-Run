import { Fragment, type ReactNode } from "react";

/** Renders the small markdown-ish format used for the case files. */
function inline(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>,
  );
}

export function Doc({ body }: { body: string }) {
  const lines = body.split("\n");
  const out: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith("## ")) { out.push(<h2 key={i}>{l.slice(3)}</h2>); i++; continue; }
    if (l.startsWith("### ")) { out.push(<h3 key={i}>{l.slice(4)}</h3>); i++; continue; }
    if (l.startsWith("> ")) { out.push(<blockquote key={i}>{inline(l.slice(2))}</blockquote>); i++; continue; }
    if (l.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && lines[i].startsWith("- ")) items.push(lines[i++].slice(2));
      out.push(<ul key={`u${i}`}>{items.map((t, k) => <li key={k}>{inline(t)}</li>)}</ul>);
      continue;
    }
    if (l.startsWith("@ ")) {
      const rows: [string, string][] = [];
      while (i < lines.length && lines[i].startsWith("@ ")) {
        const [t, ...rest] = lines[i++].slice(2).split(" | ");
        rows.push([t, rest.join(" | ")]);
      }
      out.push(
        <div className="tl" key={`t${i}`}>
          {rows.map(([t, d], k) => (
            <div className="tl-row" key={k}>
              <span className="tl-time">{t}</span>
              <span>{d}</span>
            </div>
          ))}
        </div>,
      );
      continue;
    }
    const kv = /^\*\*([^*]+):\*\*\s*(.*)$/;
    const solo = l.match(/^\*\*([^*]+):\*\*\s*$/);
    if (solo) { out.push(<h4 key={i}>{solo[1]}</h4>); i++; continue; }
    if (kv.test(l)) {
      const rows: [string, string][] = [];
      while (i < lines.length && kv.test(lines[i]) && !/:\*\*\s*$/.test(lines[i])) {
        const m = lines[i++].match(kv)!;
        rows.push([m[1], m[2]]);
      }
      out.push(
        <dl key={`d${i}`}>
          {rows.map(([k, v], n) => (
            <Fragment key={n}>
              <dt>{k}</dt>
              <dd>{v || "—"}</dd>
            </Fragment>
          ))}
        </dl>,
      );
      continue;
    }
    out.push(<p key={i}>{inline(l)}</p>);
    i++;
  }
  return <div className="doc">{out}</div>;
}
