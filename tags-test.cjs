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

(async () => {
  await wait(380);
  const open = () => click("nav button:nth-child(4)"),
    shown = () => all(".ot-card:not([hidden])"),
    facet = (id) => click('.ot-option input[value="' + id + '"]');
  assert.equal(all(".ticket .ribbon-art").length, 1);
  await open();
  assert.equal(shown().length, 12);
  assert.equal(
    new Set(all(".ot-grid .ribbon-art").map((el) => el.dataset.scene)).size,
    12,
  );
  assert.equal(new Set(all(".ribbon-banner").map((n) => n.className)).size, 6);
  assert.ok(
    all(".ot-grid .ribbon-art").every(
      (el) =>
        el.querySelector('g[class^="sc-"]') && !el.innerHTML.includes("NaN"),
    ),
  );
  assert.ok(all(".ribbon-banner h3").every((n) => n.textContent.trim()));
  const more=$('.ot-card .tags-more');
  assert.ok(more);
  const row=more.parentElement;
  assert.equal(row.querySelectorAll(".ot-chip:not([hidden])").length,4);
  await click(more);
  assert.equal(row.querySelectorAll(".ot-chip[hidden]").length,0);
  await click(more);
  await click(".ot-toggle");
  assert.ok(!$(".ot-filters").hidden);
  assert.equal(all(".ot-option input[name=tags]").length, 22);
  await facet("10");
  await facet("16");
  await facet("30");
  await facet("20");
  assert.equal(shown().length, 1);
  assert.match(shown()[0].textContent, /Health Design/);
  await click(".ot-reset");
  await change(".ot-tools input", "python remote");
  assert.equal(shown().length, 2);
  await click(".ot-available");
  assert.equal(shown().length, 1);
  await click(".ot-available");
  await click('[data-opp="6"] .course');
  assert.equal(all(".folio-picture .ribbon-art").length, 1);
  assert.ok(!$(".apply"));
  assert.ok($(".fav-program"));
  await click(".opportunities .ot-chip");
  assert.equal(shown().length, 2);
  await click(".ot-reset");
  await click('[data-opp="7"] .ot-chip');
  assert.equal(shown().length, 2);
  await click(".ot-reset");
  await click(".tabs button:nth-child(4)");
  await click(".page .primary");
  assert.ok($(".weave-preview .ribbon-art"));
  await change("dialog select[name=pattern]", "4");
  const preview = $(".weave-preview svg").dataset.scene;
  assert.ok(preview.endsWith("-4"));
  for (const k of ["head", "org", "info", "pay"])
    await change("dialog [name=" + k + "]", "Demo example");
  await click(".ot-publish summary");
  await click('dialog input[value="15"]');
  await click('dialog input[value="32"]');
  await click("dialog form .primary");
  assert.equal(all(".ot-card .ot-chip").length, 2);
  assert.equal($(".ot-card .ribbon-art").dataset.scene, preview);
  await click(".ot-card .course");
  await click(".submit-review");
  await open();
  await click(".tabs button:last-child");
  await click(".mod-demo-switch");
  const createdCard = all(".ot-card").find((c) => c.textContent.includes("Demo example"));
  assert.ok(createdCard);
  await click(createdCard.querySelector(".course"));
  await click(".approve");
  await open();
  await click(".ot-toggle");
  await facet("15");
  assert.equal(shown().length, 2);
  assert.ok(shown().some((n) => n.textContent.includes("Demo example")));
  w.close();
  dom = boot();
  w = dom.window;
  d = w.document;
  await wait(400);
  await open();
  assert.equal(shown().length, 2);
  assert.equal($('[data-opp="12"] svg.ribbon-art').dataset.scene, preview);
  assert.equal(errors.length, 0);
  console.log(
    "PASS: 22 facets, multiple selection, bilingual search, closed, clickable tags, moderation, persistence",
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => w.close());








