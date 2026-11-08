async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function initFeedback(root = document) {
  const host = root.querySelector("[data-feedback]");
  if (!host) return;
  const comments = [];
  const form = host.querySelector("form");
  const input = host.querySelector("textarea");
  const reply = host.querySelector("[data-feedback-reply]");
  const copyButton = host.querySelector("[data-feedback-copy]");

  root.addEventListener("mouseup", () => {
    const text = getSelection()?.toString().trim();
    if (text && input) input.dataset.quote = text.slice(0, 240);
  });

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input?.value.trim();
    if (!text) return;
    comments.push({ quote: input.dataset.quote || "", text });
    input.value = "";
    delete input.dataset.quote;
    reply.textContent = comments
      .map(
        (comment) =>
          `${comment.quote ? `“${comment.quote}” — ` : ""}${comment.text}`
      )
      .join("\n");
    host.dataset.count = String(comments.length);
  });

  copyButton?.addEventListener("click", async () => {
    const ok = await copy(reply?.textContent || "");
    copyButton.textContent = ok ? "Copied" : "Copy failed";
  });
}
