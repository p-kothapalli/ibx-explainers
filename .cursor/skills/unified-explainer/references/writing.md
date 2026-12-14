# Writing

- Lead with the answer.
- Use five to eight steps, one idea per step.
- Make every heading a plain sentence that states what happens. For a business
  reader it states a **business** claim: "Specialists see likely duplicates
  before they save", not "Matching service architecture".
- Keep most step copy between 40 and 90 words.
- Use active voice, present tense, and mostly sentences under 20 words.
- Define a term in the sentence where it first appears.
- Use one name for one concept across copy, labels, diagrams, and traces.
- Attribute vendor claims.
- Date product statuses.
- Label invented records, names, counts, and outcomes as illustrative.
- Avoid hype and filler: seamless, robust, leverage, unlock, cutting-edge, simply, just, and basically.
- Aim for about grade 8–10 reading level in the main story for business readers.
- Do not use Inter, Roboto, Arial, or `system-ui` as the only font in a standalone visual.

## Plain words for business readers

For `exec`, `product-owner`, and `operations` readers (see
[audience.md](audience.md)):

- Use no system terms in the main story. Name things by the label the user sees
  on screen.
- If a term is unavoidable, define it in plain words in the sentence where it
  first appears.
- Put objects, classes, components, and code in the technical appendix.
- One analogy is allowed per part, in the big-picture rows only ("the panel is a
  spell-checker for addresses"). Everywhere else, describe the real thing. This
  relaxes visual-explainer's no-metaphor rule for business pages only.

| System term | Business wording |
|---|---|
| Apex class / trigger | automatic rule that runs when a record is saved |
| LWC / FlexiPage | screen component / record page |
| OmniScript | guided screen flow (or the form's name, e.g. "the PAR form") |
| Integration Procedure / DataRaptor / DataMapper | behind-the-scenes data step |
| write path / DML / insert | saving to Salesforce |
| SOQL query | looking up records |
| record Id / FacilityId | the record's system reference |
| batch / queueable | runs in the background |
| JSON / row data | what the form remembers for that row |
| API / service call | a request to Salesforce |
| similarity score / bigram | how alike two addresses look, as a percentage |
| fail open | if the check breaks, the user can still continue |

The validator warns when these terms appear outside the appendix and sources.

## Visual writing

- The first viewport gives the answer.
- One figure carries one claim.
- Arrows use verbs.
- Numbers receive a visual encoding or meaningful dimension.
- Use small multiples for cases.
- Motion explains change; it never decorates.
- Pair color with text, shape, or position.

## Simulation traces

- Each trace step has a short action and one result sentence.
- The last trace step says what happened and why it matters.
- Mark a bad outcome in text and form, not color alone.
- Include the selected inputs in the trace.
