// Checks that a page written for a business reader can be understood by that
// reader, not just rendered. Runs only for pages whose metadata names a
// `reader`, so older pages are not judged by rules they were not written to.
//   - layout: metadata `layout` matches <html data-layout>;
//   - sources summary: a stage page's collapsed summary lists every source;
//   - business reviewer: a non-developer page names one, and leaves draft
//     only once that person has reviewed it;
//   - explain-back: every metadata `remember` item appears in the page's
//     "What to remember" list;
//   - jargon: system terms outside the technical appendix and sources;
//   - reading level: about grade 10 or below in the main story.

export const BUSINESS_READERS = ["exec", "product-owner", "operations"];
export const MAX_GRADE = 10;

// System words a business reader should not meet in the main story. Each one
// has plain wording in the unified-explainer skill's writing reference.
export const JARGON = [
  ["Apex", /\bApex\b/],
  ["LWC", /\bLWC\b|\bLightning Web Component/i],
  ["FlexiPage", /\bFlexiPage\b/i],
  ["OmniScript", /\bOmniScript\b/i],
  ["Integration Procedure", /\bIntegration Procedure\b/i],
  ["DataRaptor / DataMapper", /\bData(?:Raptor|Mapper)\b/i],
  ["DML", /\bDML\b/],
  ["SOQL", /\bSOQL\b/],
  ["write path", /\bwrite path\b/i],
  ["record Id", /\brecord Ids?\b|\bFacilityId\b/],
  ["trigger", /\btriggers?\b/i],
  ["batch / queueable", /\bqueueable\b|\bbatch (?:job|class|apex)\b/i],
  ["JSON", /\bJSON\b/],
  ["API", /\bAPIs?\b/],
  ["Text Block", /\bText Block\b/],
  ["round trip", /\bround[- ]trip\b/i],
  ["similarity algorithm", /\bbigram|character-pair|\bDice\b/i]
];

// a class attribute that holds `name` as a whole class, not as part of "name-x"
const hasClass = (name) => `class\\s*=\\s*["'](?:[^"']*\\s)?${name}(?:\\s[^"']*)?["']`;
const BLOCKS = /<(style|script|svg|code|pre)\b[\s\S]*?<\/\1>/gi;
const APPENDIX = new RegExp(`<details\\b[^>]*${hasClass("appendix")}[\\s\\S]*?<\\/details>`, "gi");
const SUMMARY = new RegExp(`<details\\b[^>]*${hasClass("sources-summary")}[\\s\\S]*?<\\/details>`, "gi");
const SOURCES = new RegExp(`<section\\b[^>]*${hasClass("sources")}[\\s\\S]*?<\\/section>`, "gi");
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", rsquo: "’", lsquo: "‘", mdash: "—", ndash: "–" };

function text(html) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#\d+|\w+);/g, (m, e) =>
      e[0] === "#" ? String.fromCodePoint(+e.slice(1)) : ENTITIES[e] ?? m
    )
    .replace(/\s+/g, " ")
    .trim();
}

function body(html) {
  return html.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html;
}

/** The main story's words: no styles, scripts, drawings, code, appendix, or sources. */
export function mainStory(html) {
  return text(
    body(html)
      .replace(BLOCKS, " ")
      .replace(APPENDIX, " ")
      .replace(SUMMARY, " ")
      .replace(SOURCES, " ")
  );
}

/** The story with code kept, since code in the main story is itself jargon. */
function storyWithCode(html) {
  return text(
    body(html)
      .replace(/<(style|script|svg)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(APPENDIX, " ")
      .replace(SUMMARY, " ")
      .replace(SOURCES, " ")
  );
}

function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const groups = w
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "")
    .replace(/^y/, "")
    .match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
}

/** Flesch–Kincaid grade level; null when there is too little prose to judge. */
export function readingGrade(prose) {
  const sentences = prose.split(/[.!?;:]+(?:\s|$)/).filter((s) => /[a-z]{2}/i.test(s));
  const words = prose.match(/[A-Za-z][A-Za-z'’-]*/g) ?? [];
  if (words.length < 100 || !sentences.length) return null;
  const syl = words.reduce((n, w) => n + syllables(w), 0);
  return 0.39 * (words.length / sentences.length) + 11.8 * (syl / words.length) - 15.59;
}

function element(html, className) {
  const re = new RegExp(
    `<(\\w+)\\b[^>]*${hasClass(className)}[^>]*>([\\s\\S]*?)<\\/\\1>`,
    "i"
  );
  return html.match(re)?.[2] ?? null;
}

const norm = (s) => s.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();

export function checkUnderstanding(page, html) {
  const errors = [];
  const warnings = [];
  const where = page.file;
  const declared = html.match(/<html\b[^>]*\bdata-layout\s*=\s*["']([^"']+)["']/i)?.[1] ?? "document";
  if (page.layout && page.layout !== declared)
    errors.push(`${where}: metadata layout "${page.layout}" but the page uses "${declared}"`);
  if (!page.reader) return { errors, warnings };

  const business = BUSINESS_READERS.includes(page.reader);
  // Heuristic checks block a page only once it leaves draft.
  const strict = page.draft ? warnings : errors;

  if (declared === "stage") {
    const summary = element(html, "sources-summary");
    if (summary === null) {
      errors.push(`${where}: a stage page needs a <details class="sources-summary"> under the hero`);
    } else {
      const listed = (summary.match(/<li\b/gi) ?? []).length;
      if (listed !== page.sources.length)
        errors.push(
          `${where}: the sources summary lists ${listed} source(s), but the metadata has ${page.sources.length}`
        );
    }
  }

  if (page.reader !== "developer") {
    if (!page.businessReviewer)
      strict.push(`${page.metadataFile}: name a businessReviewer for a ${page.reader} page`);
    else if (!page.draft && !page.businessReviewed)
      errors.push(`${page.metadataFile}: ${page.businessReviewer} has not reviewed it (set businessReviewed)`);
  }

  if (!page.remember?.length) {
    strict.push(`${page.metadataFile}: list 3–6 "remember" items (the explain-back list)`);
  } else {
    const list = element(html, "remember");
    if (list === null) {
      strict.push(`${where}: add a "What to remember" list (class="remember")`);
    } else {
      const shown = norm(text(list));
      for (const item of page.remember)
        if (!shown.includes(norm(item)))
          strict.push(`${where}: remember item "${item}" is not in the "What to remember" list`);
    }
  }

  if (business) {
    const story = storyWithCode(html);
    const found = JARGON.filter(([, re]) => re.test(story)).map(([term]) => term);
    if (found.length)
      warnings.push(
        `${where}: system terms in the main story for a ${page.reader} reader: ${found.join(", ")} (use plain wording or move them to the appendix)`
      );
    const grade = readingGrade(mainStory(html));
    if (grade !== null && grade > MAX_GRADE)
      warnings.push(
        `${where}: main story reads at about grade ${grade.toFixed(1)}; aim for ${MAX_GRADE} or below`
      );
  }
  return { errors, warnings };
}
