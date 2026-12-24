# Translation handoff

## Scope and status
Prepared against the latest uploaded main snapshot, commit 1f9d3dd4ed65cd8629dc435b787383d7656fb164. The two supplied main ZIPs contain identical source files. No remote GitHub, Airtable or Notion changes have been made.

The current Next.js app has 21 active fixed strings. All are supplied in ES/EN/PT. The catalogs contain 104 matching keys in each language: the rest are draft copy for reference-prototype features that have not been implemented on main. A catalog entry alone does not build a form, login flow or map view. The full static reference-prototype inventory is not yet complete; this package must not be described as translating every reference-prototype string.

## Changes
- Visible language label and native language names, all sourced from message catalogs.
- Pending state and screen-reader status message; keyboard-visible focus and 44px minimum select height.
- Switching languages retains the current dynamic route, repeated query parameters, encoded search text and section hash. Use a string href: this installed next-intl version drops hash from object hrefs.
- Responsive header wrapping accommodates longer translated labels.
- 104-key interface translation CSV, with draft review status and uncertain terminology notes.
- Narrow gitignore exception for docs/interface-translations.csv only. Actual data exports remain ignored.

## Research applied
Based on the Figma Research screenshots supplied by Aisha: Keep for our web app / Fix or improve and Takeaways for member org pages. These call for understandable labels, visible controls, retained filters, and space for content. The switcher uses a visible label and full language names, retains filters, and wraps on narrow screens. The existing research did not evaluate mobile or keyboard behavior; the checks below extend that work for the current scaffold only. New map/profile designs are not part of this patch.

## Validation
- Catalog check: 104 matching nonempty keys per language; ICU syntax, plurals and interpolation variables.
- ESLint, production build and TypeScript checks pass.
- Chromium checked five existing routes (home, login, members, organizations, dynamic organization profile) in three languages at 320, 375, 768 and 1440 pixels: 60 combinations. All responded successfully; no horizontal overflow or clipped inspected text; no browser page errors.
- ES → EN → PT → ES on a dynamic profile retains repeated country filters, encoded search text and #details.
- Keyboard Tab reaches the select; visible focus is present; control height is 44px.
- Final production smoke checks confirm translated headings and message-based language names.

These checks cover the current scaffold. Login, map, profile details, request forms and Power BI are placeholders. Their finished translated layouts and workflows cannot yet be verified from this main snapshot. No claim is made about authentication, email delivery, screen readers, Airtable writes or translation approval.

## Remaining before the complete task can be marked done
1. Finish the full reference-prototype inventory, including view explanations, categories, offering options, SDG names, accessibility labels and dynamic messages.
2. Integrate and test those strings in the actual screens as teammates complete them. The repository README identifies prototype/ as reference only; the current original files have not been changed.
3. Have RIL or fluent reviewers confirm draft terminology and the two separate Mapping data CSV drafts. CSV structural validation is not a language review.
4. Apply this patch on feature/translation updated from main, link the actual GitHub issue, and open the PR using the repository template. Capture screenshots from the applied branch for the PR.
5. Attach the approved/draft-labeled artifacts to Notion together at the final handoff. Keep real Airtable CSVs out of GitHub.

## Local verification
npm ci
npm run build
npm run typecheck
npm run lint
node scripts/check-translations.mjs
npm run dev

In a fresh copy, npm run build generates PageProps/LayoutProps. Alternatively run npx next typegen before typecheck.
