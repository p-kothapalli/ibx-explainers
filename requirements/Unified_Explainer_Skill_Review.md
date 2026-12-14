# Unified Explainer Skill — Review and Prioritized Improvements

- **Status:** Draft for review
- **Date:** 2026-11-12
- **Scope:** `.cursor/skills/unified-explainer/` (identical copies in `IBXQA` and `IBX-Explainers`), its delegated engine `.cursor/skills/visual-explainer/`, and the Explainer Kit in `explainers/`
- **Inputs combined:** (a) audit of the skill and the pages it produces; (b) the Headless Toolkit "Anatomy of a Skill" page — <https://h360-explainers-69ebf296b71a.herokuapp.com/anatomy>, checked 2026-11-12
- **Goal:** Any feature or requirement explainer is understood by a business reader (sponsor, Product Owner, operations user) on first read, and uses the screen the way the Anatomy page does.

---

## 1. Summary

**What works today.** The skill is strong on safety and visual craft: approval gates, a confidentiality gate, dated sources, labels on illustrative data, claim headings, and one figure per claim. Keep all of it (§4).

**Where business readers get lost.**

1. The skill never asks who the reader is.
2. It has no story order for a feature or requirement.
3. Research starts from code, not from the requirement.
4. It does not control jargon.
5. Its checks test pixels, not understanding.

The result is an accurate page that reads like a design doc. One example heading: *"The panel reads live row data and asks a read-only service."*

**Where the screen goes to waste.** The kit caps the page at about 1024 px (`visual-explainer/kit/kit.css:96`), the title at `16ch` (`:102`), the lead at `44ch` (`:116`), and our page header at 920 px (`explainers/public/kit/ibx/page.css:68`). On a 1440–1920 px screen, most of the width is empty, and the title wraps into a tall, narrow block.

**What the Anatomy page shows.**

- **Layout:** a 1480 px page with a full-width title and a one-line "parts" summary beside it. Step text scrolls in a narrow column while a large picture stays fixed beside it, one step per screen.
- **Story:** it opens with the big picture, shows one real request end to end, lets the reader switch audience, and ends with what to remember.

**How to read §2.** Each problem, the Anatomy pattern that solves it, and the fix are combined into one item. Items are ordered by business impact, effort, and dependency.

**Licence constraint.** `SOURCE.txt` records the Headless Toolkit archive as `UNVERIFIED — no license`. Take the behaviours only. Copy no CSS, JS, or markup. Re-implement in `explainers/public/kit/ibx/`.

---

## 2. Prioritized list

**Priority key**

- **P0:** Change the skill text only. Low effort, highest effect on business understanding. Do first.
- **P1:** Build in the kit and validator (layout, checks). Starts once P0-1 is decided.
- **P2:** Enhancements that build on P0 and P1.

**Effort key:** XS < 1 h · S ≈ half a day · M ≈ 1–2 days · L ≈ 3–5 days

### Overview

| # | Pri | Item | Audit finding | Anatomy pattern | Effort |
|---|---|---|---|---|---|
| 1 | P0 | Make one repo the canonical home and fix contradictions | Skill can't run fully in either repo; conflicting authoring rules | — | S |
| 2 | P0 | Declare the reader | No audience model; one depth for all | Same story, retold per audience | S |
| 3 | P0 | Feature story template | No narrative; no "why"; decisions optional | Big picture first, one real request, status note, closing list | S |
| 4 | P0 | Start research from the requirement | Research starts from code | — | XS |
| 5 | P0 | Plain words and business headings | Jargon uncontrolled; technical headings | Plain one-line roles and analogies | S |
| 6 | P0 | Stronger outline gate and business sign-off | Anyone in the chat approves | — | XS |
| 7 | P0 | Trigger on feature or requirement requests | Description omits these words | Description decides when a skill runs | XS |
| 8 | P1 | Full-width hero | Narrow caps waste the screen | 1480 px page, full-width title, parts strip | M |
| 9 | P1 | Sticky-stage story layout | Narrow scroll; two layouts in use | Text column with a sticky full-height picture; one step per screen | L |
| 10 | P1 | Understanding checks | Checks are visual only | Closing "habits" list as an explain-back target | M |
| 11 | P1 | Sources summary at the top | Sources only at the bottom | Collapsed "7 sources" panel under the hero | S |
| 12 | P1 | Rebuild the reference page | Reference page reads like a design doc | Whole page as the model | M |
| 13 | P2 | Persona / line-of-business picker | Readers get examples from others' work | Service / Sales / Marketing toggle | M |
| 14 | P2 | Presenter mode | No meeting format other than slides | "Next step" button on the stage | S |
| 15 | P2 | Executive brief | No one-screen output for sponsors | Hero + parts strip already tell the story | M |
| 16 | P2 | Clickable figure parts and Try-it | Readers can only read | Clickable anatomy; "sketch one yourself" builder | M |

---

### P0 — Skill text changes (do first)

#### 1. Make one repo the canonical home and fix contradictions — *blocker*

- **Problem.**
  - The two skill copies are identical, but neither repo can run them fully.
    - `IBXQA/explainers` lacks `render:page`, `content/pages-src/`, and the reference page.
    - `IBX-Explainers` lacks `scripts/dependency-graph/sf_deps.py`.
  - `SKILL.md:129` ("Handwritten HTML is the primary durable authoring model") contradicts `SKILL.md:92` and `page-anatomy.md:13` (edit `.src.html`, render, never hand-edit output).
- **Change.**
  - Make `IBX-Explainers` canonical (recommended: it has the renderer and 16 source pages).
  - Add `sf_deps.py` there, or point to its `IBXQA` path. Sync or remove the other copy.
  - Reword line 129: "Visual-explainer page source rendered by the kit is the primary durable authoring model."
- **Files:** `SKILL.md`, both repos.
- **Done when:** every command and path in the skill resolves in the canonical repo.

#### 2. Declare the reader

- **Problem.** "Reader" is one outline field (`SKILL.md:67`). Execs, Product Owners, operations users, and developers all get the same depth and vocabulary.
- **Anatomy learning.** The page retells one story for each audience instead of writing for the middle (built later as item 13).
- **Change.** Add `references/audience.md`. The outline names one **primary reader**, and that choice sets the rules (table in §3.1). If several readers matter, plan the picker variants now.
- **Files:** new `references/audience.md`, `SKILL.md` Outline.
- **Done when:** every outline names a reader, and the page follows that reader's row.

#### 3. Feature story template

- **Problem.**
  - `page-anatomy.md` describes markup, not story.
  - Nothing requires the pain today, who is affected, the success measure, what does not change, or open decisions. The sample page's "Five choices still need a Product Owner answer" was luck, not a rule.
- **Anatomy learnings combined:**
  - a dated **status and prerequisites** note under the lead (L5);
  - **"The big picture"** as step 0, three or four rows of `part — plain role` (L10);
  - **"Follow one real request all the way through"** (L13);
  - a closing **"what to remember"** list (L16).
- **Change.** Add `references/feature-narrative.md` with the required order in §3.2. Code, objects, and components move to a technical appendix.
- **Files:** new `references/feature-narrative.md`, `references/page-anatomy.md`, `SKILL.md` Author.
- **Done when:** a feature page has every required section, and the main story contains no code.

#### 4. Start research from the requirement

- **Problem.** The research order is repo → dependency graph → docs (`SKILL.md:57-60`, `research.md:5-18`). The page ends up explaining how the code works, not what the business gets.
- **Change.** New step 0: read the user story, BRD, GUS work item, or `requirements/` file. Extract persona, problem, rules, acceptance criteria, and open questions. Code research then *confirms* behaviour. List any conflict under "Decisions needed".
- **Files:** `references/research.md`, `SKILL.md` Research.
- **Done when:** the outline cites the requirement source before any code path.

#### 5. Plain words and business headings

- **Problem.**
  - `writing.md:13` bans hype words but not system words. The reference page uses "write path", "character-pair similarity", "FacilityId", "read-only round trip", Apex, LWC, and OmniScript in the main story.
  - Headings are technical claims.
- **Anatomy learning.** Each part gets a plain one-line role: "a recipe Claude follows", "the doorway", "decides what each person may see" (L18).
- **Change.**
  - No system terms in the main story for exec, PO, or operations readers. Use the screen label the user sees.
  - Give a plain definition at the first use of any unavoidable term.
  - Add a translation table (§3.3).
  - Headings must state a **business** claim: *"Specialists see likely duplicates before they save"*.
  - Allow one analogy per part in the big-picture rows only. This relaxes visual-explainer's "no metaphors" rule.
- **Files:** `references/writing.md`.
- **Done when:** a non-technical reviewer can read every heading and know what changes for them.

#### 6. Stronger outline gate and business sign-off

- **Problem.** Whoever is in the chat approves the outline (`SKILL.md:12, 73`), so no business owner checks the business facts.
- **Change.**
  - The outline must list: reader, problem and impact, before/after, persona, rules, what does not change, success measures, open decisions with owners, layout, and picker variants.
  - Record `businessReviewer` and `businessReviewed` in the metadata.
- **Files:** `SKILL.md` Outline and Ship, `explainers/schema/`.
- **Done when:** no page leaves draft without a named business reviewer.

#### 7. Trigger on feature or requirement requests

- **Problem.** The description (`SKILL.md:3`) lists architecture, slides, and video, but not the requests that most need business framing.
- **Anatomy learning.** "The description decides when the skill runs."
- **Change.** Add: *feature, requirement, user story, epic, business stakeholder, Product Owner, non-technical audience, explain to business.*
- **Files:** `SKILL.md` frontmatter.
- **Done when:** "explain this user story to the business" loads the skill.

---

### P1 — Layout and quality (kit and validator)

#### 8. Full-width hero

- **Problem.** The narrow caps (§1) waste the screen and squeeze the title.
- **Anatomy learnings combined (L1–L4):**
  - a container of about 1480 px;
  - an `h1` that spans the content width in at most 2 lines, with one emphasised phrase;
  - a lead held to a readable width (about 760 px / 70ch);
  - a **parts strip** of 2–4 chips (`Thing — what it does`) beside the title, colour-keyed to the diagram.
- **Change.** Add a `data-layout="stage"` hero to `explainers/public/kit/ibx/`. For the title, drop the `16ch` cap, add `text-wrap: balance`, and reuse the `.num` highlight. Body copy stays at 65ch: only titles and figures go wide. Spec in §3.4.
- **Files:** `explainers/public/kit/ibx/`, renderer, validator, `references/page-anatomy.md`.
- **Done when:** at 1440 px the title fills the width in at most 2 lines and the parts strip sits beside it. At 980 px or less, they stack.

#### 9. Sticky-stage story layout

- **Problem.**
  - Steps scroll as one narrow column, so the reader loses the picture.
  - Two layouts exist: `--simulation` still uses the legacy page kit (`SKILL.md:92`).
- **Anatomy learnings combined (L7–L9, L17):**
  - a step text column of about 430 px beside a **sticky figure** at `100vh − header`;
  - each step about 70–80 vh tall, active at full strength, others dimmed;
  - numbered, colour-keyed kickers (`01 · Part`) that match the parts in the figure;
  - below 980 px, the figure moves on top (sticky, about 45 vh).
- **Change.**
  - Build the layout. Each step sets `data-focus` to light its part of the figure. Respect `prefers-reduced-motion`.
  - Use SVG or `<ve-flow>`, not 3D (`quality.md` fails 3D fallbacks).
  - Move simulation onto this layout and retire the legacy page kit.
- **Files:** `explainers/public/kit/ibx/`, `scenario.js`, renderer, `references/page-anatomy.md`, `references/routing.md`.
- **Done when:** both published and simulation pages use one layout and pass the browser matrix.

#### 10. Understanding checks

- **Problem.** `quality.md` checks axe, overflow, screenshots, and themes. Nothing checks that the reader understood.
- **Anatomy learning.** The closing "Six habits" list gives a concrete target to test recall against.
- **Change.** Add to `quality.md` and the validator:
  1. a reading level of about grade 8–10 in the main story;
  2. a jargon scan for the declared reader (terms from §3.3 outside the appendix raise a warning);
  3. explain-back: the author lists three things to remember, and each appears in the hero or big picture **and** in "What to remember";
  4. business reviewer recorded (item 6);
  5. every picker variant complete (item 13);
  6. sticky-stage bounds and overflow at all three widths.
- **Files:** `references/quality.md`, `explainers/scripts/ibx/`, `explainers/schema/`.
- **Done when:** `npm run validate` reports these checks.

#### 11. Sources summary at the top

- **Problem.** Trust signals sit only at the end of the page.
- **Anatomy learning.** A collapsed "7 sources used to research this explainer…" panel, grouped by origin, sits under the hero (L6).
- **Change.** Add a collapsed sources summary under the hero, and keep the full visible sources section at the end.
- **Files:** `explainers/public/kit/ibx/`, `references/page-anatomy.md`.
- **Done when:** the summary count equals the metadata `sources` length.

#### 12. Rebuild the reference page

- **Problem.** Authors copy `practice-location-duplicate-check`, which teaches the old story and the narrow layout.
- **Change.** Re-author it with the feature story template (item 3), plain words (item 5), and the stage layout (items 8–9) as proof of P0 and P1. Have its business owner review it.
- **Files:** `content/pages-src/practice-location-duplicate-check.src.html`, its metadata.
- **Done when:** a Credentialing lead can explain the feature back after one read.

---

### P2 — Enhancements

#### 13. Persona / line-of-business picker

- **Anatomy learning.** A Service / Sales / Marketing toggle swaps examples, headings, and snippets using `data-only` variants (L11).
- **Change.** Add a picker. Variants are either readers (Exec / PO / Ops) or lines of business (Credentialing / Provider Data / Case Management); see question 2 in §5. The validator requires every variant to have content.
- **Effort:** M. **Depends on:** items 2 and 9.

#### 14. Presenter mode

- **Anatomy learning.** A "Next step" control sits on the stage, replaced by a final action on the last step (L12). The page doubles as the meeting deck.
- **Change.** Next and Back buttons on the stage, plus arrow keys. This removes most needs for separate slides.
- **Effort:** S. **Depends on:** item 9.

#### 15. Executive brief

- **Problem.** Sponsors do not scroll eight steps.
- **Change.** Add an `exec-brief` output: hero, parts strip, decisions needed, and what to remember on one screen, exportable as one slide. Build it from the same source page.
- **Effort:** M. **Depends on:** items 3 and 8.

#### 16. Clickable figure parts and Try-it

- **Anatomy learning.** Clickable anatomy parts (`data-part`) and a "sketch one yourself" builder move readers from reading to doing (L14–L15).
- **Change.** Optional for complex features: clickable figure parts linked to the rules list, and a `<ve-ask>` or simulation Try-it.
- **Effort:** M. **Depends on:** item 9.

---

### Suggested sequence

```text
Week 1   P0: items 1 → 7          (skill text; no code)
Week 2   P1: items 8, 11, 10      (hero, sources, checks)
Week 3   P1: item 9, then item 12 (stage layout, rebuilt reference page)
Week 4+  P2: items 14, 13, 15, 16
```

---

## 3. Reference material

### 3.1 Audience model (item 2)

| Reader | Leads with | Vocabulary in the main story | Depth |
|---|---|---|---|
| Exec / sponsor | Outcome, impact, risk, decision needed | Business terms only | Big picture + 3 steps + decisions |
| Product Owner | Rules, edge cases, open decisions | Business + feature names | Full steps |
| Operations user (Credentialing Specialist, Case Manager) | What changes on my screen, day to day | Screen labels only | Walkthrough |
| BA / QA | Rules, acceptance criteria, test scenarios | Business + field labels | Full steps + appendix |
| Developer | Mechanism | Technical | Appendix promoted to the main story |

### 3.2 Feature story order (item 3)

1. **Answer** (hero): one sentence on what changes and for whom; parts strip.
2. **Status and prerequisites** note, dated.
3. **The big picture:** 3–4 rows of `part — plain role`.
4. **The problem today:** who is hurt and how, with a real or illustrative number.
5. **Before / after:** the same task side by side.
6. **A day in the life:** one named persona follows one real request end to end.
7. **The rules in plain words:** "When X, the system does Y", with small multiples.
8. **What does not change.**
9. **What happens when it goes wrong** (the bad path).
10. **How we will know it worked:** acceptance criteria and KPIs in business terms.
11. **Decisions needed:** owner and due date for each.
12. **What to remember:** 3–6 items that match the explain-back list.
13. **Technical appendix** in `<details>`: objects, Apex, LWC, OmniScript, dependencies.
14. **Sources.**

Steps 4–11 are the "five to eight steps": merge or drop steps to stay in range.

### 3.3 Translation table (item 5; starter list)

| System term | Business wording |
|---|---|
| Apex trigger | automatic rule that runs when a record is saved |
| LWC / FlexiPage | screen component / record page |
| OmniScript | guided screen flow |
| Integration Procedure / DataRaptor | behind-the-scenes data step |
| write path / DML | saving to Salesforce |
| SOQL query | looking up records |
| record Id / FacilityId | the record's system reference |
| batch / queueable | runs in the background |

### 3.4 Stage layout spec (items 8–9)

| Element | Desktop (≥ 1180 px) | Tablet (980–1179 px) | Phone (< 980 px) |
|---|---|---|---|
| Container | max about 1480 px, 32 px padding | same | 18 px padding |
| Hero | 2 columns: title + lead / parts strip | 1 column | 1 column |
| `h1` | about 44–48 px, ≤ 2 lines, full width, balanced | about 40 px | about 32–34 px |
| Lead | ≤ 70ch | ≤ 70ch | full width |
| Story | text 420–440 px + sticky stage, `100vh − header` | narrower stage | stage on top, sticky, about 45 vh |
| Step | 70–80 vh; active full, others dimmed | same | about 60 vh |
| Below story | full-width: rules, try it, what to remember, sources, appendix | same | same |

Observed on the Anatomy page, for reference only (do not copy):

- container `1480px`;
- hero grid `1fr auto`; `h1` 46 px, line-height 1.08;
- lede `760px`;
- story grid `430px minmax(0,1fr)`;
- stage `sticky; top: 76px; height: calc(100vh - 100px); min-height: 520px`;
- step `min-height: 76vh; opacity: .32` when inactive;
- breakpoints 1180 px and 980 px.

### 3.5 What not to take from the Anatomy page

- **Any CSS, JS, or markup** (licence unverified).
- **Inline `style=` attributes and gradients in markup.** Use kit tokens.
- **Code snippets in the main story.** Anatomy explains a file format, so code is its subject; for IBX features, code goes in the appendix.
- **The 3D stage.** Use SVG or `<ve-flow>`.

---

## 4. Keep as is

- The approval gates (outline, publication, and each commit, push, and deploy).
- The confidentiality gate and the scanner gotchas.
- Dated, attributed sources; "illustrative" labelling.
- Claim headings; one figure per claim; colour paired with text or shape.
- The real-browser matrix; "unverified is not passed".

---

## 5. Questions for the reviewer

1. Is `IBX-Explainers` the canonical repo (item 1)?
2. Should picker variants be **readers** (Exec / PO / Ops) or **lines of business** (Credentialing / Provider Data / Case Management) (item 13)?
3. Who are the named business reviewers (item 6)?
4. Should `stage` become the default for `published` pages, or be opt-in (items 8–9)?
5. Is one analogy per part in the big-picture rows acceptable (item 5)?
