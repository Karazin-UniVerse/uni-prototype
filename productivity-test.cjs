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

async function btn(t, s = "button") {
  const el = all(s).find((x) => x.textContent.trim() === t);
  assert.ok(el, t + " " + d.querySelector("main").textContent.slice(0, 450));
  await click(el);
}
const actor = 'select[aria-label="Демо-учасник"]';

(async () => {
  await wait(350);
  const host = () => $("#productivity");
  const root = () => host().shadowRoot;
  const find = (s) => root().querySelector(s);
  const hit = async (s) => {
    assert.ok(find(s), s);
    await click(find(s));
  };
  assert.ok($("[data-widget=schedule]").textContent.includes("Продуктивність"));
  await click(all("header nav button")[2]);
  assert.equal(w.location.hash, "#productivity");
  assert.equal(root().querySelectorAll(".tab").length, 5);
  assert.ok(find(".today-task"));
  assert.equal(host().dataset.theme,"jinx");
  await hit(".secret-book");
  assert.equal(find(".secret-book").getAttribute("aria-pressed"),"true");
  assert.equal(stored().yuumiBook,true);
  function checkIcon(cat){
    assert.equal(root().querySelectorAll(".xp-banner svg").length,1);
    assert.equal(!!find(".xp-banner .yuumi-art"),cat);
    assert.equal(!!find(".xp-banner .pages"),!cat);
  }
  checkIcon(true);
  assert.ok(find(".pulse .weekly-ink path"));
  w.chooseTheme(3);await wait();checkIcon(false);
  w.chooseTheme(5);await wait();checkIcon(true);
  w.close();dom=boot();w=dom.window;d=w.document;await wait(350);
  await click(all("header nav button")[2]);
  checkIcon(true);
  await hit(".secret-book");
  assert.equal(stored().yuumiBook,false);checkIcon(false);
  await hit('.today-task .tags button');
  assert.ok(find('[data-act="unfilter"]'));
  await hit('[data-act="unfilter"]');
  assert.ok(find('[data-id="-1000"]'));
  assert.equal(stored().planning.days[0], 0);
  await hit("[data-act=new]");
  find("#f-title").value = "Тест Canvas";
  await hit("[data-act=save]");
  assert.ok(
    stored().productivity.personal.some((t) => t.title === "Тест Canvas"),
  );
  await hit('[data-act=edit][data-id="-1000"]');
  find("#f-date").value = "2026-12-17";
  await hit("[data-act=save]");
  assert.equal(stored().planning.days[0], 3);
  for (const name of ["week", "board", "calendar", "habits"]) {
    await hit('[data-k="' + name + '"]');
    assert.ok(find(".layout").textContent.trim());
    if (name === "calendar") {
      await hit(".cal-cell.today");
      await hit(".modal [data-act=close]");
    }
  }
  const points = stored().productivity.points;
  assert.equal(root().querySelectorAll(".routine-icon").length, 5);
  await hit(".hbtn");
  assert.equal(stored().productivity.points, points + 5);
  assert.equal(find(".hbtn").getAttribute("aria-pressed"), "true");
  assert.equal(root().querySelectorAll(".habit-meter .filled").length, 1);
  await hit(".hbtn");
  assert.equal(stored().productivity.points, points);
  await hit("[data-k=today]");
  assert.equal(find(".milestones").open, false);
  await hit(".milestones summary");
  await hit(".hbtn");
  assert.equal(find(".milestones").open, true);
  assert.equal(root().querySelectorAll(".chap").length, 5);
  await hit("[data-k=habits]");
  assert.equal(stored().productivity.habits[0].week[0], 1);
  await click(".mode-button");
  for (let b of all(".preset-list button")) {
    await click(b);
    assert.equal(host().dataset.theme,b.dataset.preset);
    assert.ok(host().style.getPropertyValue("--action-text"));
  }
  await click(".compare-schemes .primary");
  await hit("[data-k=board]");
  await hit('[data-act=toggle][data-id="-1000"]');
  assert.equal(stored().planning.status[0], 2);
  await hit('[data-act=open][data-id="-1000"]');
  assert.equal(w.location.hash, "#assignment/1");
  w.close();
  dom = boot();
  w = dom.window;
  d = w.document;
  await wait(400);
  await click(all("header nav button")[2]);
  assert.ok(find(".kanban").textContent.includes("Тест Canvas"));
  await hit("[data-act=io]");
  const file = find("#file");
  Object.defineProperty(file, "files", {
    value: [
      {
        text: async () =>
          [
            "BEGIN:VCALENDAR",
            "BEGIN:VEVENT",
            "DTSTART:20261214T123000",
            "SUMMARY:Canvas ICS",
            "END:VEVENT",
            "END:VCALENDAR",
          ].join("\r\n"),
      },
    ],
  });
  file.dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait(140);
  assert.ok(
    stored().productivity.personal.some(
      (t) => t.title === "Canvas ICS" && t.time === "12:30",
    ),
  );
  w.location.hash = "#schedule";
  await wait(350);
  assert.equal(w.location.hash, "#productivity");
  assert.ok(find(".kanban"));
  assert.equal(errors.length, 0);
  console.log("Productivity OK");
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => w.close());
