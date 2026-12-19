const fs = require("node:fs");
const { JSDOM, VirtualConsole } = require("jsdom"),
  assert = require("node:assert/strict");
const errors = [],
  vc = new VirtualConsole();
vc.on("jsdomError", (e) => {
  errors.push(e);
  console.error(e.detail?.stack, e.detail?.message, e.message);
});
const dom = new JSDOM(
  require("fs").readFileSync("Jinx-Folio-III.html", "utf8"),
  {
    runScripts: "dangerously",
    pretendToBeVisual: true,
    url: "file:///C:/Demo/Jinx-Folio-III.html#login",
    virtualConsole: vc,
    beforeParse(w) {
      w.scrollTo = () => {};
      w.fetch = () => {
        throw Error("offline");
      };
      w.HTMLDialogElement.prototype.showModal = function () {
        this.open = true;
      };
      w.HTMLDialogElement.prototype.close = function () {
        this.open = false;
        setTimeout(() => this.dispatchEvent(new w.Event("close")), 0);
      };
    },
  },
);
const w = dom.window,
  d = w.document,
  $ = (s) => d.querySelector(s),
  all = (s) => Array.from(d.querySelectorAll(s)),
  wait = () => new Promise((r) => setTimeout(r, 125));
async function click(s) {
  let b = typeof s === "string" ? $(s) : s;
  assert.ok(b, String(s));
  b.click();
  await wait();
}
function set(el, v) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(
    el,
    v,
  );
  el.dispatchEvent(new w.Event("input", { bubbles: true }));
}
async function test() {
  await wait();
  await wait();
  assert.ok($(".entrance"));
  const loginShot = $(".welcome-art .campus-shot");
  assert.equal(
    loginShot.src,
    "data:image/jpeg;base64," +
      fs.readFileSync("photos/login.jpg").toString("base64"),
  );
  await click(".intro-tabs button:nth-child(2)");
  assert.equal($(".intro-copy h2").textContent, "Продуктивність");
  await click(".learn-demo");
  assert.ok($(".notice"));
  await click(".sign-button");
  await new Promise((r) => setTimeout(r, 800));
  assert.equal(all(".bars button").length, 6);
  assert.equal(
    $(".scenery .campus-shot").src,
    "data:image/jpeg;base64," +
      fs.readFileSync("photos/home.jpg").toString("base64"),
  );
  assert.equal($(".scenery input"), null);
  assert.ok($(".scenery").style.getPropertyValue("--dusk"));
  assert.ok($("#rail"));
  assert.equal(typeof $("#rail").onpointerdown, "function");
  Object.defineProperty(d.documentElement, "scrollHeight", {
    get: () => 2600,
    configurable: true,
  });
  Object.defineProperty($("#rail"), "clientHeight", { get: () => 680 });
  let pos = 0;
  w.scrollTo = (_, y) => {
    pos = y;
  };
  w.railSync();
  assert.ok(!$("#rail").hidden);
  $("#rail").onkeydown({ key: "End", preventDefault() {} });
  assert.ok(pos > 1400);
  $("#rail").setPointerCapture = () => {};
  $("#rail").onpointerdown({
    button: 0,
    clientY: 10,
    target: $("#rail"),
    preventDefault() {},
  });
  $("#rail").onpointermove({ clientY: 250 });
  assert.ok(pos > 0 && pos < 1800);
  $("#rail").onpointerup();
  await click(".launch");
  set($(".focus input"), "45");
  await wait();
  assert.equal($(".dial strong").textContent, "45:00");
  await click($(".focus .row:last-of-type button"));
  await click("dialog .round");
  assert.equal($("#dock").hidden, false);
  await click("#dock button");
  await click(".focus .row:last-of-type button");
  await click('[aria-label="Скинути таймер"]');
  await click("dialog .round");
  await click('[aria-label="Наступна можливість"]');
  await click(".ticket .round");
  assert.equal($(".ticket .round").getAttribute("aria-pressed"), "true");
  await click('[aria-label="Наступний тиждень"]');
  assert.ok($(".week").textContent.includes("21"));
  await click(".weekday .link");
  await click(".bars button");
  await click(".gradesChart .line");
  assert.ok($("dialog").textContent.includes("18 / 20"));
  await click("dialog .round");
  await click(".tools button");
  set($(".results").previousElementSibling, "Лабораторна");
  await wait();
  await click(".results button");
  assert.match(w.location.hash, /assignment/);
  assert.ok(!$("dialog").open);
  set($(".response textarea"), "Тест");
  await click(".checklist input");
  await click(".return");
  await wait();
  await click(".next");
  assert.equal($(".response textarea").value, "Тест");
  assert.ok($(".checklist input").checked);
  await click(".response .link");
  assert.equal($(".preview").textContent, "Тест");
  await click(".response .primary");
  assert.ok($(".sent-work").textContent.includes("Здано"));
  await click(".return");
  await wait();
  await click("footer button");
  await click(".swatch:nth-child(2)");
  await click(".theme-options button:nth-child(2)");
  assert.ok(d.body.classList.contains("dark"));
  await click(".theme-options button:nth-child(3)");
  assert.ok(d.body.classList.contains("notion"));
  await click("dialog .round");
  await click("nav button:nth-child(2)");
  assert.equal(all(".poster-card .icon-cover").length, 6);
  await click(".mark");
  assert.ok($(".mark.marked"));
  set($(".searchbox input"), "Алго");
  assert.equal(all(".poster-card:not([hidden])").length, 1);
  set($(".searchbox input"), "");
  await click(".course");
  assert.match(w.location.hash, /course/);
  assert.ok(!$("dialog").open);
  await click(".chapter .pad");
  set($(".details-layout textarea"), "Мій запис");
  await click(".chapter:nth-of-type(4)>button");
  await click("aside .line");
  assert.match(w.location.hash, /assignment/);
  w.history.back();
  await wait();
  await wait();
  assert.equal($(".details-layout textarea").value, "Мій запис");
  assert.equal($(".chapter-list .tag").textContent, "1 із 3 прочитано");
  await click(".return");
  await wait();
  assert.equal($(".searchbox input").value, "");
  await click(".tabs button:nth-child(2)");
  await click(".tabs button:nth-child(3)");
  await click("nav button:nth-child(3)");
  const prod = $("#productivity").shadowRoot;
  assert.equal(prod.querySelectorAll(".tab").length, 5);
  prod.querySelector('[data-k=week]').click();
  assert.equal(prod.querySelectorAll(".sec-title").length,7);
  prod.querySelector('[data-k=calendar]').click();
  prod.querySelector('.cal-cell.today').click();
  assert.ok(prod.querySelector('.modal'));
  prod.querySelector('.modal [data-act=close]').click();
  assert.ok(!prod.querySelector('.modal'));
  await click("nav button:nth-child(4)");
  assert.equal(all(".poster-card").length, 12);
  await click(".mark");
  assert.ok($(".mark.marked"));
  set($(".searchbox input"), "Warsaw");
  assert.ok(!$("#none-found").hidden);
  set($(".searchbox input"), "");
  await click(".course");
  assert.match(w.location.hash, /opportunity/);
  assert.ok(!$("dialog").open);
  await click(".opportunities .tabs button:nth-child(2)");
  assert.ok($(".steps"));
  await click(".apply");
  set($(".application textarea"), "demo");
  await click(".application form .primary");
  assert.ok($(".confirmed").textContent.includes("На розгляді"));
  await click(".confirmed .pad");
  await click(".page .primary");
  for (let el of all("form input:not([type=checkbox],[type=file],[type=color],[type=range]),form textarea"))
    el.value = "Hello";
  await click("form button");
  await click(".tabs button:last-child");
  await click(".course");
  await click(".approve");
  await click(".avatar");
  assert.ok($(".account"));
  await click(".avatar-edit");
  await click(".faces button:nth-child(3)");
  await click(".picker button:nth-child(4)");
  await click(".editor .primary");
  assert.ok($(".tools .avatar svg"));
  await click(".personal-progress .tabs button:nth-child(2)");
  assert.equal($(".gauge b").textContent, "92%");
  await click('.theme-account [data-preset="snow"]');
  assert.ok(!d.body.classList.contains("dark"));
  await click(".logout");
  assert.ok($(".entrance"));
  await click(".sign-button");
  await new Promise((r) => setTimeout(r, 800));
  assert.ok($(".scenery"));
  assert.equal(errors.length, 0);
  assert.equal(all("script[src], link[href], img[src]:not([src^=\"data:image/jpeg;base64,\"])").length, 0);
  console.log(
    "PASS: offline document, React controls, focus, preferences, grades, drafts, applications, moderation, navigation and login",
  );
}
test()
  .catch((e) => {
    console.error(e, $("dialog")?.textContent.slice(0, 130));
    process.exitCode = 1;
  })
  .finally(() => w.close());






