## What this PR does

Adds ES/EN/PT interface catalogs and a translation sheet with source locations and review flags. Improves the app language switcher and adds a separate translated reference-prototype copy under `translation-preview/`. Original `prototype/` files are unchanged.

## How to test

1. Run `npm ci`, `node scripts/check-translations.mjs`, `npm run build`, `npm run lint`, and `npm run typecheck`.
2. Run `npm run dev` and switch languages on the existing app pages.
3. Open `translation-preview/index.html` in a browser. Follow the member/guest paths, switch languages, and inspect filters, map views and forms at wide and narrow widths.

Validation passed locally: 439 keys per language, build, lint, typecheck, 12 reference page/language combinations, available map views, selected forms, filter retention and internal language navigation. Details: `docs/browser-validation.json`.

## Notes

Translations remain drafts with uncertain terminology flagged for RIL review. Original prototype paid-report wording is outdated and flagged. The current app still has placeholder pages; this PR does not implement production map/authentication features. Mapping CSVs are private deliverables and are excluded from the repository.

## Screenshots

Attach cropped app/preview screenshots here, without unrelated windows or real member data.

## Checklist

- [x] Feature branch updated from the supplied main snapshot before changes
- [x] Build, lint, typecheck and catalog checks pass
- [x] New fixed text included in ES/EN/PT catalogs and sheet
- [x] No tokens, passwords or real Mapping records added
