/* Translate rendered labels while keeping data, IDs, filters and form values in their source language. */
const portalLanguage = (() => {
  const dict = /* ENGLISH */ {};
  const key="universe-canvas-1-language";
  let english=false;
  try { english=localStorage.getItem(key)==="en"; } catch {}
  const cyr=/[а-яіїєґ№]/i;
  const phrases=new RegExp("(?<![а-яА-ЯіІїЇєЄґҐ])(?:"+Object.keys(dict).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^$(){}|[\]\\]/g,"\\$&").replace(/ /g,"\\s+")).join("|")+")(?![а-яА-ЯіІїЇєЄґҐ])","gu");
  function translate(value) {
    if(!cyr.test(value))return value;
    return value.replace(/Розділ (\d+) з (\d+)/g,"Chapter $1 of $2").replace(/До рівня (\d+) ще ([\d\s]+) балів/g,"$2 points to level $1")
      .replace(/(\d{4}) р\./g,"$1").replace(phrases,match=>dict[match.replace(/\s+/g," ")]??match)
      .replace(/(\d) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\./g,"$1 $2")
      .replace(/\b1 (tasks|days|points|weeks|months|assignments)\b/g,(_,word)=>"1 "+word.slice(0,-1));
  }
  const history=new WeakMap();
  function apply(node,attr){
    const value=attr?node.getAttribute(attr):node.data;
    if(!value)return;
    if(!attr && node.parentElement?.closest("[translate=no],textarea,script,style,[contenteditable=true]"))return;
    const entries=history.get(node);
    const previous=entries?.[attr];
    if(previous && previous.output!==value)delete entries[attr];
    if(english && previous?.output===value)return;
    if(!english && !previous)return;
    const output=english?translate(value):previous.output===value?previous.source:value;
    if(!english)delete entries[attr];
    if(output!==value){
      if(english){
        if(!entries)history.set(node,{});
        history.get(node)[attr]={source:value,output};
      }
      if(attr)node.setAttribute(attr,output);
      else node.data=output;
    }
  }
  const attrs=["aria-label","aria-description","aria-valuetext","placeholder","title","alt","data-tip","data-tooltip"];
  function visit(node){
    if(node.nodeType===3){
      if(node.parentElement && !node.parentElement.matches("script,style,textarea,[contenteditable=true]"))apply(node,"");
      return;
    }
    if(node.nodeType===1){
      if(node.matches("script,style,textarea[readonly],code,[translate=no],[contenteditable=true]"))return;
      if(node.matches(".language-switch")){
        node.setAttribute("aria-label",english?"Language":"Мова");
        for(const btn of node.querySelectorAll("[data-locale]")){
          btn.setAttribute("aria-pressed",String(btn.dataset.locale===(english?"en":"uk")));
        }
        return;
      }
      if(node.tagName==="OPTION" && !node.hasAttribute("value"))node.value=node.textContent;
      for(const attr of attrs)if(node.hasAttribute(attr))apply(node,attr);
      if(node.shadowRoot)visit(node.shadowRoot);
      if(node.tagName==="TEXTAREA")return;
    }
    for(const child of node.childNodes)visit(child);
  }
  const observer=new MutationObserver(records=>{
    for(const event of records){
      if(event.type==="attributes"){
        if(!event.target.closest(".language-switch"))apply(event.target,event.attributeName);
      } else if(event.type==="characterData")visit(event.target);
      else for(const n of event.addedNodes)if(n.isConnected)visit(n);
    }
  });
  function observe(root){
    observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
  }
  function refresh(){
    document.documentElement.lang=english?"en":"uk";
    visit(document.documentElement);
  }
  const controls='<button type="button" data-locale="uk" lang="uk" title="Українська" aria-label="Українська">UA</button><button type="button" data-locale="en" lang="en" title="English" aria-label="English">EN</button>';
  document.addEventListener("click",event=>{
    const button=event.target.closest?.(".language-switch [data-locale]");
    if(!button)return;
    const next=button.dataset.locale==="en";
    if(next===english)return;
    english=next;
    try{localStorage.setItem(key,english?"en":"uk")}catch{}
    refresh();
  });
  observe(document);
  refresh();
  return {observe,controls,translate,search:v=>(english ? v+" "+translate(String(v)) : String(v)).toLowerCase()};
})();
