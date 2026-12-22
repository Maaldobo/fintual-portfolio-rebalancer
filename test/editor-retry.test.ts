import assert from "node:assert/strict";
import { mkdtempDisposableSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { setImmediate } from "node:timers/promises";
import { WorkspaceService, type Draft } from "../src/workspace-service.ts";

// Resolve the browser's root-relative imports only while loading the real editor.
const web = new URL("../web/", import.meta.url);
async function loadEditor() {
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL?.startsWith(web.href) && specifier.startsWith("/")) {
        return next(new URL(specifier.slice(1), web).href);
      }
      return next(specifier);
    },
  });
  try {
    return (await import(new URL("portfolio-ui.js", web).href)).portfolioUI;
  } finally {
    hooks.deregister();
  }
}
const portfolioUI = await loadEditor();

// Only form controls are interactive here. The browser check covers layout and polling.
class Control {
  value = "";
  textContent = "";
  hidden = false;
  checked = false;
  disabled = false;
  style = {};
  dataset = {};
  onclick!: () => void | Promise<void>;
  onchange!: () => void;
  oninput!: () => void;
  closest() { return this; }
  querySelectorAll() { return []; }
  setAttribute() {}
  append() {}
  replaceChildren() {}
  scrollIntoView() {}
}

function editor(t: TestContext) {
  const dir = mkdtempDisposableSync(join(tmpdir(), "portfolio-review-"));
  t.after(() => dir.remove());
  const service = new WorkspaceService(dir.path);
  let state = service.state();
  const controls = new Map<string, Control>();
  function find(key: string): Control {
    if (!controls.has(key)) controls.set(key, Object.assign(new Control(), { querySelector: find }));
    return controls.get(key)!;
  }
  const field = (id: string) => find("#" + id);
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { createElement: () => new Control(), createTextNode: (text: string) => text },
  });
  t.after(() => { Reflect.deleteProperty(globalThis, "document"); });
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const saves: Draft[] = [];
  const previews: ReturnType<WorkspaceService["preview"]>[] = [];
  let beforeSave = async () => {};
  t.mock.method(globalThis, "fetch", async (path: string, init: { body: string }) => {
    const data: Draft = JSON.parse(init.body);
    if (path === "/api/workspace/preview") {
      const preview = service.preview(data);
      previews.push(preview);
      return Response.json(preview);
    }
    assert.equal(path, "/api/workspace/save");
    saves.push(data);
    await beforeSave();
    try {
      return Response.json(service.save(data));
    } catch (error) {
      return Response.json({ error: (error as Error).message }, { status: 400 });
    }
  });
  const ui = portfolioUI(find("root"), () => state, (next: typeof state) => { state = next; }, () => {});
  const save = field("save-portfolio");
  const confirm = field("confirm-portfolio");
  const review = field("review-portfolio");
  return {
    save, confirm, review, field, previews, saves, service, ui,
    open(id?: string) {
      ui.open(id);
      field("continue-allocation").onclick();
    },
    async preview() {
      t.mock.timers.tick(160);
      await setImmediate();
      assert.equal(review.disabled, false);
    },
    approve() {
      review.onclick();
      assert.equal(confirm.checked, false);
      assert.equal(save.disabled, true);
      confirm.checked = true;
      confirm.onchange();
      assert.equal(save.disabled, false);
    },
    onSave(action: () => Promise<void>) { beforeSave = action; },
    reprice(render = true) {
      state = service.editQuote({ revision: state.revision, symbol: "AAPL", kind: "price", value: "400" });
      if (render) ui.render();
    },
    assertEditing() {
      assert.equal(field("portfolio-review-step").hidden, true);
      assert.equal(field("portfolio-allocation-step").hidden, false);
      assert.equal(confirm.checked, false);
      assert.equal(save.disabled, true);
      assert.equal(review.disabled, true);
    },
  };
}

test("a quote poll during a rejected save requires a new preview and approval before retry", async t => {
  const e = editor(t);
  e.open("legacy");
  e.field("portfolio-name").value = "Revised";
  e.field("portfolio-name").oninput();
  await e.preview();
  e.approve();
  let release!: () => void;
  e.onSave(() => new Promise<void>(resolve => { release = resolve; }));
  const pending = e.save.onclick();
  e.reprice();
  e.assertEditing();
  assert.equal(e.field("cancel-portfolio").disabled, true);
  await e.save.onclick();
  assert.equal(e.saves.length, 1);
  release();
  await pending;
  e.assertEditing();
  assert.equal(e.service.state().portfolios[0]!.name, "Portafolio inicial");
  assert.equal(e.field("portfolio-name").value, "Revised");
  await e.save.onclick();
  assert.equal(e.saves.length, 1);
  await e.preview();
  assert.deepEqual(e.previews.map(p => [p.revision, p.portfolio.totalValue]), [[0, "1500"], [1, "2100"]]);
  e.review.onclick();
  await e.save.onclick();
  assert.equal(e.saves.length, 1);
  assert.equal(e.confirm.checked, false);
  e.confirm.checked = true;
  e.confirm.onchange();
  e.onSave(async () => {});
  await e.save.onclick();
  assert.deepEqual(e.saves.map(s => s.revision), [0, 1]);
  assert.equal(e.service.state().portfolios[0]!.name, "Revised");
  assert.equal(e.service.state().revision, 2);
});

test("a failed request also clears approval when the workspace revision stays the same", async t => {
  const e = editor(t);
  e.open("legacy");
  await e.preview();
  e.approve();
  e.onSave(async () => { throw Error("Connection lost"); });
  await e.save.onclick();
  e.assertEditing();
  assert.match(e.field("form-error").textContent, /Connection lost/);
  await e.preview();
  assert.deepEqual(e.previews.map(p => p.revision), [0, 0]);
  e.approve();
  assert.equal(e.service.state().revision, 0);
});

test("a stale reviewed revision cannot be upgraded at click time before rendering", async t => {
  const e = editor(t);
  e.open("legacy");
  await e.preview();
  e.approve();
  e.reprice(false);
  await e.save.onclick();
  assert.equal(e.saves.length, 0);
  e.assertEditing();
  assert.equal(e.service.state().revision, 1);
});

test("a price change without a pending save returns the editor to allocation", async t => {
  const e = editor(t);
  e.open("legacy");
  await e.preview();
  e.approve();
  e.reprice();
  e.assertEditing();
  await e.preview();
  assert.equal(e.previews[1]!.portfolio.totalValue, "2100");
  e.approve();
  assert.equal(e.saves.length, 0);
});

test("creation submits the reviewed name and generated funds even if controls change silently", async t => {
  const e = editor(t);
  e.open();
  await e.preview();
  const reviewed = e.previews[0]!.portfolio;
  e.approve();
  e.field("portfolio-name").value = "Unreviewed";
  e.field("portfolio-funds").value = "123";
  await e.save.onclick();
  assert.equal(e.saves[0]!.name, reviewed.name);
  assert.equal(e.saves[0]!.funds, reviewed.initialFunds);
  assert.deepEqual(e.saves[0]!.allocations, reviewed.allocations);
  assert.equal(e.service.state().portfolios[1]!.name, reviewed.name);
});
