---
title: "2027 confirmed features: scope, cost and timeline"
slug: ibx-2027-confirmed-features-readout
summary: The 23 confirmed 2027 features for the Provider Information Exchange, sized at 1,728 developer-days, cut to about 1,052 expected, and sequenced across four quarters for a team of six.
eyebrow: 2027 planning
order: 2
tags: [ibx, pie, "2027", rom, roadmap, timeline, capacity, leadership]
updated: 2026-11-06
draft: true
cover: ibx-2027-timeline.svg
sources: []
---

This readout is for the Independence Blue Cross leadership team. It covers the 2027 confirmed features for **PIE**, the Provider Information Exchange (the Salesforce platform for credentialing and provider data). By the end you will know what is in scope, what it costs, when each part lands, what could move the plan, and the five decisions we need from you.

> Every number here is a **ROM**, a rough order of magnitude estimate. The delivery team must validate them before we commit dates or staffing.

## Leadership confirmed 23 features worth 1,728 developer-days {#scope}

- The confirmed sheet lists **23 features** sized at **1,728 developer points**. We count one point as one **developer-day**, eight hours of one developer's time, so the baseline is **13,824 hours**.
- We grouped them into **15 epics** and **103 high-level user stories**. The chart groups the epics into the eight workstreams on the timeline.
- Two rows are **lower bounds**: ongoing maintenance (322 days) and versioning (233 days). The sheet sizes both as "more than 5XL", so the real cost could be higher.

> 238 of the 322 maintenance days have no named work yet. We hold them as a visible reserve.

```mermaid
pie showData
  title Baseline developer-days by workstream
  "Mass Update" : 322
  "Maintenance and reserve" : 322
  "Versioning" : 233
  "Intake and feeds" : 199
  "Case and reporting" : 199
  "Cred Agent" : 165
  "Guided tiles" : 144
  "High volume" : 144
```

## The speed-up brings expected effort down to about 1,052 days {#expected}

- We split every story by type of work and applied a measured speed-up to each type. For example, custom code and its tests go about three to four times faster. Configuration, OmniStudio and business testing get little or no speed-up.
- The **expected** result is **1,052.4 developer-days**, which is **39.1% less** than the baseline. The range runs from 1,242 days (conservative) to 981 days (optimistic).
- 67 of the 103 stories are mostly custom code, so they gain the most.

> Assumption D-1: the 1,728 days are a traditional estimate. If the sheet already included this speed-up, the saving counts twice and the baseline is the real cost.

```mermaid
xychart-beta
  title "Total effort, developer-days"
  x-axis ["Baseline", "Conservative", "Expected", "Optimistic"]
  y-axis "Developer-days" 0 --> 1800
  bar [1728, 1242, 1052, 981]
```

## Shared foundations are paid for once {#foundations}

- The **high-volume engine** runs large submissions in the background, in smaller batches. It is already built and running in the org. High-volume work in 2027 moves more forms onto it, and the plan includes no days to build a second engine.
- The **tile shell** is the common frame for the new guided flows. It is funded once, in the framework epic. The 20 tiles reuse it.
- The **Mass Grid shell** is the shared screen for mass updates. It is funded once, and all 15 request types build on it.
- The **version contract** comes out of a fit-gap study. No versioning build starts until that study picks the technology.

```mermaid
flowchart TB
  subgraph f1 [" "]
    direction LR
    engine["High-volume engine (built)"] --> hv["Move forms onto engine"]
  end
  subgraph f2 [" "]
    direction LR
    tile["Tile shell"] --> tiles["20 guided-flow tiles"]
  end
  subgraph f3 [" "]
    direction LR
    grid["Mass Grid shell"] --> types["15 request types"]
  end
  subgraph f4 [" "]
    direction LR
    study["Versioning fit-gap"] --> objects["Five-object versioning"]
  end
  f1 ~~~ f2 ~~~ f3 ~~~ f4
```

## Decisions in the first quarter unlock the build {#gates}

- Several features can't be built until a business or architecture question is answered. We call these **decision gates**, and most of them sit in the first quarter of 2027.
- The two on the **critical path** decide the end of the year. Versioning (D-5) has to be settled in Q1, or about 97 days of versioning build slips. The maintenance list (D-4) has to be settled before Q3, or the named maintenance work slips.
- The other gates release the tiles, the request types, direct intake and the LexisNexis integration.

```mermaid
flowchart TB
  subgraph g1 [" "]
    direction LR
    d5["D-5 Versioning scope"] --> v["Versioning build"]
  end
  subgraph g2 [" "]
    direction LR
    d4["D-4 Maintenance list"] --> m["Maintenance and reserve"]
  end
  subgraph g3 [" "]
    direction LR
    d6["D-6 Tile list"] --> t["Guided tiles"]
  end
  subgraph g4 [" "]
    direction LR
    d8["D-8 Request types"] --> r["Mass-update types"]
  end
  subgraph g5 [" "]
    direction LR
    d9["D-9, D-10 Contracts"] --> i["Intake and LexisNexis"]
  end
  g1 ~~~ g2 ~~~ g3 ~~~ g4 ~~~ g5
```

## The 2027 timeline runs from foundations to cutover {#timeline}

The timeline slide uses the same layout as the July timeline. It has a row for each workstream, a column for each quarter, a maintenance band that runs all year, and three summary bullets. Use the expand button on the slide to zoom in.

[Open the 2027 timeline slide at full size](/assets/ibx-2027-timeline.svg)

- **Q1, Foundations:** close the open decisions, and stand up the tile shell, the Mass Grid shell and the versioning fit-gap.
- **Q2 and Q3, Build and Scale:** most workstreams run in parallel. Object versioning starts in Q3, after D-5.
- **Q4, Harden and Cut Over:** go-lives, cutovers, the versioning backfill and the reserve. **Business UAT** (user acceptance testing by the business) follows in 2028.

```mermaid
flowchart TB
  slide@{ img: "/assets/ibx-2027-timeline.svg", label: "2027 delivery timeline", pos: "b", w: 960, h: 788, constraint: "on" }
```

## Six developers fit 2027, but Q4 is almost full {#capacity}

- The plan assumes **6 developers** at about **57.5 productive days each per quarter**, so one quarter holds **345 developer-days**.
- Use of capacity climbs through the year: **41%, 77%, 89% and 98%**. The first quarter is light because the decision gates come first, not because people are idle.
- Q4 has about **8 days of slack**, so the reserve can't grow inside 2027.
- With **4 developers**, the plan runs about 132 days into 2028. With **8 developers**, every quarter fits at about 57%. At the baseline, 6 developers run about 348 days past the end of 2027.

```mermaid
xychart-beta
  title "Planned days per quarter vs 345-day capacity"
  x-axis ["Q1", "Q2", "Q3", "Q4"]
  y-axis "Developer-days" 0 --> 400
  bar [142, 266, 307, 337]
  line [345, 345, 345, 345]
```

## Five risks could move the plan {#risks}

- **The reserve has no stories.** 238 days are capacity held, not a feature list. If the list is still open at the end of Q3, those days move to 2028.
- **Versioning is a lower bound.** The July plan sized full versioning at 475 to 490 days. This plan has 233.
- **The tile count is not settled.** The plan uses 20 tiles. The larger figure of 60 plus 8 does not fit 2027.
- **LexisNexis scope.** The 55 days cover matching and applying updates. Adding the termination cascade (the follow-on updates when a provider is terminated) would push work past Q4.
- **The speed-up question (D-1).** If the sheet already included the speed-up, the saving disappears.

```mermaid
flowchart TB
  subgraph k1 [" "]
    direction LR
    r1["238-day reserve unnamed"] --> i1["Q4 slack about 8 days"]
  end
  subgraph k2 [" "]
    direction LR
    r2["Versioning lower bound"] --> i2["July sized 475 to 490"]
  end
  subgraph k3 [" "]
    direction LR
    r3["Tiles: 20 or 60+8"] --> i3["60+8 won't fit 2027"]
  end
  subgraph k4 [" "]
    direction LR
    r4["LexisNexis cascade"] --> i4["Spills past Q4"]
  end
  subgraph k5 [" "]
    direction LR
    r5["Sheet already included the speed-up?"] --> i5["Saving counts twice"]
  end
  k1 ~~~ k2 ~~~ k3 ~~~ k4 ~~~ k5
```

## We need six decisions from leadership {#decisions}

We are asking for all six this quarter. The chart shows the latest point each one can land before the plan moves.

1. **D-4:** define the Priority 1 and 2 maintenance work, so the 238-day reserve becomes stories or gets smaller.
2. **D-5:** decide whether versioning means full record and hierarchy versioning, and on which technology.
3. **D-6:** confirm 20 tiles, or accept that 60 plus 8 does not fit 2027.
4. **D-8:** confirm the 15 mass-update request types. The plan uses the list from the design mockup.
5. **D-10:** decide whether LexisNexis includes the termination cascade.
6. **D-1:** confirm whether the 1,728 days already included the speed-up, because that decides whether the saving is real.

> The full detail is in the Word document *IBX 2027 Confirmed Features ROM*, which has every epic, story and open decision.

```mermaid
timeline
  title Latest point for each decision
  Before estimates are committed : D-1 Did the sheet include the speed-up?
  Q1 2027 : D-5 Versioning scope and technology : D-6 20 tiles or 60+8 : D-8 15 request types
  Before Q3 2027 : D-4 Maintenance Priority 1 and 2 : D-10 LexisNexis cascade
```
