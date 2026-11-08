const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

function selectedButton(group) {
  return (
    group.querySelector('button[aria-pressed="true"]') ??
    group.querySelector("button[data-value]")
  );
}

function appendTrace(list, title, result, bad = false) {
  const item = document.createElement("li");
  item.className = bad ? "is-bad" : "is-good";
  item.innerHTML = `<strong></strong><span></span>`;
  item.querySelector("strong").textContent = title;
  item.querySelector("span").textContent = result;
  list.append(item);
}

export function evaluateScenario(choices) {
  return {
    bad: choices.some((choice) => choice.outcome === "bad"),
    result: choices
      .map((choice) => choice.result)
      .filter(Boolean)
      .join(" "),
    mode: choices.map((choice) => choice.mode).find(Boolean)
  };
}

export function initScenarios(root = document) {
  const groups = [...root.querySelectorAll("[data-scenario-group]")];
  for (const group of groups) {
    group.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-value]");
      if (!button) return;
      group.querySelectorAll("button[data-value]").forEach((candidate) => {
        candidate.setAttribute("aria-pressed", String(candidate === button));
      });
    });
  }

  root.querySelectorAll("[data-run]").forEach((runButton) => {
    runButton.addEventListener("click", async () => {
      const scope = runButton.closest("[data-step]") ?? root;
      const trace = scope.querySelector("[data-trace]");
      if (!trace || runButton.disabled) return;
      const choices = [...scope.querySelectorAll("[data-scenario-group]")]
        .map(selectedButton)
        .filter(Boolean);
      const { bad, result, mode } = evaluateScenario(
        choices.map((choice) => choice.dataset)
      );

      runButton.disabled = true;
      trace.innerHTML = "";
      delete trace.dataset.outcome;
      appendTrace(
        trace,
        "Request",
        choices.map((choice) => choice.textContent.trim()).join(" · ")
      );
      await wait(120);
      appendTrace(
        trace,
        "Router",
        mode
          ? `Selected ${mode} mode.`
          : "Selected the matching explainer path."
      );
      await wait(120);
      appendTrace(
        trace,
        bad ? "Validation blocked publication" : "Validation passed",
        result ||
          (bad
            ? "The request contains content that cannot be published."
            : "The draft can continue to browser checks."),
        bad
      );
      trace.dataset.outcome = bad ? "bad" : "good";
      runButton.disabled = false;
      scope.dispatchEvent(
        new CustomEvent("ibx:scenario-complete", {
          bubbles: true,
          detail: { bad }
        })
      );
    });
  });
}
