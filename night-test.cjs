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
const source = fs.readFileSync("Jinx-Banner-Dark.html", "utf8");
function boot() {
  return new JSDOM(source, {
    url: "file:///offline/Jinx-Banner-Dark.html",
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
  return JSON.parse(saved.get("universe-jinx-night-1"));
}

async function btn(t, s = "button") {
  const el = all(s).find((x) => x.textContent.trim() === t);
  assert.ok(el, t + " " + d.querySelector("main").textContent.slice(0, 450));
  await click(el);
}
const actor = 'select[aria-label="Демо-учасник"]';

(async()=>{
  await wait(400); assert.ok(d.body.classList.contains('dark'));
  assert.ok($('header nav [aria-current="page"]'));
  assert.equal($('.portal-search kbd').textContent,'Ctrl K');
  assert.ok(all('.widget-symbol path').length>0);
  assert.ok(all('.widget-symbol path').every(p=>p.getAttribute('d')));
  assert.equal(all('.widget-grip').length,all('.dash-card').length);
  await click('.mode-button');
  await click('[data-preset="gold"]');
  await change('.art-strength input','45');
  assert.equal(stored().artStrength.gold,45);
  await click('.show-mini');
  assert.equal(w.getComputedStyle($('dialog>:first-child')).display,'none');
  await click('.theme-mini .round');
  assert.equal(d.body.dataset.scheme,'cyber');
  assert.equal(d.body.style.getPropertyValue('--art-factor'),'1');
  fire($('.theme-mini'),'keydown',{key:'ArrowRight'});
  await wait();
  assert.equal(d.body.dataset.scheme,'gold');
  assert.equal(d.body.style.getPropertyValue('--art-factor'),'0.45');
  await click('.mini-name');
  await click('[data-preset="jinx"]');
  await click('[data-ink-tone="light"]');
  assert.ok(!d.body.classList.contains('dark'));
  await click('[data-ink-tone="dark"]');
  assert.ok(d.body.classList.contains('dark'));
  for(const key of ['alpha','classic','enemy','fractured','fan']){
    await click('[data-print="'+key+'"]');
    assert.equal(d.body.dataset.jinxArt,key);
    assert.equal($('[data-print="'+key+'"]').getAttribute("aria-pressed"),"true");
  }
  assert.equal(d.body.dataset.jinxArt,"fan");
  await change('.art-strength input','0');
  w.close();dom=boot();w=dom.window;d=w.document;await wait(400); assert.ok(d.body.classList.contains("dark")); assert.equal(d.body.dataset.jinxArt,"fan");
  assert.equal(d.body.style.getPropertyValue('--art-factor'),'0');
  await click('.mode-button');
  await click('.art-strength button');
  assert.equal(stored().artStrength.jinx,100);
  await click('[data-preset="gold"]');
  assert.equal($('.art-strength input').value,'45');
  await click('[data-preset="snow"]');
  assert.ok(!$('.art-strength'));
  assert.equal(errors.length,0);
  console.log('Canvas OK');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
