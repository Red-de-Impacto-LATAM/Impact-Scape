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
cp .env.example .env.local   # then fill in the values (ask in Slack)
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
| `lib/` | Shared code, such as the Airtable connection |
| `prototype/` | The static HTML prototype. Reference only, don't build features in it |

## Contact form setup

The "Contact us" banner (on `/login`, and both versions on `/contact-preview`) sends to Airtable, email, or both. Pick with `contact.target` in `lib/config.ts`.

**Airtable.** The form writes to the "Getting started" table. Column names live only in `lib/contact/fields.ts`, so pointing at another table is a one-file change.

| Form field | Column | Type |
|---|---|---|
| Name | `Name` | single line text (existing) |
| Message | `Description` | long text (existing) |
| What do you need? | `Section` | single select (existing). Options must be exactly: `Investment opportunities`, `Full ecosystem dataset`, `Custom report`, `Use RIL services`, `Something else` |
| Email | `Email` | email (add) |
| Organization | `Organization` | single line text (add) |
| Language | `Language` | single select: `es`, `en`, `pt` (add) |
| Source | `Source` | single select: `contact`, `data-request` (add) |

Create a token with `data.records:write` on that base only, then set `AIRTABLE_MAPPING_BASE_ID` (just the `app…` ID, not the URL), `AIRTABLE_MAPPING_TOKEN` and `AIRTABLE_MAPPING_TABLE` in `.env.local`.

**Email.** Uses [Resend](https://resend.com). Fill `RESEND_API_KEY`, `EMAIL_FROM` and `RIL_NOTIFY_EMAIL`. While testing, use `onboarding@resend.dev` as sender and your own Resend account email as recipient. For RIL's address, RIL must verify its domain in Resend (DNS records).

## Working together

- Never work on `main`. Create a branch from `main` named `feature/<what-it-does>`, and open a pull request into `main` when it's ready.
- One GitHub issue per task. Write `Closes #<issue>` in the PR so it closes the issue.
- Fixed text goes in `messages/*.json`, never straight into a component.
- Tokens only go in `.env.local` (never committed) and in the hosting settings. Never in code, issues, PRs or Slack channels.
- There are two Airtable tokens: one for the mapping base (orgs) and one for the requests base (connection requests). Both can write, so only server code may use them, and only the code that creates records should call write functions.
