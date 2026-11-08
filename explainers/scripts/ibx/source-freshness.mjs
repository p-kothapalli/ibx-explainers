const DAY_MS = 24 * 60 * 60 * 1000;

export function checkSourceFreshness(
  sources,
  {
    now = new Date(),
    maximumAgeDays = Number(process.env.SOURCE_MAX_AGE_DAYS) || 90,
    file = "metadata"
  } = {}
) {
  const findings = [];
  for (const source of sources ?? []) {
    if (!source.url) continue;
    if (!source.checked) {
      findings.push({
        file,
        label: source.label,
        message: "external source has no checked date"
      });
      continue;
    }
    const checked = new Date(`${source.checked}T00:00:00Z`);
    const ageDays = Math.floor((now.getTime() - checked.getTime()) / DAY_MS);
    if (!Number.isFinite(ageDays)) {
      findings.push({
        file,
        label: source.label,
        message: `invalid checked date "${source.checked}"`
      });
    } else if (ageDays > maximumAgeDays) {
      findings.push({
        file,
        label: source.label,
        message: `source is ${ageDays} days old; maximum is ${maximumAgeDays}`
      });
    } else if (ageDays < 0) {
      findings.push({
        file,
        label: source.label,
        message: `checked date "${source.checked}" is in the future`
      });
    }
  }
  return findings;
}
