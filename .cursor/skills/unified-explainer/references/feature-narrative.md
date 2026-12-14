# Feature story

Use this order when a page explains a feature, requirement, user story, epic, or
POC to a business reader. It answers what a business reader always asks: what
changes, for whom, why, how we will know, and what they must decide. Markup is
in [page-anatomy.md](page-anatomy.md); words are in [writing.md](writing.md).

## Required order

| # | Part | Where | What it holds |
|---|---|---|---|
| 1 | **Answer** | hero | One sentence on what changes and for whom. A parts strip of 2–4 `Part — what it does` chips beside it. |
| 2 | **Status and prerequisites** | hero | Dated: draft, POC, built, or live; what must exist first. |
| 3 | **Sources summary** | under the hero | Collapsed; one item per metadata source. |
| 4 | **The big picture** | first step | 3–4 rows of `part — plain role`, matching the parts strip. |
| 5 | **The problem today** | step | Who is hurt and how, with a real or illustrative number. |
| 6 | **Before and after** | step | The same task, side by side. |
| 7 | **A day in the life** | step | One named persona follows one real request end to end. |
| 8 | **The rules in plain words** | step | "When X, the system does Y", with small multiples. |
| 9 | **What does not change** | step | What stays as it is, so no one fears a wider change. |
| 10 | **When it goes wrong** | step | The bad path and what the user sees. |
| 11 | **How we will know it worked** | step | Acceptance criteria and measures in business terms. |
| 12 | **Decisions needed** | step | Each with an owner and, when known, a due date. |
| 13 | **What to remember** | after the story | 3–6 items, equal to metadata `remember`. |
| 14 | **Technical appendix** | `<details class="appendix">` | Objects, classes, components, dependencies. |
| 15 | **Sources** | end | Full, visible, with checked dates. |

Parts 4–12 are the steps. Keep five to eight: merge parts (5 + 6, 9 + 10) or
drop one that has nothing to say, but never drop **Problem**, **Rules**,
**When it goes wrong**, or **Decisions needed**.

## Explain-back

Before writing, list the three to six things the reader must remember. Each must
appear in the hero or the big picture **and** in "What to remember". Record
them in metadata `remember`; the validator checks the list on the page.

## Headings

Each step heading is a business claim the reader could repeat:

- ✓ "Specialists see likely duplicates before they save"
- ✗ "Matching service architecture"

## Requirement first

Facts come from the requirement (user story, epic, BRD, GUS work item, or
`requirements/` file). Code confirms behaviour. When code and requirement
disagree, show it under **Decisions needed** instead of choosing silently.

## Persona

Use a role and a first name marked illustrative ("Dana, a Credentialing
Specialist (illustrative)"). Never use a real person's name or real provider,
member, or record data.
