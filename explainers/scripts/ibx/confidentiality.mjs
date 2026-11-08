import fs from "node:fs";
import path from "node:path";

const RULES = [
  {
    id: "salesforce-id",
    label: "Salesforce 15/18-character Id",
    pattern:
      /(?<![A-Za-z0-9])[A-Za-z0-9]{15}(?:[A-Za-z0-9]{3})?(?![A-Za-z0-9])/g,
    accept: (value) =>
      /\d/.test(value) &&
      (/\d/.test(value.slice(0, 3)) ||
        (value.length === 18 &&
          /[A-Z]{2}/.test(value) &&
          /[A-Z0-9]{3}$/.test(value)))
  },
  {
    id: "internal-host",
    label: "internal hostname",
    pattern:
      /(?:\b(?:https?:\/\/)?[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*(?:\.soma\.salesforce\.com|\.(?:internal|corp)\.salesforce\.com)\b|(?:https?:)?\/\/[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.(?:internal|corp)\b)/gi
  },
  {
    id: "secret",
    label: "possible secret",
    pattern:
      /\b(?:api[_-]?key|access[_-]?token|client[_-]?secret|password)\s*[:=]\s*["']?[^\s"',;<>]{6,}/gi
  },
  {
    id: "person-identifier",
    label: "possible provider, member, or patient identifier",
    pattern:
      /\b(?:provider|member|patient)\s+(?:id|number|npi)\s*[:#=-]?\s*[A-Z0-9-]{5,}/gi
  }
];

function lineAt(text, index) {
  return text.slice(0, index).split("\n").length;
}

export function scanConfidentiality(text, { file = "content" } = {}) {
  const findings = [];
  for (const rule of RULES) {
    rule.pattern.lastIndex = 0;
    for (const match of text.matchAll(rule.pattern)) {
      if (rule.accept && !rule.accept(match[0])) continue;
      findings.push({
        rule: rule.id,
        file,
        line: lineAt(text, match.index),
        message: `${rule.label}: ${match[0]}`
      });
    }
  }
  return findings;
}

export function scanContentTree(
  root,
  { extensions = [".css", ".html", ".js", ".json", ".md", ".svg"] } = {}
) {
  const findings = [];
  const visit = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        visit(fullPath);
      } else if (extensions.includes(path.extname(entry.name).toLowerCase())) {
        findings.push(
          ...scanConfidentiality(fs.readFileSync(fullPath, "utf8"), {
            file: path.relative(root, fullPath)
          })
        );
      }
    }
  };
  visit(root);
  return findings;
}
