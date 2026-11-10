// Turns <summary>Reference material</summary> into the same label, count
// and toggle row that server-rendered explainers use.
export function initReferences(root = document) {
  root.querySelectorAll("details.references").forEach((details) => {
    const summary = details.querySelector("summary");
    if (!summary || summary.querySelector(".ref-label")) return;
    const count = details.querySelectorAll("li").length;
    const label = document.createElement("span");
    label.className = "ref-label";
    label.textContent = summary.textContent.trim() || "Reference material";
    const sum = document.createElement("span");
    sum.className = "ref-sum";
    const total = document.createElement("b");
    total.dataset.sourceCount = "";
    total.textContent = `${count} source${count === 1 ? "" : "s"}`;
    sum.append(total, " used to research this explainer.");
    const toggle = document.createElement("span");
    toggle.className = "ref-toggle";
    toggle.setAttribute("aria-hidden", "true");
    summary.replaceChildren(label, sum, toggle);
  });
}
