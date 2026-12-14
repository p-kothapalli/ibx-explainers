# Audience

Every explainer names one **primary reader** in the outline and in metadata
`reader`. That choice sets the vocabulary, the depth, and what leads. Do not
write for the middle: a page that suits everyone suits no one.

| `reader` | Who | Leads with | Vocabulary in the main story | Depth |
|---|---|---|---|---|
| `exec` | Sponsor, director, executive | Outcome, impact, risk, decision needed | Business terms only | Big picture, three steps, decisions |
| `product-owner` | Product Owner, business lead | Rules, edge cases, open decisions | Business terms and feature names | All steps |
| `operations` | Credentialing Specialist, Case Manager, other daily users | What changes on my screen, day to day | Screen labels the user actually sees | Walkthrough of one real request |
| `ba-qa` | Business analyst, tester | Rules, acceptance criteria, test scenarios | Business terms and field labels | All steps plus the appendix |
| `developer` | Engineer, architect | Mechanism | Technical | The appendix becomes the main story |

Default to `product-owner` for a feature or requirement when the user does not
say.

## Rules by reader

- `exec`, `product-owner`, `operations`: no system terms in the main story (see
  the translation table in [writing.md](writing.md)). Code, objects, classes,
  and components go in the technical appendix. The validator warns on system
  terms and on a reading level above about grade 10.
- `ba-qa`: field labels are fine; class and component names still go in the
  appendix.
- `developer`: technical words are fine, but still lead with the answer.
- Every reader except `developer` needs a named `businessReviewer` before the
  page leaves draft.

## Several readers

If more than one reader matters, pick the one whose decision the page serves
and write for them. Note the others in the outline; a reader picker with
per-reader variants is planned (review item 13) and is not built yet. Until
then, prefer one page per reader over one page that tries to serve all.
