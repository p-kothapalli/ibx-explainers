const escapeText = (value) =>
  String(value ?? "").replace(
    /[&<>"]/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;"
      })[char]
  );

export function scaleBars(bars) {
  const max = Math.max(
    1,
    ...bars.map((bar) => (Number.isFinite(bar.value) ? bar.value : 0))
  );
  return bars.map((bar) => ({ ...bar, ratio: Math.max(0, bar.value) / max }));
}

export function buildFlowModel(nodes, edges) {
  const ids = new Set(nodes.map((node) => node.id));
  const invalid = edges.filter(
    (edge) => !ids.has(edge.from) || !ids.has(edge.to)
  );
  return { nodes, edges, invalid };
}

const ElementBase = globalThis.HTMLElement ?? class {};
let flowInstance = 0;

class IbXBars extends ElementBase {
  connectedCallback() {
    queueMicrotask(() => this.render());
  }

  render() {
    if (this.dataset.ready) return;
    const bars = [...this.querySelectorAll("ibx-bar")].map((bar) => ({
      label: bar.getAttribute("label") || bar.textContent.trim(),
      value: Number(bar.getAttribute("value")),
      status: bar.getAttribute("status") || ""
    }));
    const scaled = scaleBars(bars);
    const label =
      this.getAttribute("label") ||
      bars.map((bar) => `${bar.label}: ${bar.value}`).join("; ");
    this.setAttribute("role", "img");
    this.setAttribute("aria-label", label);
    this.innerHTML = scaled
      .map(
        (bar) => `
      <div class="ibx-bar-row" data-status="${escapeText(bar.status)}">
        <span>${escapeText(bar.label)}</span>
        <i style="--value:${bar.ratio}"></i>
        <strong>${escapeText(bar.value)}</strong>
      </div>`
      )
      .join("");
    this.dataset.ready = "true";
  }
}

class IbXFlow extends ElementBase {
  connectedCallback() {
    queueMicrotask(() => this.render());
  }

  render() {
    if (this.dataset.ready) return;
    const nodes = [...this.querySelectorAll("ibx-node")].map((node, index) => ({
      id: node.id || `node-${index + 1}`,
      label: node.getAttribute("label") || node.textContent.trim()
    }));
    const edges = [...this.querySelectorAll("ibx-edge")].map((edge) => ({
      from: edge.getAttribute("from"),
      to: edge.getAttribute("to"),
      label: edge.getAttribute("label") || ""
    }));
    const model = buildFlowModel(nodes, edges);
    const markerId = `ibx-arrow-${(flowInstance += 1)}`;
    const indexById = new Map(
      model.nodes.map((node, index) => [node.id, index])
    );
    const width = Math.max(640, nodes.length * 180);
    const nodeWidth = 130;
    const y = 80;
    const positions = nodes.map((node, index) => ({
      ...node,
      x: 45 + index * ((width - 90 - nodeWidth) / Math.max(1, nodes.length - 1))
    }));
    const lines = edges
      .map((edge) => {
        const from = positions[indexById.get(edge.from)];
        const to = positions[indexById.get(edge.to)];
        if (!from || !to) return "";
        const x1 = from.x + nodeWidth;
        const x2 = to.x;
        const middle = (x1 + x2) / 2;
        return `<path d="M${x1} ${y + 28}H${x2}" marker-end="url(#${markerId})"></path>
        <text x="${middle}" y="${y - 12}" text-anchor="middle">${escapeText(edge.label)}</text>`;
      })
      .join("");
    const boxes = positions
      .map(
        (node) => `
      <g data-ref="${escapeText(node.id)}">
        <rect x="${node.x}" y="${y}" width="${nodeWidth}" height="56" rx="8"></rect>
        <text x="${node.x + nodeWidth / 2}" y="${y + 34}" text-anchor="middle">${escapeText(node.label)}</text>
      </g>`
      )
      .join("");
    const label =
      this.getAttribute("label") ||
      nodes.map((node) => node.label).join(" to ");
    this.setAttribute("role", "img");
    this.setAttribute("aria-label", label);
    this.innerHTML = `<svg viewBox="0 0 ${width} 220" aria-hidden="true">
      <defs><marker id="${markerId}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"></path></marker></defs>
      ${lines}${boxes}
    </svg>`;
    this.dataset.ready = "true";
  }
}

if (globalThis.customElements) {
  customElements.define("ibx-bars", IbXBars);
  customElements.define("ibx-flow", IbXFlow);
}
