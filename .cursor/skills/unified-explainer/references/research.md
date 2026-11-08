# Research and accuracy

## Source order

1. Repository code, tests, configuration, requirements, and current design records.
2. The user or accountable owner when repository sources conflict.
3. Connected official documentation tools.
4. Official vendor documentation and release notes.
5. Attributed vendor announcements, standards, and papers.

Do not use a model’s memory for product names, statuses, dates, versions, limits, or numbers.

## IBX structural research

- Apex, OmniStudio, objects, fields, Flows, FlexiPages, and LWC bundles: use `scripts/dependency-graph/sf_deps.py` first. The org index sees deployed components only.
- JavaScript and TypeScript: use code-review-graph first.
- Source-only Salesforce work: fall back to repository search after the org graph returns nothing or cannot see the component.
- Dynamic Apex dispatch is absent from the org dependency index. Read the relevant Custom Metadata.

## External Salesforce facts

Use `salesforce-docs` first. Use Trailhead MCP only if it is connected and healthy. If neither can verify a fact, fetch an official Salesforce Help or Developer page. Mark anything else unverified.

## Sources

Each external source needs:

- a clear label;
- an HTTP(S) URL;
- the date checked;
- the fact or section it supports.

Internal sources use a repository path and optional line range. Do not put internal URLs on a public page.

## Whole-site fact audit

For each page:

1. inventory names, statuses, dates, limits, and numbers;
2. compare each claim with its source;
3. search sibling pages for the same wording;
4. update the checked date only when the source was actually read;
5. report facts that still need an owner.
