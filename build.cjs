const fs = require("node:fs");
const read = (f) => fs.readFileSync(f, "utf8");
const write = (f, s) => fs.writeFileSync(f, s);
fs.mkdirSync("vendor", { recursive: true });
if (fs.existsSync("node_modules/react")) {
  for (const name of ["react", "react-dom"]) {
    const dir = "node_modules/" + name + "/";
    fs.copyFileSync(
      dir + "umd/" + name + ".production.min.js",
      "vendor/" + name + ".js",
    );
    fs.copyFileSync(dir + "LICENSE", "vendor/" + name + "-LICENSE.txt");
  }
}
if (fs.existsSync("node_modules/esbuild") || process.argv.includes("--jsx")) {
  const esbuild = require("esbuild");
  const js = esbuild.transformSync(
    read("src/media.jsx") +
      "\n" +
      read("src/interactive.jsx") +
      "\n" +
      read("src/grades.jsx") +
      "\n" +
      read("src/planner.jsx") +
      "\n" +
      read("src/shared.js") +
      "\n" +
      read("src/hub.jsx") +
      "\n" +
      read("src/widgets.jsx"),
    {
      loader: "jsx",
      target: "es2020",
      jsx: "transform",
      legalComments: "none",
    },
  ).code;
  write("src/interactive.js", js);
}
const campusPhotos = Object.fromEntries(
  ["home", "login"].map((key) => [
    key,
    "data:image/jpeg;base64," +
      fs.readFileSync("photos/" + key + ".jpg").toString("base64"),
  ]),
);
const js =
  "const campusPhotos=" +
  JSON.stringify(campusPhotos) +
  ";\n" +
  ["vendor/react.js", "vendor/react-dom.js", "src/language.js", "src/app.js", "src/productivity.js", "src/interactive.js"]
    .map(path => path === "src/language.js" ? read(path).replace("/* ENGLISH */ {}",()=>JSON.stringify(JSON.parse(read("src/en.json")))) : path === "src/productivity.js" ? "const productivityCSS=" + JSON.stringify(read("src/productivity.css")) + ";\n" + read(path) : read(path))
    .join(";\n")
    .replace(/<\/script/gi, "<\\/script");
new Function(js);
function portraitLayers(){
  return ["alpha","fan","classic","enemy","fractured"].map(key=>{
    const png=fs.readFileSync("photos/"+(key==="alpha"?"cut":key)+".png").toString("base64");
    const scope="body[data-scheme=jinx][data-jinx-art="+key+"] ";
    return [scope+"main .hero.scenery:after",
      scope+".account-hero .identity-banner:not(.dressed):before",
      ".print-choice [data-print="+key+"] span",
      "body[data-jinx-art="+key+"] .preset-list [data-preset=jinx] .sample"
    ].join(",\n")+'{background-image:url("data:image/png;base64,'+png+'")!important;background-repeat:no-repeat}';
  }).join("\n");
}
write(
  "UniVerse-Canvas.html",
  read("src/template.html")
    .replace("/* STYLE */", () => (read("src/style.css")+"\n"+read("src/portrait.css")+"\n"+read("src/sections.css")).replace("/* Portrait layers */", portraitLayers).replace("CanvasNoir.ttf","data:font/ttf;base64,"+require("./src/noir.cjs")().toString("base64")).replace(
      /url\("((?:jinx-wall|vice-(?:west|east)|noir-(?:margin|paper)|karazin-facade)\.svg)"\)/g,
      (_, file) => 'url("data:image/svg+xml,' + encodeURIComponent(read("src/" + file)) + '")'
    ))
    .replace("/* CODE */", () => js),
);
console.log("UniVerse-Canvas.html", fs.statSync("UniVerse-Canvas.html").size);


write("Jinx-Folio-III.html",read("UniVerse-Canvas.html").replaceAll("universe-canvas-1","universe-jinx-folio3-1").replaceAll("universe-canvas-media","universe-jinx-folio3-media"));

write("Jinx-Banner.html",read("Jinx-Folio-III.html").replace("<html ",'<html data-edition="banner" ').replace("Jinx Folio III","Jinx Banner").replaceAll("universe-jinx-folio3-","universe-jinx-banner-"));

write("Jinx-Banner-Dark.html",read("Jinx-Banner.html").replace('<html data-edition','<html data-night-start data-edition').replace("Jinx Banner ·","Jinx Banner Dark ·").replaceAll("universe-jinx-banner-","universe-jinx-night-"));
