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
  await wait(450);
  assert.equal(d.body.dataset.scheme, "jinx");
  await click(".mode-button");
  assert.equal(all(".compare-schemes .theme-options button").length, 8);
  for (const [i, key] of [
    "gold",
    "dusk",
    "notion",
    "black",
    "vice",
    "jinx",
    "snow",
    "cyber",
  ].entries()) {
    await click(all(".compare-schemes .theme-options button")[i]);
    assert.equal(d.body.dataset.scheme, key);
    assert.equal(d.body.classList.contains("dark"), !["jinx","snow"].includes(key));
  }
  await click(".scheme-now .link");
  assert.equal(d.body.dataset.scheme, "jinx");
  await click(".compare-schemes .theme-options button:nth-child(7)");
  await click(".compare-schemes .primary");
  await click('[data-widget="offers"] .edit-tile');
  await change(".tile-mode", "2");
  await click(".save-tile");
  assert.ok($('[data-widget="offers"]').textContent.includes("Atlas Lab"));
  await click(".tools .avatar");
  await btn("Talent Profile ↗");
  assert.ok($(".h-identity"));
  await btn("Project Spaces", "nav button");
  assert.equal(all(".h-project").length, 4);
  assert.equal(all(".space-team").length,4);
  assert.equal($(".space-summary b").textContent,"4");
  await click(".h-project .space-tag");
  assert.ok($(".selected-tag"));
  assert.ok($(".h-project .space-tag[aria-pressed=true]"));
  await click(".selected-tag");
  assert.equal(all(".h-project").length,4);
  await change(".h-tools input","Atlas Lab");
  assert.equal($(".space-summary b").textContent,"1");
  await click(".space-summary .link");
  assert.equal(all(".h-project").length,4);
  await btn("Таланти");
  const more=$(".h-talent .tags-more");
  assert.ok(more);
  await click(more);
  assert.equal(more.getAttribute("aria-expanded"),"true");
  await click(more);
  assert.equal(more.getAttribute("aria-expanded"),"false");
  await change(".h-tools input", "s.melnyk@karazin.ua");
  assert.equal(all(".h-talent").length, 1);
  await click(".h-talent");
  assert.ok($(".hub").textContent.includes("Геоінформатика"));
  await btn("Мій профіль");
  await btn("Редагувати");
  await change('[name="title"]', "QA Tester");
  await btn("Надіслати на модерацію");
  assert.ok(!$(".h-identity").textContent.includes("QA Tester"));
  await btn("Модерація · 1");
  await btn("Схвалити");
  assert.ok($(".h-identity").textContent.includes("QA Tester"));
  await btn("Резюме ↗");
  let printed = false;
  w.print = () => (printed = true);
  await btn("Друк / Зберегти PDF");
  assert.ok(printed);
  assert.ok($("#hub-paper").textContent.includes("Study Loop"));
  await btn("Посади");
  await click(
    all(".h-project").find((x) => x.textContent.includes("Atlas Lab")),
  );
  await btn("Відгукнутися");
  await btn("Подати заявку");
  await change(actor, "1");
  await btn("Прийняти");
  await change(actor, "0");
  await btn("Мій профіль");
  assert.ok($(".h-pair").textContent.includes("Atlas Lab"));
  await click(".h-create");
  await change("dialog [name=name]", "Test Lab");
  await change("dialog [name=about]", "New project");
  await change("dialog [name=pattern]", "3");
  await change("dialog input[type=color]", "#de1177");
  const art = $(".project-design svg.ribbon-art").dataset.scene;
  assert.ok(art.endsWith("-3"));
  await btn("Створити проєкт");
  assert.equal($(".project-hero svg").dataset.scene, art);
  assert.equal(
    $(".project-hero .project-cover").style.getPropertyValue("--project-hue"),
    "#de1177",
  );
  await btn("Редагувати");
  await change("dialog [name=motion]", "off");
  await btn("Зберегти", "dialog button");
  assert.ok($(".project-hero .project-cover.frozen"));
  await btn("＋ Посада");
  await change("dialog [name=title]", "Mentor");
  await change("dialog [name=description]", "Test");
  await change("dialog [name=skills]", "UX");
  await click("dialog .h-tick input");
  await btn("Додати посаду");
  await btn("Посади");
  assert.equal($(".h-project .project-cover.frozen svg").dataset.scene, art);
  await click(".h-project .project-cover.frozen");
  await btn("Запросити");
  await click(all("dialog .line").find((x) => x.textContent.includes("Марта")));
  await change(actor, "3");
  await btn("Прийняти");
  await btn("Мій профіль");
  assert.ok($(".h-pair").textContent.includes("Test Lab"));
  w.close();
  dom = boot();
  w = dom.window;
  d = w.document;
  await wait(400);
  assert.equal(d.body.dataset.scheme, "snow");
  await btn("Project Spaces", "nav button");
  await btn("Мій профіль");
  assert.ok($(".h-pair").textContent.includes("Test Lab"));
  await btn("Проєкти");
  assert.equal($(".h-project .project-cover.frozen svg").dataset.scene, art);
  await click(
    all(".h-project").find((x) => x.textContent.includes("Test Lab")),
  );
  await btn("Команда й посади");
  await btn("Завершити участь");
  await btn("Завершити та зберегти досвід");
  await btn("Мій профіль");
  assert.ok($(".h-pair").textContent.includes("Test Lab"));
  assert.ok($(".h-pair").textContent.includes("Фінішер"));
  assert.equal(errors.length, 0);
  console.log(
    "PASS: profile search, scientist, moderation, CV, job application, acceptance, project and role creation, invitation consent, persistence",
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => w.close());







