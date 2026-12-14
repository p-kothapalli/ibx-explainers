# Quality gates

## Required checks

1. Metadata and cross-reference schema validation.
2. Confidentiality scan.
3. Source freshness scan.
4. Unit tests.
5. Real-browser checks at phone, tablet, and desktop widths in light and dark themes.
6. Axe WCAG 2 A/AA checks.
7. Horizontal overflow, stage bounds, and overlapping-label checks.
8. Every Try-it option, including the declared bad outcome.
9. Screenshots for every step and a contact sheet.
10. Human review of the first step, one middle step, and Try-it on phone and desktop.

## Understanding checks

For a page whose metadata names a `reader`, `npm run validate` also checks:

1. **Layout:** metadata `layout` matches `<html data-layout>`.
2. **Sources summary:** a stage page has a collapsed `sources-summary` whose item
   count equals metadata `sources` (error).
3. **Business reviewer:** every reader except `developer` names a
   `businessReviewer`; a page cannot leave draft until `businessReviewed` is set.
4. **Explain-back:** every metadata `remember` item appears in the page's
   `class="remember"` list.
5. **Jargon:** system terms from the translation table in the main story of an
   `exec`, `product-owner`, or `operations` page (warning).
6. **Reading level:** main story above about grade 10 (warning).

Checks 3–4 warn on a draft and fail a page leaving draft. The browser matrix
(check 7 above) covers the sticky stage's bounds and overflow at every width.

A heuristic is not proof. Before publication, ask the business reviewer to
explain the three "remember" items back after one read.

## Failure rules

- A browser that did not start is unverified, not passed.
- A 3D fallback during a page that requires 3D fails.
- An inaccessible control fails.
- A stale source fails or warns according to project configuration.
- A confidentiality finding blocks publication.
- A draft may remain internal with unresolved source warnings, but the report must list them.
- A business page without a recorded business review does not leave draft.
