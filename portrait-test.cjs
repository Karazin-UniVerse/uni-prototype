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
  await wait(420);
  await click(".tools .avatar");
  assert.ok($(".account-skills .space-tag"));
  assert.ok($(".account-hero .profile-orbit svg"));
  await click(".account-cv");
  assert.ok(w.location.hash.includes("hub/cv"));
  await click(".tools .avatar");
  await click(".account-skills .link");
  assert.ok(w.location.hash.includes("hub/edit"));
  await click(".tools .avatar");
  await click(".person-edit");
  assert.ok($(".person-preview img"));
  await click("[data-cover=gradient]");
  assert.ok($(".person-preview svg"));
  await click("[data-cover=login]");
  await change('input[aria-label="Масштаб"]', "134");
  await click(".person-save");
  assert.equal(stored().personCovers[0].zoom, 134);
  assert.ok($(".identity-banner .person-bg img"));
  await click(".bio .pad");
  assert.ok($(".person-talent .person-bg img"));
  await click(".talent-cover");
  const input = $(".person-file");
  async function upload(file) {
    Object.defineProperty(input, "files", {
      configurable: true,
      value: [file],
    });
    input.dispatchEvent(new w.Event("change", { bubbles: true }));
    await wait(160);
  }
  await upload(new w.File(["text"], "bad.txt", { type: "text/plain" }));
  assert.ok($(".person-editor [role=alert]"));
  let draw = false;
  w.createImageBitmap = async (file) => ({
    width: 1920,
    height: 768,
    close() {},
  });
  w.HTMLCanvasElement.prototype.getContext = () => ({
    fillRect() {},
    drawImage() {
      draw = true;
    },
  });
  const src =
    "data:image/jpeg;base64," +
    fs.readFileSync("photos/login.jpg").toString("base64");
  w.HTMLCanvasElement.prototype.toDataURL = () => src;
  await upload(
    new w.File([fs.readFileSync("photos/login.jpg")], "campus.jpg", {
      type: "image/jpeg",
    }),
  );
  assert.ok(draw);
  await click(".person-save");
  assert.equal(stored().personCovers[0].kind, "photo");
  w.close();
  dom = boot();
  w = dom.window;
  d = w.document;
  await wait(420);
  await click(".tools .avatar");
  assert.equal($(".identity-banner .person-bg img").src, src);
  await click(".person-edit");
  await click(".person-reset");
  assert.ok($(".identity-banner .profile-orbit"));
  await click("nav button:nth-child(4)");
  await click(".page .primary");
  assert.equal($(".opt-cover").open, false);
  for (const k of ["head", "org", "info"])
    await change("dialog [name=" + k + "]", "Auto");
  await click(".banner-save");
  assert.equal(stored().own[0].surface, "auto");
  assert.ok($(".ot-card .ribbon-art"));
  assert.equal(errors.length, 0);
  console.log(
    "PASS: shared cover, upload simulation, bad file, crop, reload, reset and automatic opportunities",
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => w.close());


