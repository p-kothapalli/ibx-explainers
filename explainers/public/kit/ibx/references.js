export function initReferences(root = document) {
  root.querySelectorAll("details.references").forEach((details) => {
    const count = details.querySelectorAll("li").length;
    const summary = details.querySelector("summary");
    if (summary && count && !summary.querySelector("[data-source-count]")) {
      const label = document.createElement("span");
      label.dataset.sourceCount = "";
      label.textContent = `${count} source${count === 1 ? "" : "s"}`;
      summary.append(label);
    }
  });
}
