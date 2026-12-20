# Impact Scape: Ecosystem Mapping

A multilingual (Spanish, English, Portuguese), open-source web app that maps the organizations supporting impact entrepreneurship in Latin America and the Caribbean. Built for [Red de Impacto LATAM](https://redimpacto.org) (RIL).

**Status:** planning and design. This README describes the plan, not finished features.

## What we're building

- **Ecosystem map views** with filters such as country, SDG and role
- **Organization profiles** with a connection request that goes through RIL
- **Free and member access:** guests get a free view; RIL members sign in for the full view and RIL's Power BI dashboard
- **Contact forms** for requesting a connection (members) or more data (non-members)
- **Multilingual questionnaire** for organizations joining the map
- **Embeddable preview** for the Mapeo page on redimpacto.org

## How it works

Airtable stays the source of truth, so RIL staff edit data there and never touch code. A scheduled job syncs it to the app.

| Part | Proposed choice |
|---|---|
| Framework | Next.js (TypeScript) |
| Languages | next-intl (ES/EN/PT) |
| Sign-in | Auth.js, email-based (method not final) |
| Data sync | Scheduled GitHub Action |
| Hosting | Vercel free tier |

## Data and privacy

The code is public; the data is not.

- Only fields on an agreed allow-list are published, per access level
- Internal fields (contacts, revenue, evaluations) stay in Airtable
- Member-only data, data exports and API tokens are never committed to this repo
## Run it locally

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
git clone https://github.com/Red-de-Impacto-LATAM/impact-scape.git
cd impact-scape
npm install
cp .env.example .env         # then fill in the values (ask in Slack)
npm run dev
```

Open http://localhost:3000. It redirects to `/es`. Use the language menu in the header, or go to `/en` or `/pt`.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app locally with live reload |
| `npm run build` | Production build (run before opening a PR) |
| `npm run lint` | Checks code style |
| `npm run typecheck` | Checks TypeScript types |

## Where things go

| Folder | What's in it |
|---|---|
| `app/[locale]/` | Pages. Each folder is a URL: `orgs/` is `/es/orgs`, `orgs/[id]/` is an org profile, `login/`, `members/` |
| `components/` | Reusable pieces (header, forms, cards). One component per file |
| `messages/` | All fixed text, one file per language (`es.json`, `en.json`, `pt.json`). Same keys in each |
| `i18n/` | Language setup. Use `Link` and `useRouter` from `@/i18n/navigation`, not from `next/link` |
| `lib/config.ts` | Settings RIL hasn't decided yet (session length, login mode, visible fields) |
| `lib/` | Shared code, such as the Airtable connection (`lib/airtable/`) and the contact form's validation and email (`lib/contact/`) |
| `app/api/` | Server endpoints. `api/contact/` receives the "Contact us" form; `api/dev/` is for local testing only |
| `prototype/` | The static HTML prototype. Reference only, don't build features in it |

## Contact form setup

The "Contact us" banner (on `/login`, and both versions on `/contact-preview`) sends to Airtable, email, or both. Pick with `contact.target` in `lib/config.ts`.

**Airtable.** The form writes to the "Getting started" table. Column names live only in `CONTACT_FIELDS` in `lib/airtable/fields.ts`, and the base, token and table come from the `AIRTABLE_MAPPING_*` variables, so pointing at RIL's table is an `.env` change (plus that one mapping if the columns differ).

| Form field | Column | Type |
|---|---|---|
| Name | `Name` | single line text (existing) |
| Message | `Description` | long text (existing) |
| What do you need? | `Section` | single select (existing). Options must be exactly: `Investment opportunities`, `Full ecosystem dataset`, `Custom report`, `Use RIL services`, `Something else` |
| Email | `Email` | email (add) |
| Organization | `Organization` | single line text (add) |
| Language | `Language` | single select: `es`, `en`, `pt` (add) |
| Source | `Source` | single select: `contact`, `data-request` (add) |

Create a token with `data.records:write` on that base only, then set `AIRTABLE_MAPPING_BASE_ID` (`app…`), `AIRTABLE_MAPPING_TOKEN` and `AIRTABLE_MAPPING_TABLE` (the table's `tbl…` ID) in `.env`. Both IDs are in the Airtable URL, `airtable.com/appXXXX/tblXXXX/...`; the code finds them even if you paste more of the URL.

**Two tokens: one reads, one writes.** `AIRTABLE_MAPPING_TOKEN` is the write token, and the contact form uses it to create rows. Set `AIRTABLE_MAPPING_READ_TOKEN` (scope `data.records:read` only) and every read in the app uses that one instead, so a bug in read code can't change RIL's data.

**The table is shared.** The contact form writes to the table in `AIRTABLE_MAPPING_TABLE`, the same variable the org map reads. Today that is a test table. Before pointing these variables at RIL's orgs base, give the contact form its own table setting, or submissions would be written into the orgs table.

**Test writes** go only to a test base of your own, never to RIL's bases.

**Email.** Uses [Resend](https://resend.com). Fill `RESEND_API_KEY`, `EMAIL_FROM` and `RIL_NOTIFY_EMAIL`. While testing, use `onboarding@resend.dev` as sender and your own Resend account email as recipient. For RIL's address, RIL must verify its domain in Resend (DNS records).

## Working together

- Never work on `main`. Create a branch from `main` named `feature/<what-it-does>`, and open a pull request into `main` when it's ready.
- One GitHub issue per task. Write `Closes #<issue>` in the PR so it closes the issue.
- Fixed text goes in `messages/*.json`, never straight into a component.
- Tokens only go in `.env` (never committed) and in the hosting settings. Never in code, issues, PRs or Slack channels.
- There are two Airtable bases: the mapping base (orgs, and for now the contact form table) and the requests base (connection requests). Each has its own token, plus an optional read-only token for the mapping base. Both can write, so only server code may use them, and only the code that creates records (`requests.ts` and `contact.ts`) should call write functions. The contact form also writes with the mapping token (see "Contact form setup").

## Airtable connection (`lib/airtable/`)

All Airtable code lives in `lib/airtable/`. Features (login, org pages, connection requests) import from `@/lib/airtable` and never call Airtable themselves. Every file is server-only, so the tokens can't end up in the browser: importing it from a client component fails the build.

| File | What it does |
|---|---|
| `index.ts` | The only import you need: `import { getOrgs } from "@/lib/airtable"` |
| `fields.ts` | The Spanish Airtable column names, in one place. If RIL renames a column, change it here only |
| `orgs.ts` | Reads orgs from the mapping base and turns each record into a clean `Org` object |
| `requests.ts` | Writes member connection requests to the requests base |
| `contact.ts` | Writes "Contact us" form submissions to the contact table (see "Contact form setup") |
| `client.ts` | Low-level calls to the Airtable API (pages, retries, errors). Don't import it from features |
| `env.ts` | Reads the tokens and base IDs from `.env` and says which one is missing |

### Functions

| Function | Returns | Notes |
|---|---|---|
| `getOrgs()` | every org as `Org[]` | Cached for 1 hour, so Airtable isn't called on every page view |
| `getMemberOrgs()` | orgs where Miembro = Sí | Uses the same cache |
| `getOrgById(id)` | one `Org`, or `null` | `id` is the Airtable record ID (`rec...`), used in `/orgs/[id]` |
| `findMemberOrgByEmail(email)` | `{ id, name }` of the member org, or `null` | For sign-in. Ignores upper/lower case. Not cached. Never returns the emails |
| `createConnectionRequest({...})` | the new record ID | Writes one row to the Tasks table (Task, Description, Status = To do) |
| `createContactRecord({...})` | the new record ID | Writes one "Contact us" row (Name, Email, Organization, Section, Description, Language, Source) |

Example in a server component:

```tsx
import { getOrgs } from "@/lib/airtable";

export default async function Page() {
  const orgs = await getOrgs();
  return <p>{orgs.length} orgs</p>;
}
```

### Things to know

- **Private data stays out.** `Org` only has the columns listed in `ORG_FIELDS`, and we only ask Airtable for those columns. Contact emails are used for the sign-in check on the server and never returned.
- **Logo links expire** after a few hours (Airtable does this). Don't save `logoUrl` anywhere; show it straight away.
- **Rate limit:** Airtable allows 5 requests per second per base. If we go over, Airtable blocks for 30 seconds; the client waits and retries up to 3 times. The 1-hour cache keeps us far below the limit.
- **Use a view:** set `AIRTABLE_MAPPING_VIEW` to the view RIL publishes (name or `viw...` ID). Only orgs in that view are read, so RIL controls what's published from Airtable without a deploy. Without it, every row of the table is read (including incomplete sign-ups).
- **Read-only token:** if `AIRTABLE_MAPPING_READ_TOKEN` is set, every read uses it, so a bug in read code can't change RIL's data.
- **Wrong column name?** Airtable answers `422 UNKNOWN_FIELD_NAME`. Fix the name in `fields.ts`.
- **Writes:** test writes only go to a test base of your own, never to RIL's bases. Which table and columns RIL wants for connection requests is still to be confirmed. The same goes for contact form submissions: until RIL confirms its table, `AIRTABLE_MAPPING_*` must point at your test base.

### Test it locally (Windows PowerShell)

**1. Set up `.env`.** Run in the repo folder:

```powershell
Copy-Item .env.example .env
notepad .env
```

If you already have a `.env`, skip `Copy-Item` (it would overwrite yours) and copy any lines you're missing from `.env.example` instead.

Fill in these three (ask in Slack for the values):

| Line | What goes there | Where to find it |
|---|---|---|
| `AIRTABLE_MAPPING_BASE_ID` | The mapping base, starts with `app` | First part of the Airtable URL: `airtable.com/appXXXX/...` |
| `AIRTABLE_MAPPING_TOKEN` | The mapping token, starts with `pat` | Slack (privately). No quotes, no spaces |
| `AIRTABLE_MAPPING_TABLE` | The orgs table, starts with `tbl` | The part of the Airtable URL that starts with `tbl`: `airtable.com/appXXXX/tblXXXX/...` |

For the requests part, use **your own test base** (step 4), not RIL's. Save and close Notepad.

Every time you change `.env`, stop the app (`Ctrl+C`) and start it again (`npm run dev`). It only reads `.env` when it starts.

**2. Start the app** (leave this window open):

```powershell
npm install
npm run dev
```

**3. Check the reads.** Open a second PowerShell window and run:

```powershell
Invoke-RestMethod http://localhost:3000/api/dev/airtable-check | ConvertTo-Json -Depth 5
```

You should see `"ok": true` under `mapping`. If you see `ok: false`, the `type` tells you why:

| `type` | Meaning |
|---|---|
| `AUTHENTICATION_REQUIRED` | Token is wrong or empty |
| `INVALID_PERMISSIONS_OR_MODEL_NOT_FOUND` | Wrong base ID or table name, or the token has no access to that base |
| `UNKNOWN_FIELD_NAME` | A column name in `fields.ts` doesn't match Airtable |
| `Missing AIRTABLE_...` | That line in `.env` is empty, or you didn't restart `npm run dev` after editing |

To test the sign-in lookup, add an email (use one you know belongs to a member org, then a made-up one, which should give `null`):

```powershell
Invoke-RestMethod "http://localhost:3000/api/dev/airtable-check?email=someone@example.org" | ConvertTo-Json -Depth 5
```

**4. Make a test base for writes.** In your own Airtable account:

1. Create a base with a table called `Tasks` and these columns: `Task` (single line text, the first column), `Description` (long text), `Status` (single select with an option `To do`).
2. Create a personal access token at https://airtable.com/create/tokens with the scopes `data.records:read` and `data.records:write`, and give it access to this test base only.
3. In `.env`, set `AIRTABLE_REQUESTS_BASE_ID` to your test base ID (starts with `app`, it's in the base URL), `AIRTABLE_REQUESTS_TOKEN` to your new token, and `AIRTABLE_ALLOW_TEST_WRITES=true`.
4. Stop the app with `Ctrl+C` and run `npm run dev` again, so it reads the new values.

**5. Check the write:**

```powershell
Invoke-RestMethod -Method Post http://localhost:3000/api/dev/airtable-check | ConvertTo-Json -Depth 5
```

You should see `"ok": true` and a `createdRecordId`, and a new row "Connection: Test Org A → Test Org B" in your test table. Delete it afterwards.

**6. Before opening a PR,** set `AIRTABLE_ALLOW_TEST_WRITES=false` again and run:

```powershell
npm run lint
npm run typecheck
npm run build
```

The check page `/api/dev/airtable-check` only works with `npm run dev`. In a production build it answers 404.
