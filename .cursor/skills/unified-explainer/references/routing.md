# Mode routing

## Decision order

1. If the user asks for slides, PPTX, or video, use that explicit mode.
2. If the result must live in the site, be shared by URL, or remain in the library, use `published`.
3. If the reader must change inputs and observe a trace, use `simulation`.
4. Otherwise use `quick`.

## Mode boundaries

- A quick page is one local, self-contained answer. It is not a publication.
- A published page uses the shared site kit, metadata, validation, navigation, and browser matrix.
- A simulation is a published page with one or two picker groups, a Run button, a trace, and at least one bad path.
- A feature or requirement explained to a business reader is `published` with `data-layout="stage"` and the story order in [feature-narrative.md](feature-narrative.md). Use `simulation` only when the reader must change an input to understand the rule.
- A slide deck is not a long page cut into slides.
- Video is opt-in and requires ffmpeg plus a browser.

## Specialized quick requests

Route these to the matching visual-explainer command:

- code changes → `diff-review`
- implementation plan quality → `plan-review`
- project status → `project-recap`
- options → `compare`
- factual claims → `fact-check`
- implementation sequence → `generate-visual-plan`
- state machine from code → `state-machine`

State-machine execution stays local. Never publish imported executable models.
