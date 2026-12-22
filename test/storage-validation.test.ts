import assert from "node:assert/strict";
import { mkdtempDisposableSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { WebService } from "../src/web-service.ts";
import { WorkspaceService, type Workspace } from "../src/workspace-service.ts";

function directory(t: TestContext) {
  const temp = mkdtempDisposableSync(join(tmpdir(), "portfolio-restore-"));
  t.after(() => temp.remove());
  return temp.path;
}

function executed(t: TestContext) {
  const dir = directory(t);
  const service = new WorkspaceService(dir, { now: () => 1000 });
  service.executeRebalance({ id: "legacy", revision: 0, confirmed: true });
  const file = join(dir, readdirSync(dir)[0]!);
  const snapshot: Workspace = JSON.parse(readFileSync(file, "utf8"));
  assert.ok(snapshot.portfolios[0]!.lastRebalance?.trades.length);
  return { dir, service, file, snapshot };
}

// Change just one field of a genuine snapshot for each attempt. Startup must
// reject the file without silently rewriting it or creating a replacement.
function rejectsCorruption(t: TestContext, cases: Record<string, (data: Workspace) => void>) {
  const { dir, file, snapshot } = executed(t);
  const files = readdirSync(dir);
  for (const [reason, corrupt] of Object.entries(cases)) {
    const data = structuredClone(snapshot);
    corrupt(data);
    const json = JSON.stringify(data);
    writeFileSync(file, json);
    assert.throws(() => new WorkspaceService(dir), Error, reason);
    assert.equal(readFileSync(file, "utf8"), json, reason);
    assert.deepEqual(readdirSync(dir), files, reason);
  }
}

test("restore rejects missing, negative, numeric or malformed historical funding", t => {
  rejectsCorruption(t, {
    missing: d => Object.assign(d.portfolios[0]!, { initialFunds: undefined }),
    negative: d => d.portfolios[0]!.initialFunds = "-1",
    number: d => Object.assign(d.portfolios[0]!, { initialFunds: 1500 }),
    exponent: d => d.portfolios[0]!.initialFunds = "15e2",
    precision: d => d.portfolios[0]!.initialFunds = "1.00000000000000001",
  });
});

test("restore preserves zero and large sixteen-place historical funding after legacy import", t => {
  for (const [shares, expected] of [["0", "0"], ["1000000.00000001", "1000000000000.0200000000000001"]] as const) {
    const dir = directory(t);
    const allocations = [{ symbol: "AAPL", percentage: "100" }];
    const positions = [{ symbol: "AAPL", price: "1000000.00000001", shares }];
    writeFileSync(join(dir, "portfolio-1-abcd.json"), JSON.stringify({ revision: 1, positions, allocations }));
    const service = new WorkspaceService(dir);
    service.save({ id: "legacy", revision: 0, name: "Imported", allocations, confirmed: true });
    const restored = new WorkspaceService(dir).state().portfolios[0]!;
    assert.equal(restored.initialFunds, expected);
    assert.equal(restored.totalValue, expected);
  }
});

test("restore rejects invalid workspace timing and account metadata", t => {
  rejectsCorruption(t, {
    deadline: d => d.nextSimulationAt = -1,
    fractionalDeadline: d => d.nextSimulationAt = 3.5,
    id: d => d.portfolios[0]!.id = " ",
    name: d => d.portfolios[0]!.name = " ",
    length: d => d.portfolios[0]!.name = "X".repeat(81),
    cash: d => Object.assign(d.portfolios[0]!, { cash: undefined }),
    accounts: d => d.portfolios = [],
  });
});

test("restore validates the previous price and name of every market quote", t => {
  rejectsCorruption(t, {
    zero: d => d.market[9]!.previousPrice = "0",
    exponent: d => d.market[9]!.previousPrice = "1e2",
    missing: d => Object.assign(d.market[9]!, { previousPrice: undefined }),
    name: d => d.market[9]!.name = " ",
  });
});

test("restore rejects malformed receipt timestamps and impossible source revisions", t => {
  rejectsCorruption(t, {
    negativeTime: d => d.portfolios[0]!.lastRebalance!.executedAt = -1,
    fractionalTime: d => d.portfolios[0]!.lastRebalance!.executedAt = 1.25,
    missingTime: d => Object.assign(d.portfolios[0]!.lastRebalance!, { executedAt: undefined }),
    negativeRevision: d => d.portfolios[0]!.lastRebalance!.sourceRevision = -1,
    fractionalRevision: d => d.portfolios[0]!.lastRebalance!.sourceRevision = 0.5,
    sameRevision: d => d.portfolios[0]!.lastRebalance!.sourceRevision = d.revision,
    futureRevision: d => d.portfolios[0]!.lastRebalance!.sourceRevision = d.revision + 1,
  });
});

test("restore rejects empty receipts, duplicate fills and unsupported symbols or sides", t => {
  rejectsCorruption(t, {
    nullReceipt: d => Object.assign(d.portfolios[0]!, { lastRebalance: null }),
    empty: d => d.portfolios[0]!.lastRebalance!.trades = [],
    duplicate: d => {
      const trades = d.portfolios[0]!.lastRebalance!.trades;
      trades.push({ ...trades[0]! });
    },
    unknown: d => d.portfolios[0]!.lastRebalance!.trades[0]!.symbol = "UNKNOWN",
    side: d => Object.assign(d.portfolios[0]!.lastRebalance!.trades[0]!, { side: "HOLD" }),
  });
});

test("restore rejects invalid fill quantities, prices and inexact monetary amounts", t => {
  rejectsCorruption(t, {
    zeroShares: d => d.portfolios[0]!.lastRebalance!.trades[0]!.shares = "0",
    negativeShares: d => d.portfolios[0]!.lastRebalance!.trades[0]!.shares = "-1",
    zeroPrice: d => d.portfolios[0]!.lastRebalance!.trades[0]!.price = "0",
    numericPrice: d => Object.assign(d.portfolios[0]!.lastRebalance!.trades[0]!, { price: 200 }),
    exponent: d => d.portfolios[0]!.lastRebalance!.trades[0]!.notional = "225e0",
    inexact: d => {
      const trade = d.portfolios[0]!.lastRebalance!.trades.find(x => x.symbol === "AAPL")!;
      assert.equal(trade.notional, "225");
      trade.notional = "225.0000000000000001";
    },
  });
});

test("restore keeps a historical execution receipt after repricing and editing targets", t => {
  const { dir, service, snapshot } = executed(t);
  const receipt = snapshot.portfolios[0]!.lastRebalance!;
  service.editQuote({ revision: 1, symbol: "AAPL", kind: "price", value: "400" });
  service.save({
    revision: 2, id: "legacy", redistribution: "manual", confirmed: true,
    allocations: [{ symbol: "MSFT", percentage: "100" }],
  });
  const restored = new WorkspaceService(dir).state();
  assert.equal(restored.revision, 3);
  assert.equal(restored.market.find(q => q.symbol === "AAPL")!.price, "400");
  assert.equal(receipt.trades.find(trade => trade.symbol === "AAPL")!.price, "200");
  assert.deepEqual(restored.portfolios[0]!.lastRebalance, receipt);
});

test("a corrupt older workspace blocks restoration even when the latest revision is valid", t => {
  const { dir, file, service, snapshot } = executed(t);
  service.editQuote({ revision: 1, symbol: "AAPL", kind: "price", value: "300" });
  snapshot.portfolios[0]!.initialFunds = "NaN";
  writeFileSync(file, JSON.stringify(snapshot));
  assert.throws(() => new WorkspaceService(dir));
});

test("restore rejects duplicate workspace revisions even below a later revision", t => {
  const { dir, service, snapshot } = executed(t);
  service.editQuote({ revision: 1, symbol: "AAPL", kind: "price", value: "300" });
  snapshot.portfolios[0]!.name = "Another writer";
  writeFileSync(join(dir, "workspace-1-abcd.json"), JSON.stringify(snapshot));
  assert.throws(() => new WorkspaceService(dir));
});

test("duplicate legacy revisions block both the original service and workspace migration", t => {
  const dir = directory(t);
  const legacy = new WebService(dir);
  const saved = legacy.save({ revision: 0, removed: ["NVDA"], policy: { kind: "proportional" }, confirmed: true });
  const conflicting = { ...saved.configuration, cash: "5" };
  writeFileSync(join(dir, "portfolio-1-abcd.json"), JSON.stringify(conflicting));
  assert.throws(() => new WebService(dir));
  assert.throws(() => new WorkspaceService(dir));
});

test("legacy cash may be omitted but cannot be null or an invalid decimal", t => {
  const dir = directory(t);
  const file = join(dir, "portfolio-1-abc.json");
  const data = { ...new WebService(dir).state().configuration, revision: 1 };
  for (const cash of [null, "", "1e2", 0, "-1"]) {
    writeFileSync(file, JSON.stringify({ ...data, cash }));
    assert.throws(() => new WebService(dir), Error, String(cash));
  }
  writeFileSync(file, JSON.stringify(data));
  assert.equal(new WebService(dir).state().plan.totalValue, "1500");
});

test("new account snapshots keep the positive eight-place deposit rule", t => {
  const dir = directory(t);
  new WorkspaceService(dir).save({
    revision: 0, name: "New", funds: "1000", confirmed: true,
    allocations: [{ symbol: "AAPL", percentage: "100" }],
  });
  const file = join(dir, readdirSync(dir)[0]!);
  const data: Workspace = JSON.parse(readFileSync(file, "utf8"));
  for (const amount of ["0", "1.000000001", "1000000000000"]) {
    data.portfolios[1]!.initialFunds = amount;
    writeFileSync(file, JSON.stringify(data));
    assert.throws(() => new WorkspaceService(dir), Error, amount);
  }
});

test("duplicate internal revisions fail even when filenames have different numbers", t => {
  const { dir, snapshot } = executed(t);
  writeFileSync(join(dir, "workspace-99-aaaa.json"), JSON.stringify(snapshot));
  assert.throws(() => new WorkspaceService(dir), /duplicate.*revision.*1/i);
});

test("revision gaps and the same revision in separate snapshot families are valid", t => {
  const { dir, snapshot } = executed(t);
  const legacy = new WebService(dir);
  legacy.save({ revision: 0, removed: ["NVDA"], policy: { kind: "proportional" }, confirmed: true });
  writeFileSync(join(dir, "workspace-8-aaaa.json"), JSON.stringify({ ...snapshot, revision: 8 }));
  assert.equal(new WorkspaceService(dir).state().revision, 8);
  assert.equal(new WebService(dir).state().configuration.revision, 1);
});

test("startup identifies the invalid file without exposing its raw contents", t => {
  const dir = directory(t);
  const file = "workspace-1-abcd.json";
  writeFileSync(join(dir, file), "not JSON: sample contents");
  assert.throws(() => new WorkspaceService(dir), (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.ok(error.message.includes(file));
    assert.ok(!error.message.includes("sample contents"));
    return true;
  });
});

test("restore rejects receipts implying negative prior holdings or cash", t => {
  rejectsCorruption(t, {
    shares: data => {
      const trades = data.portfolios[0]!.lastRebalance!.trades;
      const buy = trades.find(trade => trade.symbol === "MSFT")!;
      assert.equal(buy.side, "BUY");
      Object.assign(buy, { shares: "10", notional: "4000" });
    },
    cash: data => {
      const trades = data.portfolios[0]!.lastRebalance!.trades;
      const sell = trades.find(trade => trade.symbol === "AAPL")!;
      assert.equal(sell.side, "SELL");
      Object.assign(sell, { shares: "2", notional: "400" });
    },
  });
});

test("restore accepts a full exit even when later quotes have changed", t => {
  const dir = directory(t);
  const service = new WorkspaceService(dir, { now: () => 0 });
  service.save({
    id: "legacy", revision: 0, redistribution: "manual", confirmed: true,
    allocations: [{ symbol: "MSFT", percentage: "100" }],
  });
  service.executeRebalance({ id: "legacy", revision: 1, confirmed: true });
  const saved = service.editQuote({ revision: 2, symbol: "AAPL", kind: "price", value: "800" });
  const restored = new WorkspaceService(dir).state().portfolios[0]!;
  assert.deepEqual(restored, saved.portfolios[0]);
  assert.deepEqual(restored.positions, [{ symbol: "MSFT", shares: "3.75" }]);
  assert.equal(restored.lastRebalance!.trades.find(t => t.symbol === "AAPL")!.price, "200");
});
