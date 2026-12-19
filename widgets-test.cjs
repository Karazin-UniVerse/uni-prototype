const { JSDOM, VirtualConsole } = require("jsdom"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const errors = [],
  vc = new VirtualConsole(),
  saved = new Map();
vc.on("jsdomError", (e) => {
  errors.push(e);
  console.error(e.detail || e.message);
});
const source = fs.readFileSync("Jinx-Folio-III.html", "utf8");
function boot() {
  return new JSDOM(source, {
    url: "file:///offline/Jinx-Folio-III.html",
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(w) {
      w.fetch = () => {
        throw Error("offline");
      };
      w.scrollTo = () => {};
      w.TextEncoder = TextEncoder;
      Object.defineProperty(w, "localStorage", {
        value: {
          getItem: (k) => saved.get(k) || null,
          setItem: (k, v) => saved.set(k, v),
        },
      });
      w.HTMLDialogElement.prototype.close = function () {
        this.open = false;
        setTimeout(() => this.dispatchEvent(new w.Event("close")), 0);
      };
      w.HTMLDialogElement.prototype.showModal = function () {
        this.open = true;
      };
    },
  });
}
let dom = boot(),
  w = dom.window,
  d = w.document;
const $ = (s) => d.querySelector(s),
  all = (s) => [...d.querySelectorAll(s)],
  wait = (ms = 85) => new Promise((r) => setTimeout(r, ms));
async function click(s) {
  let el = typeof s === "string" ? $(s) : s;
  assert.ok(el, String(s));
  el.click();
  await wait();
}
async function change(s, v) {
  const el = $(s);
  assert.ok(el, s);
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(
    el,
    v,
  );
  el.dispatchEvent(
    new w.Event(el.tagName === "SELECT" ? "change" : "input", {
      bubbles: true,
    }),
  );
  await wait();
}
function fire(el, name, props = {}) {
  let e = new w.Event(name, { bubbles: true, cancelable: true });
  Object.assign(e, props);
  el.dispatchEvent(e);
}
function stored() {
  return JSON.parse(saved.get("universe-jinx-folio3-1"));
}

async function drag(selector, x, y, touch = false, cancel = false) {
  const el = $(selector);
  assert.ok(el);
  $(".widget-grid").getBoundingClientRect = () => ({ width: 1200 });
  const a = {
    pointerId: 10,
    button: 0,
    isPrimary: true,
    pointerType: touch ? "touch" : "mouse",
  };
  fire(el, "pointerdown", { ...a, clientX: 50, clientY: 190 });
  fire(el, "pointermove", { ...a, clientX: 50 + x, clientY: 190 + y });
  await wait(25);
  assert.ok($(".widget-ghost"));
  fire(el, cancel ? "pointercancel" : "pointerup", {
    ...a,
    clientX: 50 + x,
    clientY: 190 + y,
  });
  await wait();
  assert.ok(!$(".widget-ghost"));
}
const byId = (id) => stored().widgets.find((x) => x.id === id);
function valid() {
  const cells = new Set();
  for (const b of stored().widgets) {
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= 4);
    for (let x = b.x; x < b.x + b.w; x++)
      for (let y = b.y; y < b.y + b.h; y++) {
        let k = x + "-" + y;
        assert.ok(!cells.has(k), k);
        cells.add(k);
      }
  }
}
async function run() {
  await wait(400); assert.equal(d.body.dataset.scheme,"jinx");assert.ok($(".hero.scenery") && $("#widgets .studio"));
  assert.equal(all("[data-widget]").length, 4);
  await drag("[data-widget=schedule] .drag-tile", 608, 0);
  assert.equal(byId("schedule").x, 2);
  assert.equal(byId("tasks").x, 0);
  valid();
  await drag("[data-widget=tasks] .resize-widget", 304, 76, true);
  assert.equal(byId("tasks").w, 3);
  assert.equal(byId("tasks").h, 7);
  valid();
  await click(".widget-undo");
  assert.equal(byId("tasks").w, 2);
  await drag("[data-widget=tasks] .resize-widget", 304, 76, false, true);
  assert.equal(byId("tasks").w, 2);
  await click(".arrange");
  await click("[data-widget=marks] .remove-widget");
  assert.ok(!$("[data-widget=marks]"));
  await click(".widget-undo");
  await click(".arrange");
  for (const id of [
    "note",
    "timer",
    "events",
    "courses",
    "quick",
    "stats",
    "pins",
    "plan",
  ]) {
    await click(".add-widget");
    assert.equal(all(".widget-choice").length, 14);
    await click("[data-add=" + id + "]");
    valid();
    assert.ok($("[data-widget=" + id + "]"));
  }
  await change(".memo-widget textarea", "Моя нотатка");
  assert.equal(stored().scratch, "Моя нотатка");
  fire($("[data-widget=note] .resize-widget"), "keydown", {
    key: "ArrowRight",
  });
  await wait();
  assert.equal(byId("note").w, 2);
  valid();
  let desktopBoxes = JSON.stringify(
    stored().widgets.map(({ id, x, y, w, h }) => [id, x, y, w, h]),
  );
  w.matchMedia = (query) => ({ matches: query.includes("max-width") });
  const topId = stored().widgets[0].id;
  fire(cardHandle(topId), "keydown", { key: "ArrowDown" });
  function cardHandle(id) {
    return $('[data-widget="' + id + '"] .drag-tile');
  }
  await wait();
  assert.equal(byId(topId).phone, 1);
  assert.equal(
    JSON.stringify(
      stored().widgets.map(({ id, x, y, w, h }) => [id, x, y, w, h]),
    ),
    desktopBoxes,
  );
  let savedGrid = JSON.stringify(stored().widgets);
  w.close();
  dom = boot();
  w = dom.window;
  d = w.document;
  await wait(400);
  assert.equal($(".memo-widget textarea").value, "Моя нотатка");
  assert.equal(all("[data-widget]").length, 12);
  assert.equal(JSON.stringify(stored().widgets), savedGrid);
  await click(".arrange");
  await click(".pack");
  valid();
  await click(".reset-grid");
  assert.equal(all("[data-widget]").length, 4);
  await click(".widget-undo");
  assert.equal(all("[data-widget]").length, 12);
  valid();
  assert.equal(errors.length, 0);
  console.log(
    "PASS: all widgets, pointer drag, touch resize, cancel, remove, undo, keyboard, packing, reset, persistence, no overlaps",
  );
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => w.close());














