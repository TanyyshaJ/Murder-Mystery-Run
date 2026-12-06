import { PLANS, type PlanId } from "@/lib/config";
import { createEvent, deleteEvent, getEvent, getHost, log, saveEvent, setHostPassword, validCaseIds, type PaymentState } from "@/lib/db";
import { body, fail, json, requireOwner, str, validDate } from "@/lib/http";

export async function POST(req: Request) {
  if (!(await requireOwner())) return fail("Not signed in", 401);
  const b = await body(req);
  switch (str(b.type, 30)) {
    case "createEvent": {
      // The owner's free events: no payment needed, all cases available.
      const name = str(b.name, 80).trim();
      const date = str(b.date, 10);
      const plan = (str(b.plan, 10) in PLANS ? str(b.plan, 10) : "large") as PlanId;
      const caseIds = validCaseIds(b.caseIds);
      if (name.length < 3 || !validDate(date) || !caseIds.length) return fail("Name, date and at least one case are needed.");
      const ev = await createEvent({ hostId: "owner", name, date, plan, caseIds, comp: true });
      return json({ id: ev.id });
    }
    case "setPayment": {
      const ev = await getEvent(str(b.eventId, 60));
      if (!ev) return fail("Event not found", 404);
      const state = str(b.state, 10) as PaymentState;
      if (!["unpaid", "paid", "comp"].includes(state)) return fail("Bad state");
      ev.payment = { ...ev.payment, state, note: str(b.note, 200), at: state === "unpaid" ? null : Date.now() };
      await saveEvent(ev);
      await log(ev.id, "Owner", state === "unpaid" ? "marked the event unpaid" : `activated the event (${state})`);
      return json({ ok: true });
    }
    case "deleteEvent": {
      const ev = await getEvent(str(b.eventId, 60));
      if (!ev) return fail("Event not found", 404);
      await deleteEvent(ev);
      return json({ ok: true });
    }
    case "resetHostPassword": {
      const host = await getHost(str(b.hostId, 60));
      const pw = str(b.password, 100);
      if (!host) return fail("Host not found", 404);
      if (pw.length < 8) return fail("Password needs at least 8 characters.");
      await setHostPassword(host, pw);
      return json({ ok: true });
    }
  }
  return fail("Unknown action");
}
