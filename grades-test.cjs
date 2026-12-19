const { JSDOM, VirtualConsole } = require("jsdom"),
  fs = require("fs"),
  assert = require("node:assert/strict");
const errors = [],
  vc = new VirtualConsole();
vc.on("jsdomError", (e) => {
  errors.push(e);
  console.error(e.message);
});
const dom = new JSDOM(fs.readFileSync("Jinx-Folio-III.html", "utf8"), {
  url: "file:///offline/Jinx-Folio-III.html#study/2",
  runScripts: "dangerously",
  pretendToBeVisual: true,
  virtualConsole: vc,
  beforeParse(w) {
    w.fetch = () => {
      throw Error("offline");
    };
    w.scrollTo = () => {};
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    w.HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  },
});
const w = dom.window,
  d = w.document,
  $ = (s) => d.querySelector(s),
  all = (s) => Array.from(d.querySelectorAll(s)),
  wait = (n = 65) => new Promise((r) => setTimeout(r, n));
async function click(s) {
  const e = typeof s === "string" ? $(s) : s;
  assert.ok(e, String(s));
  e.click();
  await wait();
}
async function run() {
  await wait(480);
  assert.equal(w.location.hash, "#study/2");
  assert.equal(all(".grade-dot").length, 15);
  assert.equal(all(".subject").length, 6);
  assert.equal($(".wheel strong").textContent, "90");
  assert.equal(all(".readout strong")[1].textContent, "18,3");
  assert.equal($(".journal h2 small").textContent, "90");
  const expected = [18, 20, 17, 19, 16, 20];
  for (let i = 0; i < 6; i++) {
    await click(all(".subject")[i]);
    for (let j = 0; j < 3; j++) {
      await click(all(".periods button")[j]);
      assert.equal(all(".grade-dot").length, [4, 8, 15][j]);
      assert.equal(all(".readout strong")[1].textContent, expected[i] + ",0");
      assert.equal(
        all(".band-list strong").reduce((s, e) => s + Number(e.textContent), 0),
        [4, 8, 15][j],
      );
      assert.equal($(".graph-stroke").getAttribute("d").includes("NaN"), false);
      assert.ok($(".graph-path [stroke-dasharray]"));
    }
  }
  await click(".legend-row button");
  assert.equal($(".graph-path [stroke-dasharray]"), null);
  await click(".subject-list .link");
  await click(".periods button");
  await click(".grade-dot");
  assert.equal($(".wheel strong").textContent, "6");
  assert.equal($(".journal h2 small").textContent, "6");
  await click(".band-list button:not(:disabled)");
  assert.equal(
    $(".journal h2 small").textContent,
    $(".band-list button[aria-pressed=true] strong").textContent,
  );
  await click(".band-list button[aria-pressed=true]");
  await click(".chart-hint button");
  await click(".show-more");
  assert.equal(all(".assessment").length, 13);
  await click(".assessment .line");
  assert.ok($(".assessment-note"));
  const el = $(".grade-dot");
  el.focus();
  el.dispatchEvent(
    new w.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
  );
  await wait();
  assert.equal(d.activeElement, all(".grade-dot")[1]);
  await click(".mode-button");
  await click(".compare-schemes .theme-options button:nth-child(3)");
  await click(".compare-schemes .primary");
  assert.ok(d.body.classList.contains("notion"));
  await click(".assessment-note .link");
  await wait();
  assert.ok($(".chapter-list"));
  await click(".to-chart");
  await wait(150);
  assert.ok($(".subject[aria-pressed=true]"));
  assert.equal(errors.length, 0);
  console.log(
    "PASS: offline default, 6 subjects x 3 periods, last grades, 90 assessments, week and band filters, comparison, keyboard, Notion Dark, navigation",
  );
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => w.close());







