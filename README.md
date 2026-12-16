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
