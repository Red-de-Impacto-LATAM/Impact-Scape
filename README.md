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

## Timeline

| When | Milestone |
|---|---|
| December 2026 | Foundation: repo, hosting, Airtable sync, languages, sign-in email |
| Late December to mid-January 2027 | Map views, profiles, request forms, free and member views |
| January 2027 | Power BI access, privacy rules, Mapeo preview, usability testing |
| February 2027 | QA, accessibility, handoff docs, Demo Day (by February 20) |

## Still open

- Sign-in method
- Whether the Power BI dashboard is linked or embedded, and how it handles languages
- Which fields are free and which are member-only
- License (for example MIT or Apache 2.0, RIL's choice)

## Out of scope

Online payments, the support toolbox, the research repository, replacing Airtable, and redesigning RIL's website.
