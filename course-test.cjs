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


(async()=>{
  await wait(450);
  await click('nav button:nth-child(2)');
  for (const [j,mode] of ['list','board','month'].entries()) {
    await click(all('.plan-links button')[j]);
    assert.ok($('.planner-'+mode), mode);
    await click('.study-nav .tabs button');
  }
  await change('.course-tools input','нормалізація');
  assert.equal(all('.poster-card:not([hidden])').length,1);
  assert.ok(!$('.course-reset').hidden);
  await click('.course-reset');
  assert.equal(all('.poster-card:not([hidden])').length,6);
  assert.ok($('.course-reset').hidden);
  await click('.course');
  await change('.course-pane textarea','Нотатки');
  await click('.course-split');
  assert.equal(all('.work-pane').length,2);
  await change('.response textarea','Чернетка');
  await click('.select-task');
  assert.equal($('.response textarea').value,'Чернетка');
  await click('.new-task-tab');
  await click('[data-pick="1"]');
  await change('.response textarea','Інша робота');
  await click('.split-task');
  await click('[data-pick="0"]');
  assert.deepEqual(all('.response textarea').map(x=>x.value),['Інша робота','Чернетка']);
  await click('.work-tab.secondary .select-task');
  assert.deepEqual(all('.response textarea').map(x=>x.value),['Чернетка','Інша робота']);
  await click('.work-tab.current .close-task');
  assert.equal(all('.work-pane').length,1);
  assert.equal($('.response textarea').value,'Інша робота');
  await click('.split-task');
  await click('.pair-course');
  assert.ok($('.course-pane'));
  await click('.response [type=submit]');
  assert.ok($('.course-work').textContent.includes('Здано'));
  await click('.course-work .link');
  assert.ok($('.planner'));
  await click('.study-nav .tabs button');
  await click('.course');
  assert.equal($('.course-pane textarea').value,'Нотатки');
  await click('.course-actions .primary');
  assert.equal($('.response textarea').value,'Чернетка');
  assert.deepEqual(errors,[]);
  console.log('PASS: planner links, material split, tab swap, close, drafts, submission state');
  w.close();
})().catch(e=>{console.error(e);process.exit(1)});
