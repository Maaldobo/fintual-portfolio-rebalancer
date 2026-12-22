import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { runScenario } from "../examples/scenarios.ts";

test("balanced Markdown snapshots list each held symbol and its unchanged value", () => {
  const docs = new URL("../docs/", import.meta.url);
  const sections = readFileSync(new URL("SNAPSHOTS.md", docs), "utf8").split(/^## /m);
  for (const id of ["single-stock", "balanced", "uniform-rally"]) {
    const path = `snapshots/${id}.json`;
    const snapshot: ReturnType<typeof runScenario> = JSON.parse(readFileSync(new URL(path, docs), "utf8"));
    assert.equal(snapshot.plan.trades.length, 0, id);
    const section = sections.find(text => text.includes(`(${path})`));
    assert.ok(section, `Missing Markdown section for ${id}`);
    const rows = section.split(/\r?\n/).filter(line => line.includes("| Mantener |"));
    assert.deepEqual(rows, snapshot.positions.map(p => `| ${p.symbol} | Mantener | 0 | 0 | ${p.currentValue} |`), id);
  }
});
