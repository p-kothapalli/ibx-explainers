# Research and accuracy

## Step 0 — the requirement

For a feature, requirement, user story, epic, or POC, read the requirement before
any code: the user story, epic, BRD, GUS work item, design prompt, or
`requirements/` file. Extract:

- the persona and the problem they have today;
- the rules, in "when X, then Y" form;
- acceptance criteria and success measures;
- what is out of scope or does not change;
- open questions and who owns each.

Cite the requirement first in the outline. Code research then **confirms**
behaviour. When code and requirement disagree, list it under "Decisions needed"
on the page; do not pick one silently.

## Source order

1. Requirement documents (step 0), then repository code, tests, configuration, requirements, and current design records.
2. The user or accountable owner when repository sources conflict.
3. Connected official documentation tools.
4. Official vendor documentation and release notes.
5. Attributed vendor announcements, standards, and papers.

Do not use a model’s memory for product names, statuses, dates, versions, limits, or numbers.

## IBX structural research

- Apex, OmniStudio, objects, fields, Flows, FlexiPages, and LWC bundles: use `sf_deps.py` first. It lives in the Salesforce repo: `../IBXQA/scripts/dependency-graph/sf_deps.py` from `IBX-Explainers` (subcommands `callers`, `callees`, `tests`, `impact`, `survey`, `stats`; run `--help`). The org index sees deployed components only.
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
