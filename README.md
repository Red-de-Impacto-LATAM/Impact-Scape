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

## Working together

- Never work on `main`. Create a branch from `main` named `feature/<what-it-does>`, and open a pull request into `main` when it's ready.
- One GitHub issue per task. Write `Closes #<issue>` in the PR so it closes the issue.
- Fixed text goes in `messages/*.json`, never straight into a component.
- Tokens only go in `.env.local` (never committed) and in the hosting settings. Never in code, issues, PRs or Slack channels.
- There are two Airtable tokens: one for the mapping base (orgs) and one for the requests base (connection requests). Both can write, so only server code may use them, and only the code that creates records should call write functions.
