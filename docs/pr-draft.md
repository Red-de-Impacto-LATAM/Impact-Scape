## What this PR does

Provide ES/EN/PT interface copy and improve the language switcher with native language names, visible labeling, pending state and responsive wrapping. Preserve the current route, all query values and section hash during a language change.

Issue: add the actual translation issue number before opening the PR. No issue number has been invented.

## How to test

1. Run npm ci, npm run build, npm run typecheck, npm run lint and node scripts/check-translations.mjs.
2. Run npm run dev; inspect /es, /en and /pt and their login, members, orgs and orgs/test-org routes at phone and desktop widths.
3. Open /es/orgs/test-org?country=Chile&country=Peru&q=educaci%C3%B3n#details, switch EN → PT → ES, and verify both countries, search text, profile path and hash remain.
4. Tab to the language menu; check focus visibility, translated labels and no clipping.

## Screenshots

Capture the applied branch in ES, EN and PT before submitting the PR. No screenshot is claimed attached here.

## Scope limits

Main still contains placeholder screens. Of the 104 message keys per language, 21 are used in this scaffold; remaining keys are draft copy for planned screens. Full reference-prototype inventory, finished form/map layout testing and RIL language review remain outstanding. No private Mapping exports are included.

## Checklist

- [ ] Applied on feature/translation and updated from main in the actual repository
- [x] Local lint, build, typecheck and catalog checks pass
- [x] No tokens, passwords or real member exports in this code package
- [x] New fixed text is in all three message files
- [ ] Actual GitHub issue linked and screenshots attached
