# Impact Scape: Ecosystem Mapping

A multilingual (Spanish, English, Portuguese), open-source web app that maps the organizations supporting impact entrepreneurship in Latin America and the Caribbean. Built for [Red de Impacto LATAM](https://redimpacto.org) (RIL).

**Status:** planning and design. This README describes the plan, not finished features.

**Live site:** https://impact-scape.vercel.app (deploys automatically from `main`). Every pull request also gets its own preview link from Vercel, shown in the PR's checks and in a comment from the Vercel bot.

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
| `npm test` | Checks the connection request flow with mocked Airtable responses |

## Where things go

| Folder | What's in it |
|---|---|
| `app/[locale]/` | Pages. Each folder is a URL: `orgs/` is `/es/orgs`, `orgs/[id]/` is an org profile, `login/`, `members/` |
| `components/` | Reusable pieces (header, forms, cards). One component per file |
| `messages/` | All fixed text, one file per language (`es.json`, `en.json`, `pt.json`). Same keys in each |
| `i18n/` | Language setup. Use `Link` and `useRouter` from `@/i18n/navigation`, not from `next/link` |
| `lib/config.ts` | Settings RIL hasn't decided yet (session length, login mode, visible fields) |
| `lib/` | Shared code, such as the Airtable connection (`lib/airtable/`) and the contact form's validation and email (`lib/contact/`) |
| `app/api/` | Server endpoints. `api/inquiries/` receives the "Contact us" and "Request more data" forms; `api/dev/` is for local testing only |
| `prototype/` | The static HTML prototype. Reference only, don't build features in it |

## Contact form setup

The "Contact us" banner (on `/login`, and both versions on `/contact-preview`) and the "Request more data" button (on `/orgs`) send to Airtable, email, or both. Pick with `contact.target` in `lib/config.ts`.

**Airtable.** The form writes to the "Getting started" table. Column names live only in `CONTACT_FIELDS` in `lib/airtable/fields.ts`, and the base and token are the requests connection's (`AIRTABLE_REQUESTS_BASE_ID`, `AIRTABLE_REQUESTS_TOKEN`), with the table in `AIRTABLE_REQUESTS_CONTACT_TABLE`, so pointing at RIL's table is an `.env` change (plus that one mapping if the columns differ). The choices in the "What do you need?" list are in `lib/contact/options.ts`.

| Form field | Column | Type |
|---|---|---|
| Name | `Name` | single line text (existing) |
| Message | `Description` | long text (existing) |
| What do you need? | `Section` | single select (existing). Options must be exactly: `Investment opportunities`, `Full ecosystem dataset`, `Custom report`, `Use RIL services`, `Something else` |
| Email | `Email` | email (add) |
| Organization | `Organization` | single line text (add) |
| Language | `Language` | single select: `es`, `en`, `pt` (add) |
| Source | `Source` | single select: `contact`, `data-request` (add) |

Use a token with `data.records:write` on that base only. In `.env`, set `AIRTABLE_REQUESTS_BASE_ID` (`app…`), `AIRTABLE_REQUESTS_TOKEN` and `AIRTABLE_REQUESTS_CONTACT_TABLE` (the table's `tbl…` ID). Both IDs are in the Airtable URL, `airtable.com/appXXXX/tblXXXX/...`; the code finds them even if you paste more of the URL. Going live is an `.env` change only: put RIL's values in those three variables.

**Test writes.** In development, set `AIRTABLE_ALLOW_TEST_WRITES=true` only with your own test base and a complete [protected base list](#protect-rils-airtable-bases-during-local-testing). To see the error message without sending, add `?simulate=fail` to the page URL in development.

**Email.** Uses [Resend](https://resend.com). Fill `RESEND_API_KEY`, `EMAIL_FROM` and `RIL_NOTIFY_EMAIL`. While testing, use `onboarding@resend.dev` as sender and your own Resend account email as recipient. For RIL's address, RIL must verify its domain in Resend (DNS records).

### "Request more data"

The "Request more data" button on `/orgs` opens a second form. It uses the same route (`/api/inquiries`), validation, Airtable writer and email as "Contact us", with `source: "data-request"`, and follows the same `contact.target` setting.

**Questions.** The list is `DATA_REQUEST_QUESTIONS` in `lib/contact/data-request-questions.ts`; the form, validation, Airtable and email all read it. To add a question:

1. Add an entry to the list, with `storage: "additional"`.
2. Add its `label` and `placeholder` under `RequestData.questions.<key>` in `messages/es.json`, `en.json` and `pt.json`.

Questions with `storage: "additional"` are saved as `Question: answer` lines in the `Additional answers` column, so no new Airtable column is needed. To give a question its own column, set `storage: "column"`, add its column name to `DATA_REQUEST_FIELDS.answers` in `lib/airtable/fields.ts`, and create the column.

**Airtable.** Data requests go to the same table as "Contact us", with `Source` set to `data-request`. Add these columns to that table (names are in `DATA_REQUEST_FIELDS`):

| Form field | Column | Type |
|---|---|---|
| Phone (optional) | `Phone` | phone or single line text |
| What data are you looking for? | `Data requested` | long text |
| What will you use it for? | `Intended use` | long text |
| Other questions | `Additional answers` | long text |

`Name`, `Email`, `Organization`, `Language` and `Source` are the columns from the table above. To keep data requests in a separate table, set `AIRTABLE_REQUESTS_DATA_TABLE` to that table's `tbl…` ID (same base). It needs the same columns except `Source`. Leave it unset to use the contact table.

## Working together

- Never work on `main`. Create a branch from `main` named `feature/<what-it-does>`, and open a pull request into `main` when it's ready.
- One GitHub issue per task. Write `Closes #<issue>` in the PR so it closes the issue.
- Fixed text goes in `messages/*.json`, never straight into a component.
- Tokens only go in `.env` (never committed) and in the hosting settings. Never in code, issues, PRs or Slack channels.
- Use separate server-only tokens for mapping reads, local test writes, and production connection requests. Limit each token to the base and access it needs. Contact submissions use the `AIRTABLE_REQUESTS_*` credentials and their own table setting.

## Airtable connection (`lib/airtable/`)

All Airtable code lives in `lib/airtable/`. Features (login, org pages, connection requests) import from `@/lib/airtable` and never call Airtable themselves. Every file is server-only, so the tokens can't end up in the browser: importing it from a client component fails the build.

| File | What it does |
|---|---|
| `index.ts` | The only import you need: `import { getOrgs } from "@/lib/airtable"` |
| `fields.ts` | The Spanish Airtable column names, in one place. If RIL renames a column, change it here only |
| `orgs.ts` | Reads orgs from the mapping base and turns each record into a clean `Org` object |
| `requests.ts` | Writes to the local form test table and the local diagnostic table |
| `production-requests.ts` | Writes to the configured production table from the server |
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
| `createProductionConnectionRequest({...})` | the new record ID, or `null` for incomplete configuration | Writes one row using the configured fields and values |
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
- **Writes:** local Airtable writes require a valid list of protected RIL base IDs. Use a token scoped to your own test base. The production connection request table and field mappings still need confirmation.

### Protect RIL's Airtable bases during local testing

Get the complete, current list of RIL base IDs from the project team through a private channel. In `.env.local`, set `AIRTABLE_PROTECTED_RIL_BASE_IDS` to those base IDs separated by commas. Use the full `app…` IDs without a trailing comma. Keep the list and credentials in your private environment file.

The member request form, Airtable diagnostic, and Contact Us form block local Airtable writes to every base in that list and any base set as `AIRTABLE_MAPPING_BASE_ID` or `AIRTABLE_CONNECTION_REQUESTS_BASE_ID`. A missing, empty, or malformed list blocks all local Airtable writes. Keep local writes disabled if the project team cannot confirm the complete list. You can still run `npm test` with mocked Airtable responses.

### Test the member connection form locally

1. In a base you control, set up `Connection Requests (Test)` using `TEST_REQUEST_FIELDS` in [the Airtable fields file](lib/airtable/fields.ts). Use a checkbox for consent and add **Pending** as a status option. If you use select fields for reason, meeting time, or language, use the exact [English form labels](messages/en.json) and language values from the fields file. Create a personal access token with `data.records:write` scoped only to this test base. [Airtable token setup](https://support.airtable.com/articles/9934989703-creating-personal-access-tokens)
2. In your private `.env.local`, set `AIRTABLE_CONNECTION_TEST_BASE_ID` to your `app…` ID, `AIRTABLE_CONNECTION_TEST_TABLE_ID` to your `tbl…` ID, and `AIRTABLE_CONNECTION_TEST_TOKEN` to that test token. Set `AIRTABLE_PROTECTED_RIL_BASE_IDS` as described above. [Finding Airtable IDs](https://support.airtable.com/articles/4688931572-Finding-Airtable-IDs)
3. Set `CONNECTION_REQUEST_TEST_REQUESTER_ORG` and `CONNECTION_REQUEST_TEST_TARGET_ORG` to two different test organization names. Set `CONNECTION_REQUEST_TEST_ENABLED=true`.
4. Start the server with `npm run dev -- --hostname 127.0.0.1`. Open `http://127.0.0.1:3000/en/orgs/connection-request-test` and send a request using sample contact details. A successful request appears in Airtable with status **Pending**. Airtable fills in **Request ID** and **Submitted At** automatically if you configure those fields in your test table.

The test server remembers a submission for 10 minutes after a confirmed or uncertain save. This prevents a repeat of the same submission on the running server. If the form cannot confirm a save, check Airtable before starting another request.

The loopback test gets both organization names from local settings. `npm test` uses fake credentials and mocked Airtable responses, so it can run without any Airtable setup.

### Production member connection requests

Production submissions are disabled. As reviewed at `426b6d9`, `feature/email-login` contains a sign-in preview. The production route denies submissions until it has a server-side session verifier. Keep `CONNECTION_REQUESTS_ENABLED=false` until login, duplicate protection, and RIL's configuration are ready.

The verifier must return the verified account email and the organization ID bound to that account. The submission route checks the current Airtable membership for that exact email and organization. It resolves the target by ID from the mapping directory and rejects requests to the member's own organization. The form email is used as contact information. The route also checks the browser origin against `CONNECTION_REQUESTS_ORIGIN`.

Set the production base, table, and scoped write token with `AIRTABLE_CONNECTION_REQUESTS_BASE_ID`, `AIRTABLE_CONNECTION_REQUESTS_TABLE`, and `AIRTABLE_CONNECTION_REQUESTS_TOKEN` in the hosting environment. Put the full public site origin, with no path or trailing slash, in `CONNECTION_REQUESTS_ORIGIN`.

- `AIRTABLE_CONNECTION_REQUESTS_FIELDS` is a single-line JSON object. Each value is an Airtable field ID or exact name. The keys are `requesterOrganization`, `targetOrganization`, `requesterName`, `email`, `phone`, `reason`, `meetingTime`, `details`, `consent`, and `language`. `status` and `submissionId` are optional mappings. A blank phone number is omitted from the row.
- `AIRTABLE_CONNECTION_REQUESTS_VALUES` is a single-line JSON object. `requesterOrganization` and `targetOrganization` each specify `name` for name text, `recordId` for ID text, or `linkedRecord` when the mapping record IDs are valid in the linked table. If the linked table uses different IDs, an organization-to-record lookup is needed. The `reason` object maps `partnership`, `funding`, `research`, `services`, and `other` to their exact Airtable values. The `meetingTime` object maps `nextMonth`, `nextThreeMonths`, and `noRush`. The `language` object maps `es`, `en`, and `pt`. If `status` is mapped to a field, include its initial value here too.

**Duplicate protection before launch.** The 10-minute local cache only covers a single running process. A production retry may hit another instance or arrive after a restart. Use shared persistent storage to claim a submission ID atomically, scoped to the verified member, and save the outcome and Airtable record ID. Replay the saved outcome when the same request is retried and reject reuse of the same ID with different content. A timeout can happen after Airtable saves a row. Keep that outcome pending for reconciliation and agree with RIL on a searchable submission ID or another way to match the row before any retry. The writer sends each create call once.

**Confirm with Mikael (Develop for Good project team).** Ask for the production base and table IDs, exact writable fields and types, allowed option values and initial status, and any fields Airtable fills automatically. Confirm how to match organization records if the requests table uses linked fields, how login binds accounts with access to multiple organizations, and who can receive requests. Agree on the duplicate storage and reconciliation process. Have the scoped token installed through the hosting secret settings.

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
3. In your private `.env.local`, set `AIRTABLE_REQUESTS_BASE_ID` to your test base ID, `AIRTABLE_REQUESTS_TOKEN` to your new test token, and `AIRTABLE_ALLOW_TEST_WRITES=true`. Set `AIRTABLE_PROTECTED_RIL_BASE_IDS` as described above.
4. Stop the app with `Ctrl+C` and run `npm run dev -- --hostname 127.0.0.1` so it reads the new values and only accepts local connections.

**5. Check the write:**

```powershell
Invoke-RestMethod -Method Post http://127.0.0.1:3000/api/dev/airtable-check -Headers @{ Origin = 'http://127.0.0.1:3000' } | ConvertTo-Json -Depth 5
```

You should see `"ok": true` and a `createdRecordId`, and a new row "Connection: Test Org A → Test Org B" in your test table. Delete it afterwards.

**6. Before opening a PR,** set `AIRTABLE_ALLOW_TEST_WRITES=false` again and run:

```powershell
npm run lint
npm run typecheck
npm run build
```

The check page `/api/dev/airtable-check` only works with `npm run dev`. In a production build it answers 404.

## Member sign-in

Members sign in with their organization email. RIL's rule: **RIL approves a member's first sign-up by hand, sign-in is automatic after that, and sessions last 1 week.**

How it works:

1. Someone enters their email on `/login`. We check it's a contact email of a member org in the mapping table (`E-mail (from Contactos)`, `Miembro = Sí`). If not, they're told to continue as a guest.
2. **First time:** we add a **Pending** row to the **Member access** table and email RIL (`RIL_NOTIFY_EMAIL`). Nobody gets in yet.
3. RIL changes **Status** to **Approved** in Airtable. From then on, the person enters their email, gets a sign-in link (works 15 minutes, once), and is signed in for 7 days.
4. RIL changes **Status** to **Revoked** to block someone. New links are refused, and an open session stops within 60 seconds.

Nothing is stored on the server: the sign-in link and the session cookie are signed with `AUTH_SECRET` (so they can't be faked), and the Member access table is the only list of who may sign in. Settings (`sessionDays`, `linkExpiryMinutes`, `accessCheckSeconds`) are in `lib/config.ts`. The code is in `lib/auth/` and `lib/airtable/member-access.ts`.

### Member access table

In the requests base (the same base as the contact table), a table with these columns. Names must match exactly (they're in `MEMBER_ACCESS_FIELDS` in `lib/airtable/fields.ts`):

| Column | Type |
|---|---|
| `Email` | Email (or single line text) |
| `Organization` | Single line text |
| `Organization ID` | Single line text (the org's `rec...` ID in the mapping table) |
| `Status` | Single select with exactly `Pending`, `Approved`, `Revoked` |
| `Language` | Single line text |
| `Last sign-in` | Date, with time, GMT |

Put its ID (`tbl...`) in `AIRTABLE_MEMBER_ACCESS_TABLE`.

### Settings

| Variable | Local `.env` | Hosting (Vercel) |
|---|---|---|
| `AUTH_SECRET` | Any random string, 32+ characters | A different random string, 32+ characters |
| `AIRTABLE_MEMBER_ACCESS_TABLE` | Your test table's ID, or empty to use the in-memory test table | RIL's Member access table ID |
| `RESEND_API_KEY`, `EMAIL_FROM` | Empty to use the local mailbox, or your Resend key | Resend key, `no-reply@redimpacto.org` |
| `RIL_NOTIFY_EMAIL` | Your own email | `vinculacion@redimpacto.org` |
| `AUTH_PUBLIC_URL` | Empty | The production site address (preview links work it out themselves) |
| `AUTH_TEST_MEMBER_EMAILS` | Your email, to test with your own inbox | Preview only, never Production |

Make a random `AUTH_SECRET` in PowerShell:

```powershell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
```

### Test it locally, no Airtable or Resend needed (Windows PowerShell)

Leave `AIRTABLE_MEMBER_ACCESS_TABLE` and `RESEND_API_KEY` empty and set `AUTH_SECRET` in `.env`. Then `npm run dev` and:

1. Open `http://localhost:3000/en/login`, enter `member@example.org`. It says RIL will review it.
2. Open `http://localhost:3000/api/dev/mailbox`: there's the email to RIL.
3. Approve it (this plays RIL's part): open `http://localhost:3000/api/dev/member-access?email=member@example.org&status=approved`
4. Enter `member@example.org` on the login page again. Open the mailbox, copy the sign-in link from the newest email, open it. You land on `/en/members`.
5. Open the same link again: it says the link was already used.
6. Revoke: open `http://localhost:3000/api/dev/member-access?email=member@example.org&status=revoked`, wait a minute, reload `/en/members`. You're sent to login.
7. `guest@example.org` is a non-member: it's told to continue as a guest.

The in-memory table and mailbox are emptied when you restart `npm run dev`. With `AUTH_MEMBER_PROVIDER=mock`, only `member@example.org` and `guest@example.org` are known (plus `AUTH_TEST_MEMBER_EMAILS`); otherwise the real mapping table is used.

## License

Impact Scape is open source under the [MIT License](LICENSE).
