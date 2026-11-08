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

## Failure rules

- A browser that did not start is unverified, not passed.
- A 3D fallback during a page that requires 3D fails.
- An inaccessible control fails.
- A stale source fails or warns according to project configuration.
- A confidentiality finding blocks publication.
- A draft may remain internal with unresolved source warnings, but the report must list them.
