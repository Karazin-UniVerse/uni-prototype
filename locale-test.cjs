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
const file=process.argv[2]||"Jinx-Banner.html";
const source = fs.readFileSync(file, "utf8");
function boot() {
  return new JSDOM(source, {
    url: "file:///offline/"+file,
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
async function cycle(path="home"){
 const container=path==="login"?".access":"header";
 for(const lang of ["en","uk","en","uk","uk","en","uk","en"]){
   await click(container+" [data-locale="+lang+"]");
   assert.equal(d.documentElement.lang,lang);
   assert.equal($(container+" [data-locale][aria-pressed=true]").dataset.locale,lang);
   const uk=lang==="uk";
   if(path==="productivity"){
     const root=$("#productivity").shadowRoot;
     assert.equal(root.querySelector(".journey h3").textContent,uk?"Шлях до Бібліотеки":"Path to the Library");
     assert.equal(root.querySelector(".secret-book").title,uk?"Зазирнути в книгу":"Peek inside the book");
   }else if(path==="login")assert.ok($("main").textContent.includes(uk?"Вітаємо":"Welcome"));
   else {
     assert.equal($("h1").textContent,uk?"Привіт, Єгоре!":"Hi, Yehor!");
     assert.equal($("header nav button").textContent,uk?"Головна":"Home");
     assert.equal($(".mode-button").title,uk?"Теми оформлення":"Themes");
   }
 }
}
(async()=>{
 await wait(300);
 await cycle();
 await click('header [data-locale=en]');
 assert.equal(d.documentElement.lang,"en");
 w.close();dom=boot();w=dom.window;d=w.document;
 await wait(300);assert.equal(d.documentElement.lang,"en");
 assert.equal($("header [aria-pressed=true][data-locale]").dataset.locale,"en");
 for(let path of ["home","study","study/1","study/2","course/1","assignment/1","productivity","opportunities","opportunity/1","hub","account","login"]){
 w.location.hash=path;await wait(220);
 let root=$("#productivity")?.shadowRoot||$("main");
 if(path==="productivity"||path==="login")await cycle(path);
 let words=[...root.querySelectorAll("*:not(style):not(script)")].flatMap(n=>[...Array.from(n.childNodes).filter(x=>x.nodeType===3).map(x=>x.data),n.title,n.placeholder,n.getAttribute("aria-label"),n.getAttribute("alt")]).filter(s=>s&&typeof s==="string");
 const leftovers=words.filter(s=>/[а-яіїєґ]/i.test(s)&&s!=="Українська");
 assert.deepEqual(leftovers,[],path+" "+leftovers);
 if(path==="study"||path==="opportunities"){
   const search=$(".searchbox input");
   search.value=path==="study"?"algorithms":"Warsaw";
   search.dispatchEvent(new w.Event("input",{bubbles:true}));
   assert.ok($(".poster-card:not([hidden])"),path);
   search.value="";search.dispatchEvent(new w.Event("input",{bubbles:true}));
 }
 if(path==="assignment/1"){
   let input=$("main textarea");
   if(input){
     input.value="Моя нотатка";
     await click("header [data-locale=uk]");await click("header [data-locale=en]");
     assert.equal(input.value,"Моя нотатка");
   }
 }
 }
 await click(".access [data-locale=uk]");
 assert.equal(d.documentElement.lang,"uk");
 assert.ok($("main").textContent.includes("Вітаємо"));
 assert.equal(errors.length,0);console.log("PASS: 12 routes, search, English reload, Ukrainian sign-in");
 w.close()
})().catch(e=>{console.error(e);w.close();process.exitCode=1})
