const { JSDOM, VirtualConsole } = require("jsdom"),
  fs = require("fs"),
  assert = require("node:assert/strict");
const errors = [],
  vc = new VirtualConsole();
vc.on("jsdomError", (e) => {
  errors.push(e);
  console.error(e.detail || e.message);
});
const dom = new JSDOM(fs.readFileSync("Jinx-Folio-III.html", "utf8"), {
  url: "file:///offline/Jinx-Folio-III.html#study/1",
  runScripts: "dangerously",
  pretendToBeVisual: true,
  virtualConsole: vc,
  beforeParse(w) {
    w.fetch = () => {
      throw Error("offline");
    };
    w.scrollTo = () => {};
    w.HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
  },
});
const w = dom.window,
  d = w.document,
  $ = (s) => d.querySelector(s),
  all = (s) => Array.from(d.querySelectorAll(s)),
  wait = (n = 70) => new Promise((r) => setTimeout(r, n));
async function click(s) {
  let b = typeof s === "string" ? $(s) : s;
  assert.ok(b, String(s));
  b.click();
  await wait();
}
function change(el, v) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(
    el,
    v,
  );
  el.dispatchEvent(
    new w.Event(el.tagName === "SELECT" ? "change" : "input", {
      bubbles: true,
    }),
  );
}
function fire(el, name, props = {}) {
  let e = new w.Event(name, { bubbles: true, cancelable: true });
  Object.assign(e, props);
  el.dispatchEvent(e);
}
const card = (i) => $('[data-index="' + i + '"]');
const slot = (i) => card(i)?.closest("[data-lane]")?.dataset.lane;
const dateSlot = (i) => card(i)?.closest("[data-day]")?.dataset.day;
const order = () =>
  all(".work-item")
    .map((el) => el.dataset.index)
    .join("");
async function move(el, to, y = 0) {
  const dataTransfer = { setData() {} };
  fire(el, "dragstart", { dataTransfer });
  await wait(20);
  fire(to, "dragover", { dataTransfer, clientY: y });
  fire(to, "drop", { dataTransfer, clientY: y });
  fire(el, "dragend", { dataTransfer });
  await wait(285);
}
async function test() {
  await wait(360);
  assert.equal(w.location.hash, "#study/1");
  assert.equal(all(".work-item").length, 18);
  assert.deepEqual(
    all(".lane").map((el) => el.querySelectorAll(".work-item").length),
    [6, 6, 6],
  );
  await move(card(0), $(".lane.s2"));
  assert.equal(slot(0), "2");
  assert.equal($(".note-count").textContent, "0 / 18 здано");
  await click(".undo");
  assert.equal(slot(0), "1");
  await move(card(1), card(0), -1);
  assert.equal(slot(1), "1");
  await click(card(1).querySelector(".plan-progress"));
  await click(card(1).querySelector(".check"));
  assert.equal(card(1).querySelector(".plan-progress").textContent, "1/3");
  await click(".view-switch button:first-child");
  const previous = order();
  await move(card(5), card(1), -1);
  assert.equal(order()[0], "5");
  await click(".undo");
  assert.equal(order(), previous);
  fire(card(1).querySelector(".grab"), "keydown", { key: "ArrowDown" });
  await wait();
  assert.notEqual(order(), previous);
  await click(".view-switch button:nth-child(3)");
  assert.equal(dateSlot(1), "1");
  await move(card(1), $('[data-day="4"]'));
  assert.equal(dateSlot(1), "4");
  assert.ok($(".plan-alert").textContent.includes("Після дедлайну"));
  assert.ok($(".day-summary").textContent.includes("15 груд"));
  await click(".undo");
  assert.equal(dateSlot(1), "1");
  let handle = card(1).querySelector(".grab");
  handle.setPointerCapture = () => {};
  d.elementFromPoint = () => $('[data-day="0"]');
  fire(handle, "pointerdown", {
    pointerType: "touch",
    isPrimary: true,
    clientX: 40,
    clientY: 180,
    pointerId: 5,
  });
  fire(handle, "pointermove", {
    pointerType: "touch",
    clientX: 90,
    clientY: 250,
    pointerId: 5,
  });
  fire(handle, "pointerup", {
    pointerType: "touch",
    clientX: 90,
    clientY: 250,
    pointerId: 5,
  });
  await wait(300);
  assert.equal(dateSlot(1), "0");
  assert.ok(!$(".task-ghost"));
  await click(".view-switch button:nth-child(2)");
  assert.equal(slot(1), "1");
  await click(card(1).querySelector(".plan-more"));
  change($(".plan-editor select"), "2");
  await wait();
  change($(".plan-editor input"), "2026-12-16");
  await wait();
  await click(".plan-editor .primary");
  assert.equal(slot(1), "2");
  await click(".filter-tasks");
  change($(".planner-filters select"), "1");
  await wait();
  assert.equal(all(".work-item").length, 3);
  await click(".planner-filters .link");
  assert.equal(all(".work-item").length, 18);
  await click(card(1).querySelector(".work-title"));
  await wait(125);
  assert.match($(".plan-inline").textContent, /16 грудня/);
  assert.ok($(".checklist input").checked);
  change($(".response textarea"), "Демо");
  await wait();
  await click(".response .primary");
  await click(".return");
  await wait(150);
  assert.equal(slot(1), "2");
  assert.equal($(".note-count").textContent, "1 / 18 здано");
  await move(card(1), $(".lane.s0"));
  assert.equal(slot(1), "2");
  assert.equal(errors.length, 0);
  console.log(
    "PASS: 3 views, drag/drop, board status, order, calendar and fixed deadline, touch, keyboard, undo, plan editor, filters, checklist, submission",
  );
}
test()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => w.close());
















