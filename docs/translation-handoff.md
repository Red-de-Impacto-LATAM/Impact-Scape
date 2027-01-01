# Translation handoff

## Deliverables and scope

Prepared from the supplied main snapshot (1f9d3dd4ed65cd8629dc435b787383d7656fb164) and the tested 104-key translation patch. The app's `messages/*.json` files now have 146 matching keys per language, including the contact form text added in PR #9. The interface sheet has 439 rows: 104 for the app and 335 used only by the reference preview. It does not include the contact form text yet. The 21 active fixed strings in the current Next.js scaffold remain translated. Additional keys cover reference navigation, categories, view descriptions, profile labels, form options, tooltips, dynamic fragments, and messages. The interface sheet includes source locations and draft-review notes.

The original `prototype/` files are unchanged. `translation-preview/` is a separate, localized copy for layout and interaction review, as requested by the task. Open its `index.html` in a browser and use the visible language selector. This copy does not implement authentication, emails, real data writes, or new production map features. The original illustrative organization names and generated record values remain unchanged; visible country/category labels are localized.

## App changes

- Visible language label and native language names sourced from catalogs.
- Keyboard focus, 44px select height, pending status, and responsive header wrapping.
- Locale switching retains routes, repeated query parameters, encoded searches and hashes.
- Fixed interface copy sheet: `docs/interface-translations.csv`.
- A narrow gitignore exception permits that interface sheet; actual data exports remain ignored.

## Reference preview

- Language control and draft status on all four copied HTML pages.
- Static and dynamically rendered text, menu options, forms and confirmation states use ES/EN/PT draft copy.
- Option values retain original English identifiers so the prototype filter logic continues to work.
- Language changes retain the selected filter; internal page links carry the chosen language while keeping guest mode and hashes.
- The localization overlay is for this reference preview. Production features should use `messages/*.json` with the existing next-intl setup.

## Research applied

The supplied Figma Research takeaways call for visible controls, understandable labels, retained filters and room for results. The language controls use full language names and visible labels. The app header wraps at narrow widths. Original map/profile designs were preserved rather than redesigned as part of the translation task.

## Validation on 2026-12-26

- 146 nonempty matching keys per language in `messages/*.json` (rechecked on 2026-12-30 after merging `main`); ICU syntax and variable consistency pass.
- Production build, ESLint and TypeScript checks pass.
- Four copied HTML pages checked in ES/EN/PT (12 page/language combinations), plus each available map view and selected modal/form interactions. No JavaScript page errors detected.
- Language control checked at widths 320, 375, 768 and 1440. No page horizontal overflow detected on the initial reference states tested at those widths. This is not a complete audit of every chart or modal combination.
- Country filter, guest-mode query, section hash and language on internal navigation checked.
- Prior scaffold route/layout results are retained in `docs/browser-validation.json`.
- External requests were blocked for prototype tests. Power BI, externally hosted forms, fonts and images were not validated. Screen-reader testing has not been performed.

## Review flags

All new wording is a draft for RIL/native-language review, not a certified translation. Particular terms to confirm are ecosystem builders, family office, advocacy, parent institution, and the shortened SDG labels. Source field identifiers are illustrative; this work does not rename any live Airtable fields.

The original lifecycle description mentions a paid report. This conflicts with the current no-paid-version decision. It is preserved as reference-source wording and explicitly flagged in the sheet; RIL should approve replacement copy before this wording is used in production. Category counts, organization counts, years and map statistics in the reference are illustrative, not verified live figures.

## Private Mapping CSVs

`English_RIL_Mapping.csv` and `Portuguese_RIL_Mapping.csv` are separate private deliverables (580 rows, 84 columns each). They are not included in this code package or repository. Preserve record order, identifiers, names, links, contacts and source blanks. The separate Mapping review ZIP contains terminology and source-ambiguity flags. Long narratives still need language review; structural validation does not establish semantic accuracy.

## Publishing

Apply the supplement only after the earlier tested patch on `feature/translation`, then review the diff, commit, push, and open the PR. The user controls remote publication and attaches the private Mapping CSVs through the agreed private task handoff. This generated package does not itself push, create a PR, update Notion or change Airtable.
