import { test } from "node:test";
import assert from "node:assert/strict";
import { scaleBars, buildFlowModel } from "../public/kit/ibx/figures.js";
import { evaluateScenario } from "../public/kit/ibx/scenario.js";

test("bar figures use a shared zero-based scale", () => {
  const bars = scaleBars([
    { label: "A", value: 25 },
    { label: "B", value: 100 },
    { label: "Negative", value: -5 }
  ]);
  assert.deepEqual(
    bars.map((bar) => bar.ratio),
    [0.25, 1, 0]
  );
});

test("flow figures identify edges whose nodes do not exist", () => {
  const model = buildFlowModel(
    [{ id: "a" }, { id: "b" }],
    [
      { from: "a", to: "b" },
      { from: "b", to: "missing" }
    ]
  );
  assert.deepEqual(model.invalid, [{ from: "b", to: "missing" }]);
});

test("scenario evaluation selects a mode and preserves a bad outcome", () => {
  const result = evaluateScenario([
    { mode: "simulation", result: "Validation blocks it.", outcome: "bad" }
  ]);
  assert.deepEqual(result, {
    bad: true,
    result: "Validation blocks it.",
    mode: "simulation"
  });
});
