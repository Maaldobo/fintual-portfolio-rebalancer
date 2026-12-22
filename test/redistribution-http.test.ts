import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempDisposableSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { WorkspaceService } from "../src/workspace-service.ts";
import { createApp } from "../web/server.ts";

async function workspace(t: TestContext) {
  const dir = mkdtempDisposableSync(join(tmpdir(), "portfolio-redistribution-"));
  const server = createApp(dir.path);
  t.after(async () => {
    await server[Symbol.asyncDispose]();
    dir.remove();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const url = "http://127.0.0.1:" + address.port + "/api/workspace";
  const state = async () => (await fetch(url)).json();
  const post = async (action: "preview" | "save", draft: object) => {
    const result = await fetch(url + "/" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...draft, confirmed: action === "save" }),
    });
    return { status: result.status, body: await result.json() };
  };
  return { path: dir.path, state, post };
}

// A valid 100% distribution without NVDA would otherwise pass as a manual edit.
const removal = {
  revision: 0, id: "legacy",
  allocations: [
    { symbol: "AAPL", percentage: "30" },
    { symbol: "MSFT", percentage: "40" },
    { symbol: "AMZN", percentage: "30" },
  ],
};

async function rejectRemoval(t: TestContext, action: "preview" | "save") {
  const { path, post, state } = await workspace(t);
  const before = await state();
  for (const redistribution of [undefined, null, "", "typo", "manual ", "current-proportional", 1, true, ["manual"], {}]) {
    const result = await post(action, { ...removal, redistribution });
    assert.equal(result.status, 400, "Invalid method " + JSON.stringify(redistribution));
    assert.match(result.body.error, /repartir/);
  }
  const after = await state();
  assert.equal(after.revision, before.revision);
  assert.deepEqual(after.portfolios, before.portfolios);
  assert.deepEqual(readdirSync(path), []);
}

test("HTTP preview rejects missing or unknown redistribution on removal", t => rejectRemoval(t, "preview"));
test("HTTP save rejects missing or unknown redistribution without writing a snapshot", t => rejectRemoval(t, "save"));

test("HTTP redistribution is optional without removal but must be valid if supplied", async t => {
  const { path, post, state } = await workspace(t);
  const { allocations } = (await state()).portfolios[0];
  const adjustment = { revision: 0, id: "legacy", allocations };
  const creation = { revision: 0, name: "New portfolio", funds: "500", allocations };
  for (const draft of [adjustment, creation]) {
    for (const action of ["preview", "save"] as const) {
      assert.equal((await post(action, { ...draft, redistribution: "unknown" })).status, 400);
    }
    assert.equal((await post("preview", draft)).status, 200);
  }
  assert.deepEqual(readdirSync(path), []);
});

async function acceptRemoval(t: TestContext, redistribution: "manual" | "proportional", weights: string[]) {
  const { path, post, state } = await workspace(t);
  const before = (await state()).portfolios[0];
  const draft = { ...removal, redistribution };
  const preview = await post("preview", draft);
  assert.equal(preview.status, 200);
  const expected = removal.allocations.map(({ symbol }, i) => ({ symbol, percentage: weights[i] }));
  assert.deepEqual(preview.body.portfolio.allocations, expected);
  assert.deepEqual(readdirSync(path), []);
  const save = await post("save", draft);
  assert.equal(save.status, 200);
  assert.equal(save.body.revision, 1);
  assert.deepEqual(save.body.portfolios[0], preview.body.portfolio);
  const restored = new WorkspaceService(path).state().portfolios[0]!;
  assert.deepEqual(restored.allocations, expected);
  assert.deepEqual(restored.positions, before.positions);
  assert.equal(restored.cash, before.cash);
}

test("HTTP manual removal keeps the submitted weights through restart", t =>
  acceptRemoval(t, "manual", ["30", "40", "30"]));

test("HTTP proportional removal uses saved weights through restart", t =>
  acceptRemoval(t, "proportional", ["29.41176471", "41.17647059", "29.4117647"]));
