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
(async()=>{
 await wait(400);
 if(process.argv.includes("--en"))await click("header [data-locale=en]");
 const schemes=['gold','dusk','notion','black','vice','jinx','snow','cyber'];
 let count=0;
 async function inspect(selector,shadow=false){
   for(const [idx,name] of schemes.entries()){
     w.chooseTheme(idx);
     await wait(20);
     assert.equal(d.body.dataset.scheme,name);
     const root=shadow?$('#productivity').shadowRoot:d;
     if(shadow)assert.equal($('#productivity').dataset.theme,name);
     assert.ok(root.querySelector(selector),[name,w.location.hash,selector]);
     assert.ok(root.querySelector(selector).textContent.trim().length,[name,selector]);
     count++;
   }
 }
 for (const [route,selector] of Object.entries({home:'.hero.scenery',study:'.course-tools','study/1':'.view-switch','study/2':'.grades-hub','course/1':'.detail-screen','assignment/1':'.detail-screen','opportunity/1':'.detail-screen',opportunities:'.catalog-nav .active',hub:'.hub .h-nav',account:'.account-hero',productivity:'.view-tools .on',login:'.access-pane'})){
   w.location.hash=route; await wait(170);
   const prod=route==='productivity';
   await inspect(selector,prod);
   if(route==='opportunities'||route==='hub'||prod){
     const tabs=prod?'.view-tools .tab':route==='hub'?'.hub .h-nav button':'.catalog-nav .tabs button';
     const buttons=()=>[...(prod?$('#productivity').shadowRoot:d).querySelectorAll(tabs)];
     const length=buttons().length;
     assert.ok(length>=5);
     for(let n=1;n<length;n++){
       await click(buttons()[n]);
       await inspect(tabs,prod);
       assert.ok(buttons()[n].matches('.on,.active,[aria-current=page]'),[route,n]);
     }
   }
   console.log(route,count);
 }
 assert.equal(errors.length,0);
 console.log('PASS',count,'preset and section combinations');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close())
