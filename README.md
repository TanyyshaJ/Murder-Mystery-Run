# Mystery Run (working name)

A live murder mystery for run clubs. Hosts buy an event, pick cases and act as Game Master; team leads register with a join code; every lap releases the next evidence envelope.

## Roles
| Role | Signs in at | With |
|---|---|---|
| Owner (you) | `/owner` (not linked anywhere) | `OWNER_PASSWORD` |
| Host | `/host/login` | email + password they chose |
| Co-host | `/hq/login` | event code + 6-digit PIN from the host |
| Team lead | `/join` → `/e/CODE` | team name + pass key |

## Money
Hosts pay per event (Small ₹1,499 / 15 teams, Large ₹2,999 / 40 teams, 3 cases included, ₹299 per extra case).
Until online payments are added, hosts pay by UPI and you press **Mark paid** in `/owner`. Your own events are free.

## Environment variables (Vercel → Settings → Environment Variables)
- `OWNER_PASSWORD` – your private owner password
- `SESSION_SECRET` – long random string
- `PAYMENT_UPI_ID` – UPI ID hosts pay to (e.g. name@okhdfcbank)
- `CONTACT_WHATSAPP` – optional, your WhatsApp number with country code (e.g. 919876543210)
- `NEXT_PUBLIC_BRAND_NAME` – optional, the product name once decided
- Upstash Redis variables – added automatically by the Upstash integration. All data lives under the `mr:` key prefix.

## Content
Cases live in `lib/content/cases.json` (generated from the Case Library doc). Prices and points are in `lib/config.ts`.
