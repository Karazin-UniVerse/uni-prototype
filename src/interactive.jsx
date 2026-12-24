const { useState, useEffect, useLayoutEffect, useRef } = React;
Object.assign(icons, {
  edit: "M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4",
  leave: "M10 3H4v18h6M9 12h13m-5-5 5 5-5 5",
  search: "M18 10A8 8 0 1 1 2 10a8 8 0 0 1 16 0M16 16l6 6",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  sliders:
    "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  focus:
    "M9 2H5Q2 2 2 5v4m13-7h4q3 0 3 3v4M2 15v4q0 3 3 3h4m13-7v4q0 3-3 3h-4M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  play: "M7 4v16l13-8z",
  pause: "M8 5v14M16 5v14",
  reset: "M3 10a9 9 0 1 1 2 8M3 4v6h6",
});
function Icon({ k, size = 19, fill = false }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[k]} />
    </svg>
  );
}
let pageRoots = [],
  boxRoot;
function mount(target, component) {
  let el = $(target);
  if (!el) return;
  let root = ReactDOM.createRoot(el);
  root.render(component);
  return root;
}
function releasePage() {
  pageRoots.forEach((r) => r?.unmount());
  pageRoots = [];
}
function releaseDialog() {
  if (boxRoot) {
    boxRoot.unmount();
    boxRoot = null;
  }
}
dialog.addEventListener("close", () => {
  if (!dialog.open) releaseDialog();
});
function box(t, component) {
  modal(t, '<div id="component"></div>');
  boxRoot = mount("#component", component);
}
const focusBox = () => box("Час для фокусу", <Focus />),
  customize = () => box("Вигляд і рух", <Preferences />),
  palette = () => box("Швидкий пошук", <Palette />);
function later(fn) {
  return () =>
    setTimeout(() => {
      closeBox();
      fn();
    }, 0);
}
const accents = [
  ["#6448e4", "#eeeaff", "#baaaff"],
  ["#007965", "#d8f7ef", "#72e1c7"],
  ["#b3356c", "#ffecf4", "#ff9dcc"],
  ["#245ace", "#e6efff", "#95bbff"],
];
function appearance() {
  delete document.body.dataset.wall;
  for (const k of [
    "ui-font",
    "title-font",
    "corner",
    "control-corner",
    "card-paint",
    "frost",
    "wall-paint",
    "cycle",
  ])
    document.body.style.removeProperty("--" + k);
  document.body.classList.toggle("dark", data.dark);
  document.body.classList.toggle("notion", data.themeId === 2);
  for (const k of [
    "bg",
    "paper",
    "ink",
    "sub",
    "line",
    "on-brand",
    "on-accent",
  ])
    document.body.style.removeProperty("--" + k);

  document.body.dataset.scheme = themeList[data.themeId].key;
  document.body.dataset.jinxArt=data.jinxArt||"alpha";
  paintArtwork(data.artStrength?.[document.body.dataset.scheme] ?? 100);

  let [color, soft, light] = accents[data.accent],
    s = document.body.style;
  const preset = {
    black: ["#414146", "#26262a", "#efefef"],
    snow: ["#25262b", "#eceef2", "#fafafa"],
    notion: ["#316ca6", "#313131", "#abcaff"],
    gold: ["#825600", "#fff3d2", "#ffcf5b"],
    vice: ["#b72378", "#522044", "#ff91cb"],
    jinx: data.dark ? ["#355887","#25364c","#85dafa"] : ["#19334c", "#e9e4dd", "#90b5cd"],
    cyber: ["#796100", "#393515", "#ffe630"],
  }[themeList[data.themeId].key];
  if (preset && (data.accent === 0 || themeList[data.themeId].key === "gold")) [color, soft, light] = preset;
  document.body.toggleAttribute("data-neon", themeList[data.themeId].key === "cyber" && data.accent === 0);
  s.setProperty("--brand", color);
  s.setProperty("--a", data.dark ? light : color);
  s.setProperty(
    "--soft",
    data.dark && !(data.accent === 0 && ["black","notion"].includes(document.body.dataset.scheme)) ? "color-mix(in srgb," + color + " 22%,var(--paper))" : soft,
  );
  const current = themeList[data.themeId];
  if (current.key === "custom") paintCustom(current);
  else {
    s.setProperty("--ui-font", prismFont(current.font));
    s.setProperty("--title-font", prismFont(current.heading));
  }
  document.body.classList.toggle("still", !data.motion);
  document.body.classList.toggle("compact", data.compact);
  if (document.body.dataset.scheme !== "custom") window.dispatchEvent(new Event("universe-appearance"));
}
function mountPage() {
  appearance();
  if ($("#productivity")) mountProductivity($("#productivity"));
  pageRoots = [
    mount("#uni-hub", <ProjectSpaces />),
    mount("#widgets", <Dashboard />),

    mount("#planner", <Planner />),
    mount("#grade-lab", <GradeLab />),
    mount("#detail-view", <DetailView />),
    mount("#account", <Account />),
    mount("#sign-in", <Entrance />),
    mount("#sky-control", <Sky />),
  ];
  document.querySelectorAll(".tabs").forEach((t) => {
    const x = t.querySelector(".active");
    if (x)
      x.scrollIntoView?.({
        block: "nearest",
        inline: "nearest",
        behavior: "instant",
      });
  });
  if (page === 1 && study === 0) findCards(courseFilter, true);
  if (page === 3 && opp === 0) findCards(offerFilter, false);
  requestAnimationFrame(window.railSync);
  updateDock();
}
function Range({
  label,
  min,
  max,
  value,
  onChange,
  step = 1,
  disabled = false,
}) {
  return (
    <input
      type="range"
      aria-label={label}
      className="slider"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      style={{ "--p": (100 * (value - min)) / (max - min) + "%" }}
      onChange={(e) => onChange(+e.target.value)}
    />
  );
}
function InkSticker({design}) {
  return <svg className="ink-sticker" viewBox="0 0 160 132" aria-hidden="true"
    fill="none" strokeLinecap="round" strokeLinejoin="round">
    <g stroke="#061627" strokeWidth="9">
      <path d="M17 46 38 19 75 22 118 10 141 52 128 98 83 115 36 105Z" fill="#061d33"/>
      <path d="M26 85 10 93m15-6L6 109m122-85 12-12m-5 19 19-5"/>
    </g>
    <path stroke="#f6ebd7" strokeWidth="3" d="M26 85 10 93m15-6L6 109m122-85 12-12m-5 19 19-5"/>
    <g key={design} className="ink-drawing" stroke="#f6ebd7" strokeWidth="5">
      {design===0 ? <>
        <path d="m37 39 24 26m1-29L36 67m54-25 24 18m0-24L89 65M33 78Q82 124 126 67"/>
        <path stroke="#dc517c" d="M52 84l-5 15m23-7-2 15m20-18 4 15m13-24 7 11M52 16l9-10 8 10 10-11 8 11"/>
      </> : design===1 ? <>
        <path d="M77 99 37 62Q21 34 48 31q14-3 30 17 18-33 39-15 19 16-4 36Z"/>
        <path stroke="#dc517c" d="m81 40-14 23 22-6-11 33M18 74l26-16m65 22 28-17"/>
      </> : <>
        <path d="M39 54 32 18l33 20q16-6 32-2l24-22-4 41q23 38-38 48-54-6-40-49Z"/>
        <path stroke="#dc517c" d="m49 57 17 12m0-14L51 69m42-5q9-15 18-2M69 81l9 6 10-8M21 68l22 6m-24 9 22-3m78-8 21-7m-19 15 20 4"/>
      </>}
    </g>
    <path fill="#dc517c" d="M134 83l5 11 13 2-11 7 2 14-10-9-12 5 6-12-8-10 13 3Z"/>
    <g fill="#f6ebd7"><circle cx="13" cy="47" r="4"/><circle cx="21" cy="34" r="2"/><circle cx="106" cy="119" r="3"/></g>
  </svg>
}
function ThemeSignal() {
  const [key, scheme] = useState(document.body.dataset.scheme);
  const [ink, changeInk] = useState(data.inkSticker ?? 0);
  const [metric, changeMetric] = useState(data.hudMetric ?? 0);
  useEffect(() => {
    const sync = () => scheme(document.body.dataset.scheme);
    sync();
    window.addEventListener("universe-appearance", sync);
    return () => window.removeEventListener("universe-appearance", sync);
  }, []);
  if (key === "jinx") return <button type="button" className="sticker-switch"
    title="Змінити графіті" aria-label="Змінити графіті"
    onClick={() => {data.inkSticker=(ink+1)%3; changeInk(data.inkSticker); save();}}>
    <InkSticker design={ink}/><span>↻</span>
  </button>;
  const submitted=taskIds.filter(done).length;
  if (key === "gold") return <button className="gold-progress" onClick={later(()=>go(1,1))}
      title="Відкрити планер">
    <svg width="33" height="33" viewBox="0 0 40 40" aria-hidden="true" fill="none" strokeWidth="3">
      <circle cx="20" cy="20" r="17" stroke="#ffffff38"/>
      <circle cx="20" cy="20" r="17" stroke="#ffcf5b" pathLength="100" strokeDasharray={100*submitted/taskIds.length+" 100"} transform="rotate(-90 20 20)" strokeLinecap="round"/>
      <path stroke="#ffcf5b" d="M13 20l5 5 9-10" strokeLinecap="round"/>
    </svg>
    <span>Здано робіт<b>{submitted} з {taskIds.length}</b></span>
    <Icon k="arrow" size={15}/>
  </button>;
  if (key !== "cyber") return null;
  const stats = [
    ["Здано",submitted,taskIds.length],
    ["У роботі",taskIds.filter(t=>planStatus(t)===1).length,taskIds.length],
    ["Середній бал",Math.round(grades.reduce((a,b)=>a+b,0)/grades.length*10)/10,20]
  ];
  const [label,value,total]=stats[metric];
  return <button className="cyber-hud" title="Змінити показник" aria-label={label+" "+value+" з "+total+". Змінити показник"}
    onClick={()=>{data.hudMetric=(metric+1)%stats.length;changeMetric(data.hudMetric);save()}}>
    <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true" fill="none">
      <circle cx="32" cy="32" r="29" stroke="#61e2f5" strokeWidth="3" strokeDasharray="1 5"/>
      <circle className="hud-sweep" cx="32" cy="32" r="23" stroke="#ffe630" strokeWidth="2" strokeDasharray="32 14 5 21"/>
      <path stroke="#64e9f4" d="M22 32h20m-10-10v20"/><circle cx="32" cy="32" r="5" stroke="#ffe630"/>
    </svg>
    <span key={metric} aria-live="polite">{label}<b>{value} / {total}</b>
      <span className="hud-level">{Array.from({length:12},(_,n)=><i key={n} className={n<Math.round(12*value/total)?"lit":""}/>)}</span>
    </span><Icon k="right" size={15}/>
  </button>
}
function Sky() {
  function localHour() {
    let t = new Date();
    return t.getHours() + t.getMinutes() / 60;
  }
  const [hour, set] = useState(localHour);
  useEffect(() => {
    let id = setInterval(() => set(localHour()), 30000);
    return () => clearInterval(id);
  }, []);
  useLayoutEffect(() => {
    const hero = $(".scenery"),
      night = Math.max(
        0,
        Math.min(1, Math.max((hour - 17) / 4, (8 - hour) / 3)),
      ),
      warm = Math.max(
        0,
        1 - Math.min(Math.abs(hour - 18), Math.abs(hour - 7)) / 3,
      );
    hero.style.setProperty("--dusk", (night * 0.38).toFixed(3));
    hero.style.setProperty("--amber", (warm * 0.16).toFixed(3));
  }, [hour]);
  return <ThemeSignal />;
}
function Week() {
  let d = day - Math.floor(day / 7) * 7,
    first = day - d;
  function move(n) {
    day += n;
    setTimeout(render, 0);
  }
  return (
    <div className="bar weekday">
      <div className="row">
        <button aria-label="Попередній тиждень" onClick={() => move(-7)}>
          <Icon k="left" size={16} />
        </button>
        <small>
          {fmt(first)} — {fmt(first + 6)}
        </small>
        <button aria-label="Наступний тиждень" onClick={() => move(7)}>
          <Icon k="right" size={16} />
        </button>
      </div>
      <button className="link" onClick={() => move(-day)}>
        Сьогодні
      </button>
    </div>
  );
}
function Graph({ off = [] }) {
  const [idx, set] = useState(
    off.includes(1) ? ids.find((i) => !off.includes(i)) : 1,
  );
  return (
    <div className="gradesChart">
      <div className="bars">
        {grades.map(
          (g, i) =>
            !off.includes(i) && (
              <button
                key={i}
                aria-label={courses[i] + " " + g + " з 20"}
                aria-pressed={idx === i}
                onFocus={() => set(i)}
                onPointerEnter={() => set(i)}
                onClick={() => set(i)}
                style={{
                  "--h": (g / 20) * 82 + "%",
                  "--delay": i * 45 + "ms",
                  "--tint": colors[i].split(" ")[0],
                }}
              >
                <b>{g}</b>
                <span>{["АСД", "БД", "ІМ", "АК", "ПО", "ФВ"][i]}</span>
              </button>
            ),
        )}
      </div>
      <button className="line" onClick={() => gradeInfo(idx)}>
        <Icon k={symbols[idx]} />
        <span className="grow">
          {courses[idx]}
          <small>{topics[idx]}</small>
        </span>
        <span className="score">{grades[idx]}/20</span>
        <Icon k="right" />
      </button>
    </div>
  );
}
function listenFavorites(refresh) {
  window.addEventListener("favorites-change", refresh);
  return () => window.removeEventListener("favorites-change", refresh);
}
function useFavorites() {
  return React.useSyncExternalStore(listenFavorites, () => data.fav);
}
function Tickets() {
  const [i, set] = useState(0),
    saved = useFavorites(),
    touch = useRef(0);
  function shift(n) {
    set((old) => (old + n + offers.length) % offers.length);
  }
  function bookmark() {
    let arr = saved.includes(i) ? saved.filter((x) => x !== i) : [...saved, i];
    data.fav = arr;
    save();
    window.dispatchEvent(new Event("favorites-change"));
    toast(arr.includes(i) ? "Збережено в обраному" : "Вилучено з обраного");
  }
  return (
    <div className="tickets">
      <div
        key={i}
        className="ticket"
        style={{ background: colors[i].split(" ")[0] }}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          let dx = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(dx) > 42) shift(dx > 0 ? -1 : 1);
        }}
      >
        <div className="bar">
          <span>{offers[i].type}</span>
          <button
            className="round"
            onClick={bookmark}
            aria-label="Зберегти можливість"
            aria-pressed={saved.includes(i)}
          >
            <Icon k="save" fill={saved.includes(i)} />
          </button>
        </div>
        <button className="ticket-title" onClick={later(() => offer(i))}>
          {offers[i].t} <Icon k="arrow" />
        </button>
        <p>{offers[i].org}</p>
        <RibbonArt i={i} />
      </div>
      <div className="bar pager">
        <button
          className="round"
          aria-label="Попередня можливість"
          onClick={() => shift(-1)}
        >
          <Icon k="left" />
        </button>
        <div className="row">
          {offers.map((o, j) => (
            <button
              aria-label={o.t}
              className={j === i ? "chosen" : ""}
              key={j}
              onClick={() => set(j)}
            />
          ))}
        </div>
        <button
          className="round"
          aria-label="Наступна можливість"
          onClick={() => shift(1)}
        >
          <Icon k="right" />
        </button>
      </div>
    </div>
  );
}
let clockState = {
  duration: data.minutes * 60,
  remaining: data.minutes * 60,
  end: 0,
  active: false,
  task: -1,
};
function clockText(n) {
  return [Math.floor(n / 60), n % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}
function tick() {
  let c = clockState;
  if (c.end) {
    c.remaining = Math.max(0, Math.ceil((c.end - Date.now()) / 1000));
    if (!c.remaining) {
      c.end = 0;
      c.active = false;
      data.sessions = (data.sessions || 0) + 1;
      save();
      burst();
      toast("Фокус завершено. Час на перерву!");
    }
  }
  updateDock();
}
function updateDock() {
  let c = clockState,
    el = $("#dock"),
    text = clockText(c.remaining);
  el.hidden = !c.active || login || dialog.open;
  if (!el.firstChild)
    el.innerHTML = btn(
      "focusBox()",
      I("focus") + "<span></span>",
      "primary",
      "Відкрити таймер",
    );
  el.querySelector("span").textContent = text + (c.end ? "" : " · Пауза");
}
setInterval(tick, 500);
dialog.addEventListener("close", updateDock);
function Focus() {
  let c = clockState;
  const [, refresh] = useState(0),
    sync = () => refresh((n) => n + 1);
  useEffect(() => {
    let id = setInterval(sync, 500);
    return () => clearInterval(id);
  }, []);
  function resize(m) {
    data.minutes = m;
    save();
    c.duration = c.remaining = m * 60;
    sync();
  }
  function toggle() {
    tick();
    if (c.end) c.end = 0;
    else {
      if (!c.remaining) c.remaining = c.duration;
      c.end = Date.now() + c.remaining * 1000;
    }
    c.active = true;
    sync();
    updateDock();
  }
  function reset() {
    c.end = 0;
    c.active = false;
    c.remaining = c.duration;
    sync();
    updateDock();
  }
  return (
    <div className="stack focus">
      <select
        aria-label="Завдання для фокусу"
        value={c.task}
        onChange={(e) => {
          c.task = +e.target.value;
          sync();
        }}
      >
        <option value="-1">Самостійна робота</option>
        {tasks.map((t, i) => (
          <option key={i} value={i}>
            {t}
          </option>
        ))}
      </select>
      <div className={"dial " + (c.end ? "running" : "")}>
        <svg viewBox="0 0 220 220">
          <circle
            cx="110"
            cy="110"
            r="99"
            fill="none"
            stroke="var(--line)"
            strokeWidth="9"
          />
          <circle
            cx="110"
            cy="110"
            r="99"
            fill="none"
            stroke="var(--a)"
            strokeWidth="9"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={100 - (100 * c.remaining) / c.duration}
            transform="rotate(-90 110 110)"
          />
          {Array.from({ length: 60 }, (_, i) => (
            <path
              key={i}
              d={i % 5 ? "M110 21v3" : "M110 21v8"}
              stroke="var(--sub)"
              transform={"rotate(" + i * 6 + " 110 110)"}
            />
          ))}
        </svg>
        <div>
          <strong>{clockText(c.remaining)}</strong>
          <small>
            {c.end
              ? "У фокусі"
              : c.active
                ? "Пауза"
                : c.remaining
                  ? "Готові почати?"
                  : "Завершено"}
          </small>
        </div>
      </div>
      <div className="bar">
        <b>Тривалість</b>
        <span>{data.minutes} хв</span>
      </div>
      <Range
        min={5}
        max={90}
        step={5}
        disabled={c.active}
        label="Тривалість фокусу"
        value={data.minutes}
        onChange={resize}
      />
      <div className="row">
        {[5, 15, 25, 45, 60].map((m) => (
          <button
            key={m}
            disabled={c.active}
            className={m === data.minutes ? "primary grow" : "pad grow"}
            onClick={() => resize(m)}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="row">
        <button className="primary grow" onClick={toggle}>
          <Icon k={c.end ? "pause" : "play"} />
          {c.end ? "Пауза" : c.active ? "Продовжити" : "Почати"}
        </button>
        <button className="pad" aria-label="Скинути таймер" onClick={reset}>
          <Icon k="reset" />
        </button>
      </div>
      <small>
        {c.active
          ? "Можна закрити це вікно. Таймер працює, доки відкрита сторінка."
          : "Завершено сесій на пристрої · " + (data.sessions || 0)}
      </small>
    </div>
  );
}
function Preferences() {
  const [, set] = useState(0);
  function change(k, v) {
    data[k] = v;
    save();
    set((x) => x + 1);
    appearance();
    if (k === "dark") setTimeout(render, 0);
  }
  return (
    <div className="stack">
      <h3>Тема</h3>
      <ThemePicker onTheme={() => set((x) => x + 1)} />
      {data.themeId >= builtInCount || themeList[data.themeId].key === "gold" ? (
        <small>Акценти цієї теми можна змінити в конструкторі.</small>
      ) : (
        <>
          <h3>Акцент</h3>
          <div className="row">
            {accents.map(([color], i) => (
              <button
                className="swatch"
                key={i}
                aria-pressed={data.accent === i}
                style={{ background: i === 0 && themeArt[themeList[data.themeId].key] ? themeList[data.themeId].accent : color }}
                aria-label={["Акцент теми", "М’ятний", "Рожевий", "Синій"][i]}
                onClick={() => change("accent", i)}
              >
                {data.accent === i ? "✓" : ""}
              </button>
            ))}
          </div>
        </>
      )}
      {[
        ["motion", "Анімації"],
        ["compact", "Компактні списки"],
      ].map(([k, label]) => (
        <button
          key={k}
          className="bar switch"
          role="switch"
          aria-checked={data[k]}
          onClick={() => change(k, !data[k])}
        >
          {label}
          <span />
        </button>
      ))}
      <button className="primary" onClick={closeBox}>
        Готово
      </button>
    </div>
  );
}
function Palette() {
  const [q, set] = useState(""),
    [index, pick] = useState(0);
  let rows = [
    [
      "Нова задача",
      "Продуктивність",
      () => openProductivity("new"),
      "cal",
    ],
    ["Планер завдань", "Список, канбан і календар", () => go(1, 1), "kanban"],
    ["Мій профіль", "Обліковий запис", profile, "cap"],
    ["Оцінки", "Динаміка успішності", () => courseGrades(-1), "trend"],
    ...nav.map((x, i) => [
      x,
      "Розділ",
      () => go(i),
      navIcons[i],
    ]),
    ["Project Spaces", "Розділ", () => go(5), "spaces"],
    ["Фокус-таймер", "Інструменти", focusBox, "focus"],
    ["Вигляд і рух", "Налаштування", customize, "sliders"],
    ["Обране", "Можливості", () => go(3, 1), "save"],
    ...(data.linked
      ? ids.flatMap((i) => [
          [courses[i], "Курс", () => course(i), symbols[i]],
          ...courseTasks[i].map(t => [tasks[t], "Завдання · " + courses[i], () => assignment(t), "file"]),
        ])
      : []),
    ...publicOffers.map((o, i) => [o.t, o.org, () => offer(i), "compass"]),
  ].filter(([t, s]) =>
    portalLanguage.search(t + " " + s).includes(q.toLowerCase().trim()),
  );
  function key(e) {
    if (!rows.length) return;
    if (e.key === "Enter") {
      e.preventDefault();
      later(rows[index][2])();
    } else if (["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      pick(
        (index + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length,
      );
    }
  }
  useEffect(() => {
    $(".results .picked")?.scrollIntoView?.({ block: "nearest" });
  }, [index, q]);
  return (
    <div className="stack">
      <input
        autoFocus
        type="search"
        aria-label="Пошук"
        placeholder="Курс, завдання чи дія…"
        value={q}
        onChange={(e) => {
          set(e.target.value);
          pick(0);
        }}
        onKeyDown={key}
      />
      <div className="results">
        {rows.length
          ? rows.map(([t, s, f, k], i) => (
              <button
                className={"line " + (i === index ? "picked" : "")}
                key={t}
                onClick={later(f)}
              >
                <Icon k={k} />
                <span className="grow">
                  {t}
                  <small>{s}</small>
                </span>
                <Icon k="right" />
              </button>
            ))
          : "Нічого не знайдено"}
      </div>
      <small>↑ ↓ Вибрати · Enter Відкрити · Esc Закрити</small>
    </div>
  );
}
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !login) {
    e.preventDefault();
    if (!dialog.open) palette();
  }
});
function burst() {
  if (
    !data.motion ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const palette = {
    gold: ["#ffcf5b","#fff0c6","#e5a933"],
    jinx: ["#183952","#a42a53","#6b879e"],
    cyber: ["#ffe630","#44eef4","#ff5672"]
  }[document.body.dataset.scheme];
  let p = document.createElement("div");
  p.className = "party";
  (dialog.open ? dialog : document.body).append(p);
  for (let i = 0; i < 34; i++) {
    let dot = document.createElement("i");
    dot.style.background = palette ? palette[i % palette.length] : colors[i % 6].split(" ")[1];
    dot.style.setProperty("--dx", (Math.random() - 0.5) * 420 + "px");
    dot.style.animationDelay = Math.random() * 0.18 + "s";
    p.append(dot);
  }
  setTimeout(() => p.remove(), 1500);
}
// Bind the thumb to actual document scrolling, including wheel, touch and keyboard.
function installRail() {
  const rail = $("#rail"),
    thumb = rail.firstElementChild,
    root = document.documentElement;
  let limit = 0,
    travel = 0,
    offset = 0,
    drag = false,
    lastY = 0;
  function sync() {
    limit = Math.max(0, root.scrollHeight - innerHeight);
    rail.hidden = limit < 1 || dialog.open;
    if (rail.hidden) return;
    let len = rail.clientHeight,
      h = Math.min(len, Math.max(48, (len * innerHeight) / root.scrollHeight));
    travel = len - h;
    thumb.style.height = h + "px";
    let p = Math.min(1, Math.max(0, scrollY / limit));
    thumb.style.transform = "translateY(" + travel * p + "px)";
    rail.setAttribute("aria-valuenow", Math.round(p * 100));
    rail.dataset.value = Math.round(p * 100) + "%";
  }
  function slide(y) {
    if (travel > 0)
      window.scrollTo(
        0,
        Math.min(
          1,
          Math.max(0, (y - rail.getBoundingClientRect().top - offset) / travel),
        ) * limit,
      );
  }
  rail.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    rail.focus({ preventScroll: true });
    drag = true;
    rail.classList.add("dragging");
    rail.setPointerCapture(e.pointerId);
    offset = thumb.contains(e.target)
      ? e.clientY - thumb.getBoundingClientRect().top
      : thumb.offsetHeight / 2;
    slide(e.clientY);
  };
  rail.onpointermove = (e) => {
    if (drag) slide(e.clientY);
  };
  rail.onlostpointercapture =
    rail.onpointercancel =
    rail.onpointerup =
      () => {
        drag = false;
        rail.classList.remove("dragging");
      };
  rail.onkeydown = (e) => {
    let k = {
      ArrowUp: -55,
      ArrowDown: 55,
      PageDown: innerHeight * 0.8,
      PageUp: -innerHeight * 0.8,
      Home: -limit,
      End: limit,
    }[e.key];
    if (k !== undefined) {
      e.preventDefault();
      window.scrollTo(0, scrollY + k);
    }
  };
  window.addEventListener("resize", sync);
  window.addEventListener("scroll", sync, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(sync).observe(document.body);
  new MutationObserver(sync).observe(dialog, {
    attributes: true,
    attributeFilter: ["open"],
  });
  window.railSync = sync;
  root.classList.add("custom-rail");
  sync();
}
installRail();
document.addEventListener("pointermove", (e) => {
  if (!data.motion || e.pointerType === "touch") return;
  let card = e.target.closest(".poster-card");
  if (!card) return;
  let bounds = card.getBoundingClientRect();
  card.style.setProperty(
    "--mx",
    ((e.clientX - bounds.left) / bounds.width - 0.5) * 20 + "px",
  );
  card.style.setProperty(
    "--my",
    ((e.clientY - bounds.top) / bounds.height - 0.5) * 14 + "px",
  );
});
// Decorative feedback never intercepts a drag or a pointer target.
function effectsEnabled() {
  return data.motion && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
document.addEventListener("click", e => {
  const key = document.body.dataset.scheme;
  if (!["jinx","cyber"].includes(key) || !effectsEnabled() || !e.detail ||
      !e.target.closest("button:not(:disabled)") || e.target.closest("dialog")) return;
  const fx = document.createElement("div");
  fx.className = "tap-art " + key;
  fx.setAttribute("aria-hidden","true");
  fx.style.left = e.clientX+"px";
  fx.style.top = e.clientY+"px";
  const count = key === "cyber" ? 4 : 9;
  for (let n=0;n<count;n++) {
    const bit=document.createElement("i");
    bit.style.setProperty("--turn", (n*360/count+(key==="cyber"?45:0))+"deg");
    bit.style.setProperty("--reach", (24+(n%3)*8)+"px");
    fx.append(bit);
  }
  document.body.append(fx);
  setTimeout(()=>fx.remove(),600);
}, true);
document.addEventListener("pointermove", e=>{
  if(e.pointerType==="touch" || !["cyber","jinx"].includes(document.body.dataset.scheme)) return;
  const card=e.target.closest(".dash-card,.hero.scenery,.work-item,.poster-card");
  if(!card || !effectsEnabled()) return;
  const rect=card.getBoundingClientRect();
  card.style.setProperty("--glow-x", (e.clientX-rect.left)+"px");
  card.style.setProperty("--glow-y", (e.clientY-rect.top)+"px");
});
// Account and welcome screens
function Avatar({ face = data.avatarId, tint = data.paletteId, size = 86 }) {
  return (
    <span
      className="portrait"
      style={{
        ...avatarCSS(tint),
        width: size,
        height: size,
        fontSize: size * 0.34,
      }}
    >
      {face ? <Icon k={avatarFaces[face]} size={size * 0.53} /> : "ЄБ"}
    </span>
  );
}
function EditPortrait() {
  const [face, setFace] = useState(data.avatarId),
    [color, setColor] = useState(data.paletteId);
  function commit() {
    data.avatarId = face;
    data.paletteId = color;
    save();
    setTimeout(() => {
      closeBox();
      render();
      toast("Аватар оновлено");
    }, 0);
  }
  return (
    <div className="stack editor">
      <div className="avatar-preview" key={face + "-" + color}>
        <Avatar face={face} tint={color} size={104} />
      </div>
      <b>Символ</b>
      <div className="faces">
        {avatarFaces.map((k, i) => (
          <button
            key={i}
            aria-label={avatarName[i]}
            aria-pressed={face === i}
            onClick={() => setFace(i)}
          >
            {k ? <Icon k={k} size={23} /> : "ЄБ"}
          </button>
        ))}
      </div>
      <b>Колір</b>
      <div className="picker">
        {colors.map((_, i) => (
          <button
            key={i}
            className="tone"
            style={avatarCSS(i)}
            aria-label={
              [
                "Бузковий",
                "М’ятний",
                "Абрикосовий",
                "Блакитний",
                "Рожевий",
                "Жовтий",
              ][i]
            }
            aria-pressed={i === color}
            onClick={() => setColor(i)}
          >
            {i === color ? "✓" : ""}
          </button>
        ))}
      </div>
      <button className="primary" onClick={commit}>
        Зберегти аватар
      </button>
    </div>
  );
}
const editPhoto = () => box("Мій аватар", <EditPortrait />);
function Starglow() {
  return (
    <div className="starglow" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37 + 9) % 99) + "%",
            top: ((i * i * 17 + 2 * i + 7) % 97) + "%",
            animationDelay: -(i * 0.71) + "s",
            fontSize: (i % 5 === 0 ? 22 : 10) + "px",
          }}
        >
          {i % 5 === 0 ? "✦" : "•"}
        </i>
      ))}
    </div>
  );
}
function Entrance() {
  const [busy, setBusy] = useState(false),
    [note, showNote] = useState(false),
    [slide, choose] = useState(0);
  const slides = [
    ["Навчання", "Курси, матеріали й оцінки в одному місці.", "book"],
    ["Продуктивність", "Задачі, календар, звички та прогрес за тиждень.", "cal"],
    ["Можливості", "Обміни, стажування й волонтерство.", "compass"],
  ];
  useEffect(() => {
    if (!busy) return;
    const id = setTimeout(
      () => {
        login = false;
        navigate(0, 0, true);
      },
      data.motion &&
        !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
        ? 540
        : 0,
    );
    return () => clearTimeout(id);
  }, [busy]);
  return (
    <div className="entrance">
      <section className="welcome-art" aria-label="Знайомство з порталом">
        <img
          className="campus-shot"
          src={campusPhotos.login}
          width="960"
          height="800"
          alt="Головний корпус Каразінського університету"
        />
        <div
          className="welcome-wordmark"
          dangerouslySetInnerHTML={{ __html: logo }}
        />
        <div className="intro-tabs">
          {slides.map(([t, s, k], i) => (
            <button
              aria-label={t}
              title={t}
              key={i}
              aria-pressed={i === slide}
              onClick={() => choose(i)}
            >
              <Icon k={k} size={22} />
            </button>
          ))}
        </div>
        <div className="intro-copy" key={slide}>
          <h2>{slides[slide][0]}</h2>
          <p>{slides[slide][1]}</p>
        </div>
      </section>
      <section className="access">
        <div className="language-switch" role="group" dangerouslySetInnerHTML={{__html:portalLanguage.controls}} />
        <button
          className="round access-mode"
          aria-label="Змінити тему"
          disabled={busy}
          onClick={later(theme)}
        >
          <Icon k={data.dark ? "sun" : "moon"} />
        </button>
        <div className="access-pane">
          <div className="seal">
            <Icon k="cap" size={33} />
          </div>
          <h1>Вітаємо в UniVerse</h1>
          <p>
            Студентський портал Харківського національного університету імені В.
            Н. Каразіна
          </p>
          <button
            className="primary sign-button"
            disabled={busy}
            onClick={() => setBusy(true)}
          >
            {busy ? (
              <>
                <i className="spinner" />
                Відкриваємо портал…
              </>
            ) : (
              <>
                <svg
                  viewBox="0 0 24 24"
                  width="23"
                  height="23"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="12" fill="white" />
                  <path
                    d="M17 7a7 7 0 1 0 1.7 5H12"
                    stroke="#4285f4"
                    strokeWidth="3"
                    fill="none"
                  />
                  <path
                    d="M5 12A7 7 0 0 1 17 7"
                    stroke="#ea4335"
                    strokeWidth="3"
                    fill="none"
                  />
                  <path
                    d="M5 12a7 7 0 0 0 11 5.7"
                    fill="none"
                    stroke="#34a853"
                    strokeWidth="3"
                  />
                  <path
                    d="M6 8.5a7 7 0 0 0 0 7"
                    stroke="#fbbc05"
                    strokeWidth="3"
                    fill="none"
                  />
                </svg>
                Увійти через Google
                <Icon k="arrow" size={17} />
              </>
            )}
          </button>
          <small>Демовхід · без пароля та підключення до мережі</small>
          <button
            className="learn-demo"
            aria-expanded={note}
            onClick={() => showNote(!note)}
          >
            Як працює демо?
            <Icon k="right" size={15} />
          </button>
          {note && (
            <div className="notice">
              Відкриється профіль вигаданого студента. Зміни зберігаються лише в
              цьому браузері. Кнопка входу не підключається до Google.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
function PersonBackdrop({ cover }) {
  const pos = cover.x + "% " + cover.y + "%";
  const photo =
    cover.kind === "gradient"
      ? null
      : cover.kind === "photo"
        ? cover.image
        : campusPhotos[cover.kind];
  return (
    <div
      className="person-bg"
      aria-hidden="true"
      style={{
        background: "linear-gradient(122deg," + cover.a + "," + cover.b + ")",
        "--veil": cover.shade / 100,
      }}
    >
      {cover.kind === "media" ? (
        <ProfileClip
          cover={cover}
          style={{
            objectPosition: pos,
            transformOrigin: pos,
            transform: "scale(" + cover.zoom / 100 + ")",
          }}
        />
      ) : photo ? (
        <img
          src={photo}
          alt=""
          draggable={false}
          style={{
            objectPosition: pos,
            transformOrigin: pos,
            transform: "scale(" + cover.zoom / 100 + ")",
          }}
        />
      ) : (
        <span
          className="ribbon-layer"
          dangerouslySetInnerHTML={{
            __html: ribbonArt({ pattern: cover.pattern, artSeed: 57 }),
          }}
        />
      )}
    </div>
  );
}
function changePersonCover(id) {
  box("Банер профілю", <PersonEditor id={id} />);
}
function PersonEditor({ id }) {
  const current = data.personCovers?.[id];
  const [v, set] = useState(
    current || {
      kind: "home",
      x: 50,
      y: 50,
      zoom: 100,
      shade: 23,
      a: "#39206c",
      b: "#457fdc",
      pattern: 0,
    },
  );
  const [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [over, hover] = useState(false);
  const drag = useRef(null),
    seq = useRef(0);
  const patch = (delta) => set((prev) => ({ ...prev, ...delta }));
  function select(kind) {
    seq.current++;
    wait(false);
    warn("");
    patch({ kind, x: 50, y: 50, zoom: 100 });
  }
  async function loadPhoto(file) {
    if (!file) return;
    const token = ++seq.current;
    wait(true);
    warn("");
    try {
      const media = await inspectClip(file);
      if (token !== seq.current) return;
      if (media) {
        patch({
          kind: "media",
          draftBlob: media.blob,
          mediaType: media.type,
          mediaKey: null,
          rate: 1,
          paused: false,
          x: 50,
          y: 50,
          zoom: 100,
        });
        return;
      }
      const image = await localBannerPhoto(file);
      if (token === seq.current)
        patch({ image, kind: "photo", x: 50, y: 50, zoom: 100 });
    } catch (err) {
      if (token === seq.current)
        warn(
          err.message?.includes(" ") && !/[a-z]{6,}/i.test(err.message)
            ? err.message
            : "Не вдалося відкрити файл. Перевірте формат і розмір.",
        );
    } finally {
      if (token === seq.current) wait(false);
    }
  }
  async function commit(reset) {
    if (busy) return;
    let key = v.mediaKey,
      temporary = false;
    const moving = !reset && v.kind === "media";
    if (moving && v.draftBlob) {
      wait(true);
      key = nextUID();
      try {
        await clipStore("put", key, v.draftBlob);
      } catch {
        sessionClips.set(key, v.draftBlob);
        temporary = true;
      }
      wait(false);
      if (!dialog.open || !document.querySelector(".person-editor")) {
        forgetClip(key);
        return;
      }
    }
    const prev = data.personCovers || {};
    data.personCovers = { ...prev };
    if (reset) delete data.personCovers[id];
    else
      data.personCovers[id] = {
        ...v,
        image: v.kind === "photo" ? v.image : undefined,
        draftBlob: undefined,
        mediaKey: moving ? key : undefined,
        mediaType: moving ? v.mediaType : undefined,
      };
    if (temporary) {
      setTimeout(() => {
        closeBox();
        render();
        toast("Сховище недоступне. Банер діятиме до перезавантаження");
      }, 0);
      return;
    }
    if (!save()) {
      try {
        localStorage.getItem("universe-canvas-1");
      } catch {
        setTimeout(() => {
          closeBox();
          render();
          toast("Банер діятиме до перезавантаження");
        }, 0);
        return;
      }
      if (moving && v.draftBlob) forgetClip(key);
      data.personCovers = prev;
      warn("Замало місця в браузері. Спробуйте менший файл.");
      return;
    }
    if (
      current?.mediaKey &&
      current.mediaKey !== data.personCovers[id]?.mediaKey
    )
      forgetClip(current.mediaKey);
    setTimeout(() => {
      closeBox();
      render();
      toast(reset ? "Відновлено стандартний банер" : "Банер збережено");
    }, 0);
  }
  function start(e) {
    if (v.kind === "gradient") return;
    const el = e.currentTarget,
      img = el.querySelector("img,video,canvas");
    const iw = img?.naturalWidth || img?.videoWidth || img?.width,
      ih = img?.naturalHeight || img?.videoHeight || img?.height;
    if (!iw || !ih) return;
    const w = el.clientWidth,
      h = el.clientHeight,
      z = (Math.max(w / iw, h / ih) * v.zoom) / 100;
    drag.current = {
      x: v.x,
      y: v.y,
      left: e.clientX,
      top: e.clientY,
      dx: z * iw - w,
      dy: z * ih - h,
    };
    el.setPointerCapture?.(e.pointerId);
  }
  function move(e) {
    const d = drag.current;
    if (!d) return;
    const shift = (value, delta, range) =>
      range < 1
        ? value
        : Math.round(Math.max(0, Math.min(100, value - (100 * delta) / range)));
    patch({
      x: shift(d.x, e.clientX - d.left, d.dx),
      y: shift(d.y, e.clientY - d.top, d.dy),
    });
  }
  const slider = (k, label, min, max) => (
    <label className="person-range">
      <span>
        {label}
        <b>{v[k]}%</b>
      </span>
      <Range
        label={label}
        min={min}
        max={max}
        value={v[k]}
        onChange={(val) => patch({ [k]: val })}
      />
    </label>
  );
  return (
    <div className="person-editor">
      <div
        className="person-preview"
        onPointerDown={start}
        onPointerMove={move}
        onLostPointerCapture={() => (drag.current = null)}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <PersonBackdrop cover={v} />
        {id === 0 ? <Avatar size={50} /> : <HFace p={hub.people[id]} />}
        <b>{hub.people[id].name}</b>
      </div>
      <label
        className={"person-drop " + (over ? "over" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          hover(true);
        }}
        onDragLeave={() => hover(false)}
        onDrop={(e) => {
          e.preventDefault();
          hover(false);
          loadPhoto(e.dataTransfer.files[0]);
        }}
      >
        <input
          className="person-file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,.gif,.webp,.mp4,.webm"
          onChange={(e) => {
            loadPhoto(e.target.files[0]);
            e.target.value = "";
          }}
        />
        <Icon k="edit" />
        <span>
          {busy ? "Підготовка…" : "Завантажити фото або відео"}
          <small>
            GIF, анімований WebP, MP4 або WebM до 64 МБ · фото до 12 МБ
          </small>
        </span>
      </label>
      <div className="person-choices">
        {[
          ["home", "Панорама"],
          ["login", "Кампус"],
          ["gradient", "Градієнт"],
          ...(v.image ? [["photo", "Моє фото"]] : []),
          ...(v.draftBlob || v.mediaKey ? [["media", "Медіа"]] : []),
        ].map(([k, t]) => (
          <button
            key={k}
            data-cover={k}
            aria-pressed={v.kind === k}
            onClick={() => select(k)}
          >
            {t}
          </button>
        ))}
      </div>
      {v.kind === "media" && <PlaybackSettings v={v} patch={patch} />}
      {v.kind === "gradient" ? (
        <div className="person-tones">
          {["a", "b"].map((k, i) => (
            <input
              type="color"
              aria-label={"Колір " + (i + 1)}
              key={k}
              value={v[k]}
              onChange={(e) => patch({ [k]: e.target.value })}
            />
          ))}
          <select
            aria-label="Візерунок"
            value={v.pattern}
            onChange={(e) => patch({ pattern: +e.target.value })}
          >
            {weaveNames.map((name, i) => (
              <option key={i} value={i}>
                {name}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <>
          <small>
            Перетягніть зображення у рамці або змініть масштаб. Краї залежать
            від ширини екрана.
          </small>
          {slider("zoom", "Масштаб", 100, 250)}
          {slider("x", "По горизонталі", 0, 100)}
          {slider("y", "По вертикалі", 0, 100)}
        </>
      )}
      {slider("shade", "Затемнення", 0, 85)}
      {error && <small role="alert">{error}</small>}
      <div className="bar wrapline">
        {current ? (
          <button className="link person-reset" onClick={() => commit(true)}>
            Стандартний банер
          </button>
        ) : (
          <button className="link" onClick={closeBox}>
            Скасувати
          </button>
        )}
        <button
          className="primary person-save"
          disabled={busy}
          onClick={() => commit(false)}
        >
          Зберегти банер
        </button>
      </div>
    </div>
  );
}

function Account() {
  const openSpace = path => later(() => {
    hub.actor = 0;
    hubGo(path);
  });
  const skills = hubSkills(primaryStudent);
  const n = taskIds.filter(done).length,
    progress = Math.round((100 * n) / taskIds.length),
    [stat, selectStat] = useState(0);
  const choices = [
    [
      "Завдання",
      progress,
      n + " із " + taskIds.length + " здано",
      "Відкрити завдання",
      () => go(1, 1),
    ],
    [
      "Оцінки",
      Math.round((grades.reduce((a, b) => a + b) / 120) * 100),
      (grades.reduce((a, b) => a + b) / 6).toFixed(1) +
        " із 20 за останній тиждень",
      "Усі оцінки",
      () => go(1, 2),
    ],
  ];
  const [label, pct, detail, action, target] = choices[stat];
  function shortcut(k, t, v, fn, i) {
    return (
      <button className="line" onClick={later(fn)}>
        <span className="tile" style={avatarCSS(i)}>
          <Icon k={k} size={21} />
        </span>
        <span className="grow">
          {t}
          <small>{v}</small>
        </span>
        <span className="chev">
          <Icon k="right" size={17} />
        </span>
      </button>
    );
  }
  return (
    <div className="account">
      <section className="panel account-hero">
        <div className={"identity-banner" + (data.personCovers?.[0] ? " dressed" : "")}>
          {data.personCovers?.[0] ? <PersonBackdrop cover={data.personCovers[0]} /> : (
            <div className="profile-orbit" aria-hidden="true">
              <svg viewBox="0 0 1200 170" preserveAspectRatio="xMidYMid slice" fill="none">
                <g transform="translate(740 86) rotate(-14)">
                  <g className="orbital-waves" stroke="currentColor" strokeWidth="1.15">
                    {Array.from({length:17},(_,i)=>(
                      <ellipse key={i} rx={205+i*8} ry={46+i*2.6}
                        transform={`rotate(${i*2.5-20})`} opacity={.21+Math.abs(i-8)*.035}/>
                    ))}
                    <ellipse rx="470" ry="95" opacity=".26"/>
                    <ellipse rx="560" ry="130" opacity=".17"/>
                    <g fill="currentColor" stroke="none">
                      <circle cx="-205" r="5" transform="rotate(-20)"/>
                      <circle cx="301" r="3.5" transform="rotate(10)"/>
                      <circle cy="-95" r="4"/>
                    </g>
                  </g>
                  <path d="M0 -17 Q1 -1 14 0 Q1 1 0 17 Q-1 1 -14 0 Q-1 -1 0 -17" fill="currentColor"/>
                </g>
              </svg>
            </div>
          )}
          <button className="person-edit" onClick={() => changePersonCover(0)}>
            <Icon k="edit" size={15} /> Змінити банер
          </button>
        </div>
        <div className="bio">
          <button className="avatar-edit" aria-label="Змінити аватар" title="Змінити аватар" onClick={editPhoto}>
            <Avatar size={96} />
            <span><Icon k="edit" size={15} /></span>
          </button>
          <div className="account-name">
            <h1>{primaryStudent.name}</h1>
            <p><span>КС-31</span> 3 курс · Факультет комп’ютерних наук</p>
          </div>
          <div className="account-links">
            <button className="account-cv" onClick={openSpace("cv")}><Icon k="file" size={16}/>Резюме</button>
            <button className="pad" onClick={openSpace("person/0")}>Talent Profile ↗</button>
          </div>
        </div>
      </section>
      <div className="account-grid">
        <div className="stack">
          <section className="panel personal-progress">
            <div className="bar">
              <h2>Моє навчання</h2>
              <span className="tag">5 семестр</span>
            </div>
            {data.linked ? (
              <>
                <div className="tabs">
                  {choices.map((c, i) => (
                    <button
                      key={i}
                      className={i === stat ? "active" : ""}
                      aria-pressed={i === stat}
                      onClick={() => selectStat(i)}
                    >
                      {c[0]} <span className="account-pct">{c[1]}%</span>
                    </button>
                  ))}
                </div>
                <div className="metric" key={stat}>
                  <div className="gauge">
                    <svg viewBox="0 0 110 110">
                      <circle
                        cx="55"
                        cy="55"
                        r="48"
                        fill="none"
                        stroke="var(--line)"
                        strokeWidth="9"
                      />
                      <circle
                        cx="55"
                        cy="55"
                        r="48"
                        fill="none"
                        pathLength="100"
                        stroke="var(--a)"
                        strokeWidth="9"
                        strokeDasharray="100"
                        strokeDashoffset={100 - pct}
                        transform="rotate(-90 55 55)"
                        strokeLinecap="round"
                      />
                    </svg>
                    <b>{pct}%</b>
                  </div>
                  <div>
                    <h3>{detail}</h3>
                    <button className="link" onClick={later(target)}>
                      {action}
                      <Icon k="arrow" size={16} />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <button className="pad" onClick={moodle}>
                Підключити Moodle
              </button>
            )}
          </section>
          <section className="panel account-skills">
            <div className="bar">
              <h2>Мої навички</h2>
              <button className="link" onClick={openSpace("edit")}><Icon k="edit" size={14}/>Редагувати</button>
            </div>
            <p>{primaryStudent.title} · {hubStatuses[primaryStudent.status]}</p>
            {skills.length ? <HChips items={skills} limit={5}/> : <small>Додайте навички до Talent Profile</small>}
          </section>
          <section className="panel">
            <h2>Мої можливості</h2>
            {shortcut(
              "save",
              "Обране",
              "Збережено · " + data.fav.length,
              () => go(3, 1),
              2,
            )}
            {shortcut(
              "file",
              "Заявки",
              "Подано · " + Object.keys(data.apps).length,
              () => go(3, 2),
              1,
            )}
          </section>
        </div>
        <div className="stack">
          <section className="panel">
            <h2>Налаштування</h2>
            {shortcut(
              "sliders",
              "Вигляд і рух",
              "Колір, щільність і анімації",
              customize,
              0,
            )}
            {shortcut(
              "cap",
              "Moodle",
              data.linked ? "Профіль підключено" : "Підключити профіль",
              moodle,
              3,
            )}
            <div className="theme-account">
              <h3>Тема</h3>
              <ThemePicker />
            </div>
          </section>
          <section className="panel">
            <h2>Особистий простір</h2>
            {shortcut(
              "focus",
              "Фокус-таймер",
              "Завершено сесій · " + (data.sessions || 0),
              focusBox,
              1,
            )}
            {shortcut(
              "bell",
              "Сповіщення",
              data.read ? "Усе прочитано" : "Є нові повідомлення",
              notifications,
              4,
            )}
          </section>
          <button className="logout" onClick={later(signOut)}>
            <Icon k="leave" />
            Вийти з профілю
          </button>
        </div>
      </div>
    </div>
  );
}

const themeArt = {
  dusk: <g>
    <circle cx="89" cy="32" r="23" fill="#7060bf"/>
    <path d="M71 18a23 23 0 0 1 40 20Q82 39 71 18" fill="#b2a3ff"/>
    <ellipse cx="89" cy="32" rx="52" ry="8" transform="rotate(-19 89 32)" stroke="#dfd7ff" strokeWidth="2" fill="none"/>
    <path d="M31 13v10m-5-5h10m94 22v8m-4-4h8" stroke="#eeeaff"/>
  </g>,
  black: <g fill="none" stroke="#fff">
    {[0,1,2,3,4,5].map(i=><circle key={i} cx="81" cy="37" r={24+i*6} opacity={.58/(i+1)}/>)}
    <path d="M58 44a24 24 0 1 1 47-7A25 25 0 0 0 58 44" fill="white"/>
  </g>,
  snow: <g>
    <path d="M0 51 55 14 93 48 125 22 160 47V64H0Z" fill="#e2e4e8"/>
    <path d="M0 64 102 8 160 64Z" fill="#b8bec7"/>
    <path d="M102 8 80 64H160Z" fill="#f4f5f7"/>
    <path d="M0 64 43 38 105 64" fill="#d1d6de"/>
  </g>,
  gold: <g>
    <rect width="160" height="64" fill="var(--gold-sky,#131824)"/>
    <circle cx="111" cy="29" r="24" fill="#ffcf5b"/>
    <path fill="var(--gold-back,#293344)" d="M0 49h40V39h20v-6h10v-5h5v-6h30v6h5v5h10v6h24v8h16v17H0Z"/>
    <path fill="var(--gold-front,#191f2b)" d="M0 45h55v-7h18v-7h34v7h19v8h34v18H0Z"/>
    {Array.from({length:17},(_,k)=><path key={k} stroke="#bec6d5" strokeWidth="1.5" opacity=".55" d={"M"+(58+k*4)+" "+(k<4||k>12?42:35)+"V55"}/>)}
    <path fill="var(--gold-type,#fff)" d="M14 15h24v3H14zm0 6h38v2H14z"/>
    <rect x="14" y="29" width="19" height="7" rx="3.5" fill="#ffcf5b"/>
  </g>,
  vice: <>
    <path fill="#ffb577" d="M57 29a24 24 0 0 1 48 0Z"/>
    {[30,35,40,45].map((y,i)=><path key={y} stroke="#ff72ae" strokeWidth="3" d={"M"+(57+i*i)+" "+y+"h"+(48-2*i*i)}/>)}
    <path fill="#180e32" d="M0 45h18v-8h6v7h19v-8h6v11h19v-4h7v6h26v-9h6V28h5v-7h2v7h4v15h5V33h9v7h18v-5h10v30H0Z"/>
    <path fill="#140b2a" d="M23 65Q38 42 38 23L19 34Q21 23 34 20L14 21Q24 11 36 17L29 4Q39 8 40 17Q51 6 62 14L44 20Q57 18 59 32L41 23Q43 44 31 65Z"/>
    <path stroke="#55f5ef" d="M68 52h36m-50 4h31m-8 4h37"/>
  </>,
  jinx: <g>
    <text x="10" y="47" fill="#172f48" fontFamily="Canvas Noir,Georgia" fontSize="40">Jinx</text>
    <path d="M5 54 70 40 29 51Z" fill="#ae214f"/>
  </g>,
  cyber: <g fill="none">
    <path d="M0 13h57l10 10h31l8-8h54M0 53h77l8-8h75" stroke="#4cdbec" strokeWidth="1"/>
    <path fill="#ffe630" d="M31 44l23-26h18L49 44zm25 0 23-26h9L65 44zm16 0 23-26h36l-6 7h-21L87 44Z"/>
    <path d="M0 0h32L22 9H0zm160 64h-56l10-9h46Z" fill="#ffe630"/>
  </g>,
  notion: <g fill="#d3d3d3"><rect x="42" y="10" width="22" height="4"/><rect x="42" y="20" width="76" height="1" opacity=".4"/>
    {[28,39,50].map((y,k)=><g key={y}><rect x="43" y={y} width="6" height="6" rx="1" fill={k?"#666":"#5398d3"}/><rect x="55" y={y+2} width={55-k*8} height="2"/></g>)}</g>
};
// Saved themes use numeric font IDs. Keep the original seven positions stable.
const presetHeadings = {
  gold: 7, dusk: 0, notion: 5, black: 7, vice: 10, jinx: 12, snow: 1, cyber: 11,
};
const themeList = [
  ["gold", "Karazin Gold", "#0e1118", "#191d26", "#ffcf5b", true],
  ["dusk", "Dark", "#131421", "#27283e", "#aa98ff", true],
  ["notion", "Notion Dark", "#191919", "#333333", "#9db7cc", true],
  ["black", "Pure Black", "#000000", "#171717", "#efefef", true],
  ["vice", "Vice City", "#160f29", "#29193f", "#ff91cb", true],
  ["jinx", "Jinx Theme", "#f2ebe1", "#fffaf3", "#19334c", false],
  ["snow", "Pure White", "#ffffff", "#f5f5f5", "#28282c", false],
  ["cyber", "Cyberpunk", "#0c0d11", "#17191e", "#ffe630", true],
].map(([key, name, bg, paper, accent, night]) => ({
  key,
  name,
  font: 0,
  heading: presetHeadings[key],
  bg,
  paper,
  accent,
  night,
}));
function setGoldTone(night) {
  data.goldNight = night;
  Object.assign(themeList[0], night
    ? { night, bg:"#0e1118", paper:"#191d26", accent:"#ffcf5b" }
    : { night, bg:"#f3f5f8", paper:"#ffffff", accent:"#825600" });
}
setGoldTone(data.goldNight ?? true);
const jinxIndex=themeList.findIndex(t=>t.key==="jinx");
function setJinxTone(night){
  data.jinxNight=night;
  Object.assign(themeList[jinxIndex],night
    ? {night,bg:"#10121f",paper:"#1a2031",accent:"#85dafa"}
    : {night,bg:"#f2ebe1",paper:"#fffaf3",accent:"#19334c"});
}
setJinxTone(data.jinxNight ?? document.documentElement.hasAttribute("data-night-start"));
const builtInCount = themeList.length;
data.myThemes ??= [];
themeList.push(...data.myThemes);
// The previous catalog had nine slots before the user's saved themes.
if (data.catalogVersion !== 2) {
  if (data.themeId >= 9) data.themeId = builtInCount + data.themeId - 9;
  else if (![1, 2, 3, 6].includes(data.themeId)) data.themeId = 3;
  data.catalogVersion = 2;
}
if (!themeList[data.themeId]) {
  data.themeId = 3;
  data.dark = true;
}
data.dark = themeList[data.themeId].night;
const themeFields = [
  ["bg", "Фон сторінки"],
  ["paper", "Картки"],
  ["ink", "Текст"],
  ["accent", "Посилання й акценти"],
  ["brand", "Кнопки"],
];
const validHue = (s) => /^#[0-9a-f]{6}$/i.test(s);
function rgbHex(value, fallback) {
  const raw = value.trim();
  if (validHue(raw)) return raw;
  if (/^#[0-9a-f]{3}$/i.test(raw))
    return (
      "#" +
      raw
        .slice(1)
        .split("")
        .map((c) => c + c)
        .join("")
    );
  return raw === "white" ? "#ffffff" : raw === "black" ? "#000000" : fallback;
}
function themeLightness(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function themeRatio(a, b) {
  const x = themeLightness(a),
    y = themeLightness(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const contrastInk = (bg) =>
  themeLightness(bg) > 0.179 ? "#000000" : "#ffffff";
const prismFonts = [
  ["Системний", '"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif'],
  ["Arial", "Arial,Helvetica,sans-serif"],
  ["Verdana", "Verdana,Geneva,sans-serif"],
  ["Trebuchet", '"Trebuchet MS",Arial,sans-serif'],
  ["Georgia", 'Georgia,"Times New Roman",serif'],
  ["Cambria", "Cambria,Georgia,serif"],
  ["Consolas", 'Consolas,"Courier New",monospace'],
  ["Segoe UI Display", '"Segoe UI Variable Display","Segoe UI",system-ui,sans-serif'],
  ["Bahnschrift", 'Bahnschrift,"DIN Alternate","Segoe UI",system-ui,sans-serif'],
  ["Segoe UI Black", '"Segoe UI Black","Arial Black","Segoe UI",system-ui,sans-serif'],
  ["Century Gothic", '"Century Gothic","Avenir Next","Trebuchet MS","Segoe UI",sans-serif'],
  ["Bahnschrift SemiCondensed", '"Bahnschrift SemiCondensed",Bahnschrift,"DIN Alternate","Segoe UI",sans-serif'],
  ["Canvas Noir", '"Canvas Noir","Bodoni MT",Cambria,Georgia,serif'],
];
const prismModes = [
  ["solid", "Однотонний"],
  ["linear", "Градієнт"],
  ["radial", "Сяйво"],
  ["flow", "Перелив"],
  ["aurora", "Аврора"],
];
const prismMoving = (t) => ["flow", "aurora"].includes(t.wall);
const prismFont = (i) => prismFonts[i]?.[1] || prismFonts[0][1];
function prismDefaults(t) {
  const dark = t.night;
  return {
    font: 0,
    heading: -1,
    radius: 21,
    buttonRadius: 10,
    glass: 0,
    blur: 0,
    wall: "solid",
    angle: 130,
    speed: 22,
    mid: dark ? "#312657" : "#e1dcff",
    end: dark ? "#073d4b" : "#c4edf4",
  };
}
function prismPaint(t) {
  const gradient =
    t.wall === "solid"
      ? t.bg
      : t.wall === "aurora" || t.wall === "radial"
        ? "radial-gradient(ellipse 70% 83% at 16% 15%," +
          t.mid +
          ",transparent 90%),radial-gradient(ellipse 68% 90% at 89% 81%," +
          t.end +
          ",transparent 92%)," +
          t.bg
        : "linear-gradient(" +
          t.angle +
          "deg," +
          t.bg +
          "," +
          t.mid +
          " 48%," +
          t.end +
          (t.wall === "flow" ? "," + t.mid + "," + t.bg : "") +
          ")";
  return {
    "--ui-font": prismFont(t.font),
    "--title-font": prismFont(t.heading === -1 ? t.font : t.heading),
    "--corner": t.radius + "px",
    "--control-corner": t.buttonRadius + "px",
    "--card-paint":
      "color-mix(in srgb," + t.paper + " " + (100 - t.glass) + "%,transparent)",
    "--frost": t.glass && t.blur ? "blur(" + t.blur + "px)" : "none",
    "--wall-paint": gradient,
    "--cycle": t.speed + "s",
  };
}
function prismContrast(t, ink) {
  const bases = t.wall === "solid" ? [t.bg] : [t.bg, t.mid, t.end];
  const mixes = bases.map(
    (c) =>
      "#" +
      [1, 3, 5]
        .map((i) =>
          Math.round(
            (parseInt(c.slice(i, i + 2), 16) * t.glass +
              parseInt(t.paper.slice(i, i + 2), 16) * (100 - t.glass)) /
              100,
          )
            .toString(16)
            .padStart(2, "0"),
        )
        .join(""),
  );
  return Math.min(...[...bases, ...mixes].map((c) => themeRatio(ink, c)));
}
function PrismRange({ k, label, max, min = 0, unit, draft, patch }) {
  return (
    <label className="prism-range">
      <span>
        {label}
        <output>
          {draft[k]}
          {unit}
        </output>
      </span>
      <Range
        min={min}
        max={max}
        label={label}
        value={draft[k]}
        onChange={(v) => patch({ [k]: v })}
      />
    </label>
  );
}
function PrismStyle({ draft, patch }) {
  return (
    <div className="prism-options">
      {["font", "heading"].map((k) => (
        <label key={k}>
          {k === "font" ? "Основний шрифт" : "Заголовки"}
          <select
            name={k}
            value={draft[k]}
            style={{
              fontFamily: prismFont(
                k === "heading" && draft[k] === -1 ? draft.font : draft[k],
              ),
            }}
            onChange={(e) => patch({ [k]: +e.target.value })}
          >
            {k === "heading" && <option value={-1}>Як основний</option>}
            {prismFonts.map(([label, font], i) => (
              <option key={i} value={i} style={{ fontFamily: font }}>
                {label}
              </option>
            ))}
          </select>
        </label>
      ))}
      <PrismRange
        k="radius"
        label="Кути карток"
        max={34}
        unit=" px"
        {...{ draft, patch }}
      />
      <PrismRange
        k="buttonRadius"
        label="Кути кнопок і полів"
        max={28}
        unit=" px"
        {...{ draft, patch }}
      />
      <PrismRange
        k="glass"
        label="Прозорість карток"
        max={100}
        unit="%"
        {...{ draft, patch }}
      />
      {draft.glass > 0 && (
        <PrismRange
          k="blur"
          label="Розмиття під картками"
          max={24}
          unit=" px"
          {...{ draft, patch }}
        />
      )}
    </div>
  );
}
function PrismWall({ draft, codes, patch }) {
  const moving = prismMoving(draft);
  return (
    <div className="prism-options">
      <div className="wall-choices">
        {prismModes.map(([key, label]) => (
          <button
            type="button"
            key={key}
            data-wall-choice={key}
            aria-pressed={draft.wall === key}
            onClick={() => patch({ wall: key })}
          >
            <span
              style={{
                background: prismPaint({ ...draft, wall: key })["--wall-paint"],
              }}
            />
            {label}
          </button>
        ))}
      </div>
      <div>
        {(draft.wall === "solid" ? ["bg"] : ["bg", "mid", "end"]).map(
          (k, i) => (
            <ColorLine
              key={k}
              name={k}
              label={["Основа", "Другий колір", "Третій колір"][i]}
              value={draft[k]}
              text={codes[k]}
              update={(v) => patch({ [k]: v })}
            />
          ),
        )}
      </div>
      {["linear", "flow"].includes(draft.wall) && (
        <PrismRange
          k="angle"
          label="Напрям градієнта"
          max={360}
          unit="°"
          {...{ draft, patch }}
        />
      )}
      {moving && (
        <PrismRange
          k="speed"
          label="Тривалість циклу"
          min={6}
          max={60}
          unit=" с"
          {...{ draft, patch }}
        />
      )}
      {moving &&
        (!data.motion ||
          window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) && (
          <small>
            Рух вимкнено в налаштуваннях сайту або системи. Фон залишиться
            статичним.
          </small>
        )}
    </div>
  );
}
function readPalette() {
  const t = themeList[data.themeId],
    css = getComputedStyle(document.body);
  const read = (name, fallback) =>
    rgbHex(css.getPropertyValue("--" + name), fallback);
  const extras = prismDefaults(t);
  for (const k of Object.keys(extras)) extras[k] = t[k] ?? extras[k];
  return {
    ...extras,
    bg: read("bg", t.bg),
    paper: read("paper", t.paper),
    ink: read("ink", t.night ? "#f8f8f8" : "#181824"),
    accent: read("a", t.accent),
    brand: read("brand", t.accent),
  };
}
function paintCustom(t) {
  const body = document.body;
  body.removeAttribute("data-neon");
  body.dataset.scheme = "custom";
  body.dataset.wall = t.wall;
  for (const [name, value] of Object.entries(prismPaint(t)))
    body.style.setProperty(name, value);
  body.classList.toggle("dark", themeLightness(t.bg) < 0.18);
  body.classList.remove("notion");
  for (const [key, val] of Object.entries({
    bg: t.bg,
    paper: t.paper,
    ink: t.ink,
    a: t.accent,
    brand: t.brand,
    "on-brand": contrastInk(t.brand),
    "on-accent": contrastInk(t.accent),
    sub: "color-mix(in srgb,var(--ink) 74%,var(--paper))",
    line: "color-mix(in srgb,var(--ink) 17%,var(--paper))",
    soft: "color-mix(in srgb,var(--a) 15%,var(--paper))",
  }))
    body.style.setProperty("--" + key, val);
  window.dispatchEvent(new Event("universe-appearance"));
}
function ColorLine({ name, label, value, text, update }) {
  return (
    <div className="color-line">
      <input
        id={"picker-" + name}
        aria-label={label}
        name={name}
        type="color"
        value={value}
        onChange={(e) => update(e.target.value)}
      />
      <label htmlFor={"picker-" + name}>{label}</label>
      <input
        aria-label={label + " HEX"}
        className="hex-code"
        maxLength={7}
        spellCheck={false}
        value={text}
        aria-invalid={!validHue(text)}
        onChange={(e) => {
          const raw = e.target.value.trim();
          update(raw && !raw.startsWith("#") ? "#" + raw : raw);
        }}
      />
    </div>
  );
}
function ThemeStudio({ start, index, finish }) {
  const [peek, preview] = useState(false);
  const [pane, switchPane] = useState(0);
  const editing = index >= builtInCount;
  const [name, rename] = useState(editing ? themeList[index].name : ""),
    [draft, change] = useState(start),
    [codes, type] = useState(start),
    [confirm, ask] = useState(false);
  const patch = (delta) => {
    type((old) => ({ ...old, ...delta }));
    if (
      Object.entries(delta).every(
        ([k, v]) =>
          !["bg", "paper", "ink", "brand", "accent", "mid", "end"].includes(
            k,
          ) || validHue(v),
      )
    )
      change((old) => ({ ...old, ...delta }));
  };
  useLayoutEffect(() => {
    paintCustom(draft);
  }, [draft]);
  useLayoutEffect(() => () => appearance(), []);
  const colorsOK = themeFields.every(([key]) => validHue(codes[key])),
    wallOK =
      draft.wall === "solid" || (validHue(codes.mid) && validHue(codes.end));
  const valid = colorsOK && wallOK;
  const conflict = themeList.some(
    (t, i) => i !== index && t.name.toLowerCase() === name.trim().toLowerCase(),
  );
  const ratio = prismContrast(draft, draft.ink);
  function submit(e) {
    e.preventDefault();
    if (!valid || !name.trim() || conflict) return;
    const t = {
      ...draft,
      key: "custom",
      name: name.trim(),
      night: themeLightness(draft.bg) < 0.18,
    };
    const j = editing ? index : themeList.length;
    themeList[j] = t;
    data.myThemes = themeList.slice(builtInCount);
    finish(j);
  }
  function remove() {
    themeList.splice(index, 1);
    data.myThemes = themeList.slice(builtInCount);
    finish(3);
  }
  return (
    <form
      className={"theme-studio" + (peek ? " preview-only" : "")}
      onSubmit={submit}
    >
      <button
        type="button"
        className="pad studio-peek"
        aria-pressed={peek}
        onClick={() => preview(!peek)}
      >
        <Icon k={peek ? "sliders" : "home"} size={16} />
        {peek ? "Продовжити редагування" : "Переглянути сторінку"}
      </button>
      <div className="bar">
        <button
          type="button"
          className="link studio-cancel"
          onClick={() => finish(null)}
        >
          <Icon k="left" size={16} />
          До тем
        </button>
        <button
          type="button"
          className="link"
          onClick={() => {
            change(start);
            type(start);
          }}
        >
          Скинути зміни
        </button>
      </div>
      <label className="studio-title">
        {editing ? "Редагування теми" : "Нова тема"}
        <input
          name="theme-name"
          placeholder="Назва теми"
          value={name}
          maxLength={32}
          required
          onChange={(e) => rename(e.target.value)}
        />
      </label>
      {conflict && <small role="alert">Ця назва вже зайнята</small>}
      <div
        className="studio-demo"
        data-wall={draft.wall}
        style={{ ...prismPaint(draft), color: draft.ink }}
      >
        <div>
          <b>UniVerse</b>
          <span style={{ color: draft.accent }}>Усі курси ↗</span>
          <strong
            style={{ background: draft.brand, color: contrastInk(draft.brand) }}
          >
            Додати
          </strong>
        </div>
      </div>
      <div className="prism-tabs">
        {["Кольори", "Стиль", "Фон"].map((s, i) => (
          <button
            key={s}
            type="button"
            aria-pressed={i === pane}
            onClick={() => switchPane(i)}
          >
            {s}
          </button>
        ))}
      </div>
      {pane === 1 ? (
        <PrismStyle {...{ draft, patch }} />
      ) : pane === 2 ? (
        <PrismWall {...{ draft, patch, codes }} />
      ) : (
        <div>
          {themeFields.map(([k, label]) => (
            <ColorLine
              key={k}
              name={k}
              label={label}
              value={draft[k]}
              text={codes[k]}
              update={(v) => patch({ [k]: v })}
            />
          ))}
        </div>
      )}
      <div className="bar contrast-row">
        <small role="status">
          {!valid
            ? !colorsOK
              ? "Перевірте HEX у «Кольори»"
              : "Перевірте HEX у «Фон»"
            : (ratio < 4.5 ? "Низький контраст" : "Контраст тексту") +
              " · " +
              ratio.toFixed(1) +
              " ∶ 1"}
        </small>
        <button
          type="button"
          className="link"
          onClick={() => {
            const score = (c) => prismContrast(draft, c);
            patch({
              ink: score("#ffffff") > score("#000000") ? "#ffffff" : "#000000",
            });
          }}
        >
          Автотекст
        </button>
      </div>
      {themeRatio(draft.accent, draft.paper) < 3 && (
        <small>Акцент може бути ледь помітним на картках.</small>
      )}
      <button
        className="primary save-scheme"
        disabled={!valid || !name.trim() || conflict}
      >
        {editing ? "Зберегти зміни" : "Зберегти й застосувати"}
      </button>
      {editing &&
        (confirm ? (
          <div className="bar">
            <button type="button" className="link" onClick={() => ask(false)}>
              Скасувати
            </button>
            <button
              type="button"
              className="link remove-scheme"
              onClick={remove}
            >
              Підтвердити видалення
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="link delete-scheme"
            onClick={() => ask(true)}
          >
            Видалити тему
          </button>
        ))}
    </form>
  );
}
function paintArtwork(value) {
  document.body.style.setProperty("--art-factor", String(value / 100));
}
function JinxPrintPicker(){
  const [art,setArt]=useState(data.jinxArt||"alpha");
  const prints=[["alpha","Портрет","Alpha Coders · 1193344"],["fan","Контур","Yuthapol S. · Arcane Jinx Fanart"],["classic","Classic","Riot Games"],["enemy","Enemy","Riot Games"],["fractured","Fractured","Riot Games"]];
  return <section className="print-choice">
    <strong>Портрет Джинкс</strong>
    <div>{prints.map(([key,label])=><button key={key} type="button" data-print={key} aria-pressed={key===art} onClick={()=>{
      data.jinxArt=key; document.body.dataset.jinxArt=key; setArt(key); save();
    }}><span/>{label}</button>)}</div>
    <small>{prints.find(p=>p[0]===art)?.[2]} · Обробка ImageGen</small>
  </section>
}

function ArtworkStrength({scheme}) {
  const [level, setLevel] = useState(data.artStrength?.[scheme] ?? 100);
  function adjust(value) {
    setLevel(value);
    paintArtwork(value);
    data.artStrength ??= {};
    data.artStrength[scheme] = value;
    save();
  }
  return <div className="art-strength">
    <span>Виразність малюнка</span><output>{level}%</output>
    <button className="link" disabled={level === 100} onClick={()=>adjust(100)}>Скинути</button>
    <Range label="Виразність малюнка" min={0} max={150} step={5} value={level} onChange={adjust}/>
  </div>;
}
function ThemePicker({ compare = false, initial = null, onTheme }) {
  const [mini, setMini] = useState(false);
  const [id, set] = useState(data.themeId),
    original = useRef(themeList[data.themeId]),
    initialGold = useRef(data.goldNight),
    initialInk = useRef(data.jinxNight),
    [inkNight,setInkNight]=useState(data.jinxNight),
    [night, setNight] = useState(data.goldNight),
    [editor, edit] = useState(initial);
  function apply(j) {
    set(j);
    chooseTheme(j);
    onTheme?.();
  }
  function changeInkTone(value){
    setJinxTone(value);
    setInkNight(value);
    apply(jinxIndex);
  }
  function changeGold(value) {
    setGoldTone(value);
    setNight(value);
    apply(0);
  }
  function begin(index) {
    const opts = { index, start: readPalette() };
    if (!compare) {
      setTimeout(() => openThemePanel(opts), 0);
      return;
    }
    edit(opts);
    dialog.scrollTop = 0;
  }
  function finish(j) {
    edit(null);
    if (j != null) apply(j);
    dialog.scrollTop = 0;
  }
  if (editor)
    return (
      <div className="compare-schemes">
        <ThemeStudio {...editor} finish={finish} />
      </div>
    );
  function card(t, j) {
    const { name, bg, paper, accent } = t;
    const swatches = {
      gold: [bg, night ? "#424d65" : "#fff", "#ffcf5b"],
      vice: [paper, "#51f1ec", accent],
      jinx: [paper, "#9d214d", accent],
      cyber: [paper, "#57e3ea", accent],
      notion: [bg, "#626262", "#abcaff"],
      black: [bg, "#444", "#fafafa"],
      snow: [bg, "#c3c8d1", "#171719"],
      dusk: [bg, "#6655ab", "#baaaff"]
    }[t.key] || [bg,paper,accent];
    return (
      <button
        key={j}
        title={name}
        data-preset={t.key}
        data-daylight={t.key==="gold"&&!night?"true":undefined}
        onKeyDown={e=>{
          const columns=e.currentTarget.closest(".preset-list")?2:3;
          const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.key];
          if(!step||!compare||e.altKey||e.metaKey||e.ctrlKey)return;
          e.preventDefault();
          const group=e.currentTarget.parentElement;
          const items=Array.from(group.children);
          const pos=items.indexOf(e.currentTarget)+step;
          if(items[pos]){items[pos].focus();items[pos].click()}
        }}
        type="button"
        aria-pressed={j === id}
        onClick={() => apply(j)}
      >
        <span
          className="sample"
          style={{
            background: t.wall ? prismPaint(t)["--wall-paint"] : bg,
            "--mini-paper": paper,
            "--mini-accent": accent,
          }}
        >
          {themeArt[t.key] ? <svg viewBox="0 0 160 64" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{themeArt[t.key]}</svg> :
            <><i /><i /><i /></>}
        </span>
        <span className="theme-caption">
          <span className="sample-name">{name}</span>
          <span className="palette-dots" aria-hidden="true">{swatches.map((color,k)=><span key={k} style={{background:color}}/>)}</span>
        </span>
      </button>
    );
  }
  const back = themeList.indexOf(original.current);
  function cycle(step) { apply((id + step + themeList.length) % themeList.length); }
  if (compare && mini) return (
    <div className="compare-schemes theme-mini" onKeyDown={e=>{
      if(e.key==="ArrowLeft" || e.key==="ArrowRight"){
        e.preventDefault();
        cycle(e.key==="ArrowLeft" ? -1 : 1);
      }
    }}>
      <button autoFocus className="round" aria-label="Попередня тема" onClick={()=>cycle(-1)}>←</button>
      <button className="mini-name" aria-live="polite" onClick={()=>setMini(false)}>
        <strong>{themeList[id].name}</strong><small>Усі теми · {id+1}/{themeList.length}</small>
      </button>
      <button className="round" aria-label="Наступна тема" onClick={()=>cycle(1)}>→</button>
      <button className="primary" onClick={()=>closeBox()}>Готово</button>
    </div>
  );
  return (
    <div className={compare ? "compare-schemes" : "scheme-inline"}>
      <div className="theme-controls">
        {compare && <button className="pad show-mini" onClick={()=>setMini(true)}>На сторінці ↘</button>}
        <button className="pad new-scheme" onClick={() => begin(-1)}>
          {id >= builtInCount ? "＋ Копія" : "＋ Створити тему"}
        </button>
        {id >= builtInCount && (
          <button className="pad edit-scheme" onClick={() => begin(id)}>
            <Icon k="edit" size={15} />
            Редагувати
          </button>
        )}
      </div>
      {data.myThemes.length > 0 && (
        <div className="my-schemes">
          <h3>Мої теми</h3>
          <div className="theme-options">
            {data.myThemes.map((t, j) => card(t, builtInCount + j))}
          </div>
        </div>
      )}
      <div className="theme-options preset-list">
        {themeList.slice(0, builtInCount).map(card)}
      </div>
      {["gold","jinx","vice","cyber"].includes(themeList[id].key) &&
        <ArtworkStrength key={themeList[id].key} scheme={themeList[id].key}/>}
      {id===jinxIndex && <>
        {document.documentElement.dataset.edition==="banner" && <div className="gold-tones" role="group" aria-label="Оформлення Jinx">
          <span>Jinx</span>
          <button type="button" data-ink-tone="light" aria-pressed={!inkNight} onClick={()=>changeInkTone(false)}><Icon k="sun" size={15}/> Світла</button>
          <button type="button" data-ink-tone="dark" aria-pressed={inkNight} onClick={()=>changeInkTone(true)}><Icon k="moon" size={15}/> Темна</button>
        </div>}
        <JinxPrintPicker/>
      </>}
      {themeList[id].key === "gold" && (
        <div className="gold-tones" role="group" aria-label="Karazin Gold">
          <span>Karazin Gold</span>
          <button type="button" aria-pressed={night} onClick={()=>changeGold(true)}>
            <Icon k="moon" size={15}/> Синя ніч
          </button>
          <button type="button" aria-pressed={!night} onClick={()=>changeGold(false)}>
            <Icon k="sun" size={15}/> Світла
          </button>
        </div>
      )}
      {compare && (
        <>
          <div className="bar scheme-now">
            <div>
              <strong>{themeList[id].name}</strong>
              <small>Фон · {themeList[id].bg.toUpperCase()}</small>
              <small>Заголовки · {prismFonts[themeList[id].heading === -1 ? themeList[id].font : themeList[id].heading]?.[0] || "Системний"}</small>
            </div>
            <button
              className="link"
              disabled={back < 0 || (back === id && (id === jinxIndex ? initialInk.current === inkNight : id !== 0 || initialGold.current === night))}
              onClick={() => back === 0 ? changeGold(initialGold.current) : back === jinxIndex ? changeInkTone(initialInk.current) : apply(back)}
            >
              Повернути
            </button>
          </div>
          <button className="primary" onClick={() => closeBox()}>
            Готово
          </button>
        </>
      )}
    </div>
  );
}
function openThemePanel(initial = null) {
  box("Теми оформлення", <ThemePicker compare initial={initial} />);
}
const chapters = [
  [
    [
      "Складність алгоритмів",
      "Лінійний пошук перевіряє до n елементів. У відсортованому масиві двійковий пошук на кожному кроці відкидає половину діапазону.",
    ],
    [
      "Сортування злиттям",
      "Розділіть масив навпіл, відсортуйте частини й об’єднайте їх двома вказівниками. Порівняйте кількість операцій для різних розмірів входу.",
    ],
  ],
  [
    [
      "Ключі та зв’язки",
      "Первинний ключ визначає рядок. Зовнішній ключ пов’язує його із записом іншої таблиці.",
    ],
    [
      "Запити SQL",
      "Оператор JOIN об’єднує записи за умовою. Перевірте, чи повертає ваш запит рядки без відповідників.",
    ],
  ],
  [
    [
      "Academic vocabulary",
      "Replace vague words with precise terms. Define key concepts once and use the same terms throughout your paper.",
    ],
    [
      "Writing an abstract",
      "Describe the problem, method, main finding and implication in four short paragraphs.",
    ],
  ],
  [
    [
      "Регістри процесора",
      "Регістри зберігають операнди й результати обчислень безпосередньо в процесорі.",
    ],
    [
      "Локальність даних",
      "Послідовне звернення до сусідніх елементів масиву допомагає краще використовувати кеш.",
    ],
  ],
  [
    [
      "Паралелізм",
      "Залежності між кроками визначають, які частини обчислення можна виконувати одночасно.",
    ],
    [
      "Розподіл роботи",
      "Порівняйте статичний поділ масиву на блоки з динамічним розподілом через чергу завдань.",
    ],
  ],
  [
    [
      "Планування заняття",
      "Визначте мету, тривалість і послідовність вправ. Запишіть їх у щоденник.",
    ],
    [
      "Щоденник занять",
      "Порівняйте заплановану й фактичну тривалість кожного заняття та занотуйте спостереження.",
    ],
  ],
];
const prompts = assignments.map(a => a.steps);
function PageLink({ icon, title, sub, act }) {
  return (
    <button className="line" onClick={later(act)}>
      <span className="tile soft-icon">
        <Icon k={icon} />
      </span>
      <span className="grow">
        {title}
        <small>{sub}</small>
      </span>
      <Icon k="right" size={16} />
    </button>
  );
}
function RibbonArt({ i }) {
  return (
    <div
      className="ribbon-echo"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ribbonArt(all()[i]) }}
    />
  );
}
function PageHead({ kind, i, title, info, eyebrow }) {
  const op = kind === "opportunity",
    icon = op
      ? ["globe", "code", "cap", "db", "compass", "book"][i % 6]
      : kind === "course"
        ? symbols[i]
        : "file";
  const [tint, pigment] =
    colors[(i + (op ? 3 : kind === "course" ? 0 : 1)) % 6].split(" ");
  return (
    <>
      <div className="bar trail">
        <button className="link return" onClick={later(backToList)}>
          <Icon k="left" size={17} />
          Назад
        </button>
        <div>
          <button onClick={later(() => go(op ? 3 : 1))}>
            {op ? "Можливості" : "Навчання"}
          </button>
          <Icon k="right" size={14} />
          {kind === "assignment" ? (
            <button onClick={later(() => course(subjectOf(i)))}>{courses[subjectOf(i)]}</button>
          ) : (
            <span>{op ? "Деталі" : "Курси"}</span>
          )}
        </div>
      </div>
      {op && all()[i].surface ? (
        <section
          className="folio own-banner"
          dangerouslySetInnerHTML={{ __html: weaveCover(all()[i], true) }}
        />
      ) : (
        <section
          className="folio"
          style={{ "--tint": tint, "--pigment": pigment }}
        >
          <div className="folio-copy">
            <span className="eyebrow">{eyebrow}</span>
            <h1 tabIndex={-1}>{title}</h1>
            <p>{info}</p>
          </div>
          <div className="folio-picture">
            {op && <RibbonArt i={i} />}
            <div className="aura">
              <i />
              <i />
              <i />
            </div>
            {!op && (
              <span>
                <Icon k={icon} size={60} />
              </span>
            )}
          </div>
        </section>
      )}
    </>
  );
}
function Progress({ value, max }) {
  return (
    <div
      className="completion"
      role="progressbar"
      aria-label="Прогрес"
      aria-valuemin={0}
      aria-valuenow={value}
      aria-valuemax={max}
    >
      <div style={{ width: (100 * value) / max + "%" }} />
    </div>
  );
}
function CoursePage({ i, beside, side }) {
  const lessons = [[topics[i], notes[i]], ...chapters[i]],
    [read, setRead] = useState(data.readings[i] || []),
    [active, expand] = useState(0),
    [memo, edit] = useState(data.memo[i] || ""),
    [pin, update] = useState(data.pinned.includes(i));
  function flip(j) {
    let next = read.includes(j) ? read.filter((x) => x !== j) : [...read, j];
    data.readings[i] = next;
    save();
    setRead(next);
    if (next.length === 3) burst();
  }
  function togglePin() {
    data.pinned = pin
      ? data.pinned.filter((x) => x !== i)
      : [...data.pinned, i];
    update(!pin);
    save();
  }
  return (
    <>
      <PageHead
        kind="course"
        i={i}
        title={courses[i]}
        eyebrow="Курс · 5 семестр"
        info={teacher[i] + "  ·  " + (i === 5 ? "2 кредити" : "5 кредитів")}
      />
      <div className="details-layout">
        <div className="stack">
          <section className="panel chapter-list">
            <div className="bar">
              <h2>Матеріали курсу</h2>
              <span className="tag">{read.length} із 3 прочитано</span>
            </div>
            <Progress value={read.length} max={3} />
            {lessons.map(([title, body], j) => (
              <div
                className={"chapter " + (j === active ? "revealed" : "")}
                key={j}
              >
                <button
                  aria-expanded={active === j}
                  onClick={() => expand(active === j ? -1 : j)}
                >
                  <span
                    className={"unit " + (read.includes(j) ? "complete" : "")}
                  >
                    {read.includes(j) ? "✓" : "0" + (j + 1)}
                  </span>
                  <span className="grow">{title}</span>
                  <Icon k="right" />
                </button>
                {active === j && (
                  <div className="inset">
                    <p>{body}</p>
                    <div className="bar wrapline">
                      <button
                        className="pad"
                        aria-pressed={read.includes(j)}
                        onClick={() => flip(j)}
                      >
                        {read.includes(j)
                          ? "✓ Прочитано"
                          : "Позначити прочитаним"}
                      </button>
                      <button
                        className="link"
                        onClick={() =>
                          downloadFile(
                            "topic-" + (j + 1) + ".txt",
                            title + "\n" + body,
                          )
                        }
                      >
                        <Icon k="file" size={17} />
                        Завантажити
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </section>
          <section className="panel stack">
            <div className="bar">
              <h2>Мої нотатки</h2>
              <small>{memo.length} / 3000</small>
            </div>
            <textarea
              aria-label="Нотатки до курсу"
              value={memo}
              maxLength={3000}
              onChange={(e) => {
                data.memo[i] = e.target.value;
                edit(e.target.value);
                save();
              }}
              placeholder="Запишіть головне з теми або питання до викладача…"
            />
            <small>Автозбереження на цьому пристрої</small>
          </section>
        </div>
        <aside className="stack">
          <section className="panel course-work">
            <div className="bar wrapline">
              <h2>Завдання курсу</h2>
              <button className="link" onClick={later(() => go(1, 1))}>
                <Icon k="kanban" size={16} /> Планер
              </button>
            </div>
            <small>Здано {courseTasks[i].filter(done).length} із {courseTasks[i].length}</small>
            {courseTasks[i].map(t => (
              <div className="course-job" key={t} data-job={t}>
                <button className="line" onClick={later(() => assignment(t))}>
                  <span className="grow">
                    {tasks[t]}
                    <small><StateMark index={planStatus(t)} />
                      {done(t) ? "Здано" : lanes[planStatus(t)]} · {fmt(due[t], {day:"numeric",month:"short"})}, 23:59
                    </small>
                  </span>
                  <Icon k="right" size={15} />
                </button>
                <div className="course-actions">
                  <button className="primary" onClick={later(() => assignment(t))}>
                    <Icon k="file" size={15}/> У вкладці
                  </button>
                  <button className="pad course-split" aria-pressed={side === t}
                    onClick={() => beside(side === t ? null : t)}>
                    <Icon k="split" size={16}/> {side === t ? "Згорнути" : "Поруч"}
                  </button>
                </div>
              </div>
            ))}
          </section>
          <section className="panel">
            <h2>Оцінка</h2>
            <PageLink
              icon="star"
              title={grades[i] + " / 20"}
              sub={"Оцінка · " + topics[i]}
              act={() => gradeInfo(i)}
            />
            <button
              className="link to-chart"
              onClick={later(() => courseGrades(i))}
            >
              Динаміка оцінок <Icon k="arrow" size={16} />
            </button>
          </section>
          <section className="panel stack">
            <button
              className="primary pin-course"
              onClick={togglePin}
              aria-pressed={pin}
            >
              <Icon k="star" fill={pin} />
              {pin ? "Відкріпити курс" : "Закріпити курс"}
            </button>
            <button className="pad" onClick={() => startFocus(i)}>
              <Icon k="focus" />
              Фокус-таймер
            </button>
          </section>
        </aside>
      </div>
    </>
  );
}
function startFocus(i) {
  if (!clockState.active) clockState.task = i;
  focusBox();
}
function TaskPage({ i, onSent }) {
  const [revision, bump] = useState(0),
    [value, set] = useState(data.drafts[i] || ""),
    [file, attach] = useState(data.attachments[i] || ""),
    [checked, mark] = useState(data.checks[i] || []),
    [submitted, send] = useState(data.sent[i]),
    [drag, highlight] = useState(false),
    [preview, show] = useState(false);
  function update(name) {
    data.attachments[i] = name;
    attach(name);
    save();
  }
  function check(j) {
    let list = checked.includes(j)
      ? checked.filter((k) => k !== j)
      : [...checked, j];
    mark(list);
    data.checks[i] = list;
    save();
  }
  function submit(e) {
    e.preventDefault();
    if (!value.trim() && !file) return;
    const pane = e.currentTarget.closest(".work-pane");
    const work = { text: value.trim(), file };
    data.sent[i] = work;
    data.planning.status[i] = 2;
    delete data.attachments[i];
    delete data.drafts[i];
    save();
    send(work);
    onSent();
    burst();
    setTimeout(
      () =>
        pane
          ?.querySelector(".sent-work")
          ?.scrollIntoView?.({ block: "nearest" }),
      60,
    );
  }
  return (
    <>
      <PageHead
        kind="assignment"
        i={i}
        eyebrow={submitted ? "Завдання · здано" : "Завдання · " + deadline(i)}
        title={tasks[i]}
        info={courses[subjectOf(i)]}
      />
      <div className="details-layout">
        <div className="stack">
          <section className="panel stack">
            <div className="bar">
              <h2>Умова</h2>
              <button
                className="link"
                onClick={() => downloadFile("task.txt", desc[i])}
              >
                <Icon k="file" />
                Завантажити
              </button>
            </div>
            <p>{desc[i]}</p>
          </section>
          {submitted ? (
            <section className="panel stack sent-work">
              <div className="bar">
                <h2>Здано</h2>
                <span className="tag good">Очікує оцінки</span>
              </div>
              <p className="break">{submitted.text}</p>
              {submitted.file && (
                <span className="break">Файл · {submitted.file}</span>
              )}
              <button className="pad" onClick={later(() => course(subjectOf(i)))}>
                До курсу
              </button>
            </section>
          ) : (
            <form onSubmit={submit} className="stack panel response">
              <div className="bar">
                <h2>Моя відповідь</h2>
                <button
                  type="button"
                  className="link"
                  onClick={() => show(!preview)}
                >
                  {preview ? "Редагувати" : "Переглянути"}
                </button>
              </div>
              {preview ? (
                <p className="preview break">{value || "Тексту ще немає"}</p>
              ) : (
                <textarea
                  aria-label="Відповідь"
                  rows={6}
                  maxLength={4000}
                  placeholder="Напишіть відповідь…"
                  value={value}
                  onChange={(e) => {
                    data.drafts[i] = e.target.value;
                    set(e.target.value);
                    save();
                  }}
                />
              )}
              <div className="bar">
                <small>{value ? "Чернетку збережено" : "Автозбереження"}</small>
                <small>{value.length} / 4000</small>
              </div>
              {file ? (
                <div className="file-row row">
                  <Icon k="file" />
                  <span className="grow">{file}</span>
                  <button
                    aria-label="Видалити файл"
                    type="button"
                    onClick={() => update("")}
                  >
                    <Icon k="close" />
                  </button>
                </div>
              ) : (
                <label
                  className={"drop " + (drag ? "drag" : "")}
                  onDragOver={(e) => {
                    e.preventDefault();
                    highlight(true);
                  }}
                  onDragLeave={() => highlight(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    highlight(false);
                    if (e.dataTransfer.files[0])
                      update(e.dataTransfer.files[0].name);
                  }}
                >
                  <Icon k="file" />
                  Перетягніть файл або виберіть його
                  <input
                    type="file"
                    onChange={(e) => {
                      if (e.target.files[0]) update(e.target.files[0].name);
                    }}
                  />
                </label>
              )}
              <small>Демо · зберігається текст і лише назва файлу.</small>
              <button
                type="submit"
                className="primary"
                disabled={!value.trim() && !file}
              >
                Здати роботу <Icon k="arrow" />
              </button>
            </form>
          )}
        </div>
        <aside className="stack">
          <section className="panel stack">
            <div className="row">
              <span className="tile soft-icon">
                <Icon k="clock" />
              </span>
              <div>
                <small>Кінцевий термін</small>
                <b>{fmt(due[i])}, 23:59</b>
              </div>
            </div>
            <button
              className="plan-inline"
              onClick={() =>
                box(
                  "Запланувати роботу",
                  <PlanEditor
                    i={i}
                    commit={(index, v) => {
                      data.planning.status[index] = v.status;
                      data.planning.days[index] = v.day;
                      save();
                      onSent();
                      bump((x) => x + 1);
                    }}
                  />,
                )
              }
            >
              <StateMark index={planStatus(i)} />
              <span className="grow">
                {done(i) ? "Здано" : lanes[planStatus(i)]}
                <small>План · {fmt(data.planning.days[i])}</small>
              </span>
              <Icon k="edit" size={17} />
            </button>
            <button className="pad" onClick={() => startFocus(i)}>
              <Icon k="focus" />
              Фокус-таймер
            </button>
          </section>
          <section className="panel checklist">
            <div className="bar">
              <h2>План роботи</h2>
              <b>{checked.length}/3</b>
            </div>
            <Progress value={checked.length} max={3} />
            {prompts[i].map((p, j) => (
              <label key={j}>
                <input
                  className="check"
                  type="checkbox"
                  checked={checked.includes(j)}
                  onChange={() => check(j)}
                />
                <span>{p}</span>
              </label>
            ))}
          </section>
        </aside>
      </div>
    </>
  );
}

const program = [
  [
    "Варшава",
    "1 семестр",
    "Англійська B2",
    "Навчання за обміном",
    "Підготуйте перелік дисциплін, які хочете вивчити, та опишіть, як вони доповнять вашу програму.",
  ],
  [
    "Онлайн",
    "8 тижнів",
    "Основи React",
    "Проєкт у команді",
    "Розкажіть про свій навчальний проєкт і про те, що хочете опанувати разом із ментором.",
  ],
  [
    "Харків",
    "4 зустрічі",
    "Робота з людьми",
    "Екскурсії кампусом",
    "Виберіть два місця в університеті, які ви показали б першокурсникам.",
  ],
  [
    "Онлайн",
    "2 рази на тиждень",
    "Основи Python",
    "Аналіз міських даних",
    "Запропонуйте запитання, на яке можна відповісти за допомогою відкритих даних.",
  ],
  [
    "Прага",
    "2 тижні",
    "Для бакалаврів",
    "Цифрова культура",
    "Опишіть тему, яку хотіли б дослідити разом зі студентами з інших країн.",
  ],
  [
    "Харків",
    "Гнучкий графік",
    "Уважність до деталей",
    "Архів бібліотеки",
    "Розкажіть, які університетські видання вам було б цікаво оцифрувати.",
  ],
];
function OpportunityPage({ i }) {
  const o = all()[i],
    own = isOwnOffer(i),
    canModerate = opp === 4 && o.status === "На розгляді" && (demoOtherMod || !own),
    unavail = !own && !canModerate ? oppUnavailableReason(o) : "",
    info = program[i] || o.facts,
    existingApp = normalizeApp(data.apps[i]),
    hasActiveApp = !!existingApp && existingApp.status !== "withdrawn",
    [saved, setSaved] = useState(data.fav.includes(i)),
    [state, stage] = useState(hasActiveApp ? 2 : 0),
    draft = typeof data.letters[i] === "object" && data.letters[i]
      ? data.letters[i]
      : { motivation: data.letters[i] || "", brief: "", contact: "" },
    [letter, write] = useState(draft.motivation || ""),
    [brief, writeBrief] = useState(draft.brief || ""),
    [contact, writeContact] = useState(draft.contact || ""),
    [formError, setFormError] = useState(""),
    [tab, pick] = useState(0);

  function saveDraft(next) {
    data.letters[i] = {
      motivation: next.motivation ?? letter,
      brief: next.brief ?? brief,
      contact: next.contact ?? contact,
    };
    save();
  }
  function favorite() {
    if (own) return;
    data.fav = saved ? data.fav.filter((k) => k !== i) : [...data.fav, i];
    save();
    setSaved(!saved);
    toast(saved ? "Вилучено з обраного" : "Збережено в обраному");
  }
  function submit(e) {
    e.preventDefault();
    setFormError("");
    if (!canAcceptApps(o) || own) return;
    if ((existingApp?.withdrawCount || 0) >= 3) {
      setFormError("Досягнуто ліміту відкликань для цієї можливості (3 рази).");
      return;
    }
    if (!isValidContact(contact)) {
      const msg = "Невірний формат контактних даних (введіть @telegram, +380... або email)";
      setFormError(msg);
      toast(msg);
      return;
    }
    if (!brief.trim() || !letter.trim()) {
      const msg = "Заповніть короткий опис про себе та мотивацію.";
      setFormError(msg);
      toast(msg);
      return;
    }
    data.apps[i] = {
      motivation: letter.trim(),
      brief: brief.trim(),
      contact: contact.trim() || currentUser.email,
      email: currentUser.email,
      name: currentUser.name,
      sentAt: nowStamp(),
      status: "sent",
      ownerComment: "",
      withdrawCount: existingApp?.withdrawCount || 0,
    };
    delete data.letters[i];
    save();
    pushNotification("Заявку надіслано", o.t, i);
    stage(2);
    burst();
    toast("Заявку надіслано!");
  }
  function apply() {
    stage(1);
    setTimeout(() => {
      let field = $(".application textarea");
      field?.focus({ preventScroll: true });
      field?.scrollIntoView?.({ block: "center" });
    }, 80);
  }
  if (unavail) {
    return (
      <>
        <PageHead
          kind="opportunity"
          title={o.t}
          info={unavail}
          eyebrow={o.type}
          i={i}
        />
        <div className="details-layout opportunities">
          <div className="stack">
            <section className="panel stack">
              <h2>{unavail}</h2>
              <p>
                {o.status === "Відхилено"
                  ? "Ця можливість більше недоступна для перегляду."
                  : "Ця можливість тимчасово недоступна для перегляду, оскільки перебуває на перевірці або доопрацюванні."}
              </p>
              <button className="pad" onClick={later(() => go(3))}>
                Повернутися до каталогу
              </button>
            </section>
          </div>
          <aside className="stack application">
            <section className="panel stack">
              {saved && (
                <button
                  className="pad fav-program"
                  aria-pressed={saved}
                  onClick={favorite}
                >
                  <Icon k="save" fill={saved} />
                  Прибрати з обраного
                </button>
              )}
            </section>
          </aside>
        </div>
      </>
    );
  }
  const recruiting = canAcceptApps(o);
  const canEdit = own && ["Чернетка", "Потребує правок", "Опубліковано"].includes(o.status);
  const canSubmitReview =
    own &&
    (o.status === "Чернетка" ||
      (o.status === "Потребує правок" && !!o.editedAfterChanges));
  const canDelete = own && o.status === "Чернетка";
  const activeApplicantsCount = own
    ? (o.applicants || []).filter((a) => a.status !== "withdrawn").length
    : 0;
  return (
    <>
      <PageHead
        kind="opportunity"
        title={o.t}
        info={o.org}
        eyebrow={o.type}
        i={i}
      />
      <div className="details-layout opportunities">
        <div className="stack">
          <section className="panel stack">
            <h2>Про можливість</h2>
            <div className="ot-meta">
              {o.status && (
                <span className={oppStatusTone(o.status)}>{o.status}</span>
              )}
              <span>Фаза · {phaseLabel(o.phase)}</span>
              {recruiting ? (
                <span className="ot-status-ok">Набір відкрито</span>
              ) : (
                <b>Набір закрито</b>
              )}
              <em>{paymentLabel(o)}</em>
            </div>
            <div className="ot-tags">
              {(o.tags || []).map((id) => (
                <button
                  key={id}
                  className={"ot-chip ot" + id[0]}
                  onClick={later(() => browseFacet(id))}
                >
                  {facetLabel(id)}
                </button>
              ))}
            </div>
            <p className="break">{o.info}</p>
            {info && (
              <>
                <div className="program-facts">
                  {["globe", "clock", "cap"].map((k, j) => (
                    <div key={j}>
                      <Icon k={k} />
                      <small>
                        {["Локація", "Тривалість або графік", "Участь"][j]}
                      </small>
                      <strong>{info[j]}</strong>
                    </div>
                  ))}
                </div>
                <div className="tabs">
                  {["Як підготуватися", "Етапи відбору"].map((label, j) => (
                    <button
                      key={j}
                      className={tab === j ? "active" : ""}
                      onClick={() => pick(j)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {tab === 0 ? (
                  <div key="info" className="program-copy">
                    <h3>{info[3]}</h3>
                    <p>{info[4]}</p>
                  </div>
                ) : (
                  <ol key="stages" className="steps">
                    {[
                      "Коротка заявка",
                      "Розгляд організатором",
                      "Відповідь у «Мої заявки»",
                    ].map((s, j) => (
                      <li
                        className={j === 0 && state === 2 ? "passed" : ""}
                        key={j}
                      >
                        {s}
                      </li>
                    ))}
                  </ol>
                )}
              </>
            )}
          </section>
          {info && !own && !canModerate && (
            <section className="panel">
              <h2>Ще можливості</h2>
              {[1, 2].map((offset) => {
                let j = (i + offset) % publicOffers.length;
                return (
                  <PageLink
                    key={j}
                    icon={offset === 1 ? "globe" : "compass"}
                    title={publicOffers[j].t}
                    sub={publicOffers[j].type}
                    act={() => offer(j)}
                  />
                );
              })}
            </section>
          )}
        </div>
        <aside className="stack application">
          <section className="panel stack">
            {canModerate ? (
              <>
                <h2>Модерація</h2>
                <strong>{o.status}</strong>
                <small>
                  Подано: {fmtStamp(o.submittedAt || o.updatedAt)} · {o.ownerName || o.org} · {o.contact || o.ownerEmail || ""}
                </small>
                <button
                  className="primary approve"
                  onClick={later(() => review(i, "approve"))}
                >
                  Схвалити
                </button>
                <button
                  className="pad request-changes"
                  onClick={() => requestChanges(i)}
                >
                  Повернути на доопрацювання
                </button>
                <button className="pad reject-opp" onClick={() => reject(i)}>
                  Відхилити
                </button>
              </>
            ) : own ? (
              <>
                <h2>Управління можливістю</h2>
                <div className="ot-meta">
                  <span className={oppStatusTone(o.status)}>{o.status}</span>
                </div>
                {o.reason && (
                  <div
                    className={
                      "ot-callout " +
                      (o.status === "Відхилено" ? "is-bad" : "is-warn")
                    }
                  >
                    <small>Коментар модератора</small>
                    <span className="break">{o.reason}</span>
                  </div>
                )}
                <button
                  className="pad edit-opp"
                  disabled={!canEdit}
                  onClick={() => editOpportunity(i)}
                >
                  Редагувати
                </button>
                {(o.status === "Чернетка" || o.status === "Потребує правок") && (
                  <>
                    <button
                      className="primary submit-review"
                      disabled={!canSubmitReview}
                      onClick={() => submitForReview(i)}
                    >
                      Надіслати на модерацію
                    </button>
                    {o.status === "Потребує правок" && !o.editedAfterChanges && (
                      <small>Внесіть зміни перед повторним надсиланням.</small>
                    )}
                  </>
                )}
                <button
                  className="pad delete-draft"
                  disabled={!canDelete}
                  onClick={() => deleteDraft(i)}
                >
                  Видалити
                </button>
                {o.status === "Опубліковано" && (
                  <label className="tile-check">
                    <input
                      type="checkbox"
                      className="hide-opp"
                      checked={!!o.hidden}
                      onChange={() => toggleHiddenOffer(i)}
                    />
                    <span>Сховати з каталогу</span>
                  </label>
                )}
                <button className="pad" onClick={() => people(i)}>
                  Відгуки · {activeApplicantsCount}
                </button>
                {canEdit && (
                  <details className="opt-cover">
                    <summary>Оформлення</summary>
                    <button className="link" onClick={() => editBanner(i)}>
                      Налаштувати обкладинку
                    </button>
                  </details>
                )}
              </>
            ) : (
              <>
                <button
                  className="pad fav-program"
                  aria-pressed={saved}
                  onClick={favorite}
                >
                  <Icon k="save" fill={saved} />
                  {saved ? "Збережено" : "Зберегти"}
                </button>
                {hasActiveApp ? (
                  <div className="stack confirmed">
                    <span
                      className={
                        "tag " +
                        (existingApp.status === "accepted"
                          ? "good"
                          : existingApp.status === "rejected"
                            ? "urgent"
                            : "")
                      }
                    >
                      {appStatuses[existingApp.status] || "Надіслано"}
                    </span>
                    <h2>Заявку подано</h2>
                    <small>
                      {fmtStamp(existingApp.sentAt)} · Контакт: {existingApp.contact}
                    </small>
                    {existingApp.brief && (
                      <p className="break">{existingApp.brief}</p>
                    )}
                    <p className="break">{existingApp.motivation}</p>
                    {existingApp.ownerComment && (
                      <div className="ot-callout">
                        <small>Коментар організатора</small>
                        <span className="break">{existingApp.ownerComment}</span>
                      </div>
                    )}
                    {["sent", "under_review"].includes(existingApp.status) && (
                      <button
                        className="pad withdraw-btn"
                        onClick={() => confirmWithdrawApp(i)}
                      >
                        Відкликати заявку
                      </button>
                    )}
                    <button className="pad" onClick={later(() => go(3, 2))}>
                      Мої заявки
                    </button>
                  </div>
                ) : !recruiting ? (
                  <div className="stack">
                    <h2>Набір закрито</h2>
                    <p>Організатор наразі не приймає нові заявки.</p>
                    <button className="pad" onClick={later(() => go(3))}>
                      Інші можливості
                    </button>
                  </div>
                ) : (existingApp?.withdrawCount || 0) >= 3 ? (
                  <div className="stack">
                    <h2>Повторне подання недоступне</h2>
                    <p>Ви відкликали заявку на цю можливість максимальну кількість разів (3).</p>
                  </div>
                ) : state === 0 ? (
                  <>
                    <h2>Хочете долучитися?</h2>
                    <p>Коротко розкажіть про себе та чому обрали цю можливість.</p>
                    <button className="primary apply" onClick={apply}>
                      Відгукнутися на можливість <Icon k="arrow" />
                    </button>
                  </>
                ) : (
                  <form className="stack" noValidate onSubmit={submit}>
                    <h2>Моя заявка</h2>
                    <small>
                      {currentUser.name} · {currentUser.email}
                    </small>
                    <label>
                      <span>Контактні дані</span>
                      <input
                        name="contact"
                        value={contact}
                        placeholder={currentUser.email}
                        onChange={(e) => {
                          writeContact(e.target.value);
                          saveDraft({ contact: e.target.value });
                        }}
                      />
                    </label>
                    <small>Telegram (@username), +380... або email (за замовчуванням — корпоративна пошта)</small>
                    <label>
                      <span>Коротко про себе</span>
                      <textarea
                        name="brief"
                        rows={3}
                        maxLength={600}
                        value={brief}
                        placeholder="Курс, навички або досвід"
                        onChange={(e) => {
                          writeBrief(e.target.value);
                          saveDraft({ brief: e.target.value });
                        }}
                      />
                    </label>
                    <label>
                      <span>Мотивація</span>
                      <textarea
                        name="motivation"
                        rows={5}
                        maxLength={1200}
                        value={letter}
                        placeholder="Чому це цікаво саме вам?"
                        onChange={(e) => {
                          write(e.target.value);
                          saveDraft({ motivation: e.target.value });
                        }}
                      />
                    </label>
                    {formError && (
                      <small role="alert" className="banner-error">
                        {formError}
                      </small>
                    )}
                    <small>{letter.length}/1200</small>
                    <button type="submit" className="primary">
                      Надіслати відгук
                    </button>
                    <button
                      type="button"
                      className="link"
                      onClick={() => stage(0)}
                    >
                      Згорнути чернетку
                    </button>
                  </form>
                )}
              </>
            )}
          </section>
          <section className="panel stack ot-info-panel">
            <h3>Організатор і деталі</h3>
            <div className="ot-owner-card">
              <span className="ot-owner-avatar" aria-hidden="true">
                {(o.ownerName || o.org).trim().slice(0, 1)}
              </span>
              <div className="ot-owner-copy">
                <b>{o.ownerName || o.org}</b>
                <small>{o.contact || o.ownerEmail || currentUser.email}</small>
              </div>
            </div>
            <div className="ot-date-grid">
              <div>
                <span>
                  <Icon k="cal" size={14} />
                  <span>Створено</span>
                </span>
                <b>{fmtStamp(o.createdAt)}</b>
              </div>
              <div>
                <span>
                  <Icon k="clock" size={14} />
                  <span>Оновлено</span>
                </span>
                <b>{fmtStamp(o.updatedAt)}</b>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
function SplitGrip() {
  const [stacked, stack] = useState(innerWidth <= 900);
  const [ratio, setRatio] = useState(data.splitRatio ?? 50);
  const pointer = useRef(null), grip = useRef(null);
  useEffect(() => {
    const resize = () => stack(innerWidth <= 900);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  function apply(value, persist) {
    const next = Math.max(32, Math.min(68, Math.round(value)));
    grip.current.parentElement.style.setProperty("--split", next + "%");
    setRatio(next);
    if (persist) {
      data.splitRatio = next;
      save();
    }
  }
  function resize(e, finish) {
    if (e.pointerId !== pointer.current) return;
    const rect = grip.current.parentElement.getBoundingClientRect();
    const distance = stacked ? e.clientY - rect.top : e.clientX - rect.left;
    const length = stacked ? rect.height : rect.width;
    if (length) apply(distance * 100 / length, finish);
    if (finish) pointer.current = null;
  }
  return <div role="separator" ref={grip} tabIndex={0} className="split-grip"
    aria-label="Розмір панелей" aria-valuemin={32} aria-valuemax={68}
    aria-valuenow={ratio} aria-orientation={stacked ? "horizontal" : "vertical"}
    title="Потягніть для зміни розміру · Подвійний клік — порівну"
    onPointerDown={e => {
      if (e.button !== 0) return;
      e.preventDefault();
      pointer.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onPointerMove={e => resize(e,false)}
    onPointerUp={e => resize(e,true)}
    onLostPointerCapture={() => {
      if (pointer.current !== null) apply(data.splitRatio ?? 50,false);
      pointer.current = null;
    }}
    onDoubleClick={() => apply(50,true)}
    onKeyDown={e => {
      const keys = {ArrowLeft:ratio-2,ArrowUp:ratio-2,ArrowRight:ratio+2,ArrowDown:ratio+2,Home:32,End:68,Enter:50};
      if (!Object.hasOwn(keys,e.key)) return;
      e.preventDefault();
      apply(keys[e.key],true);
    }}>
    <span>{ratio}%</span>
  </div>
}
function OpenWork({ i, courseId }) {
  const [tabs, update] = useState(data.openTasks),
    [side, setSide] = useState(detail?.side ?? null);
  const inCourse = courseId !== undefined;
  const currentCourse = courseId ?? (i !== undefined ? subjectOf(i) : null);
  const [, refreshStatus] = useState(0);
  function beside(n) {
    if (n !== null && !tabs.includes(n)) {
      data.openTasks = [...tabs, n];
      update(data.openTasks);
      save();
    }
    if (inCourse && n !== null) {
      requestAnimationFrame(() => document.querySelector(".work-strip")?.scrollIntoView?.({block:"nearest"}));
    }
    detail.side = n;
    remember();
    setSide(n);
  }
  const rail = useRef(null);
  useLayoutEffect(() => {
    const node = rail.current?.querySelector(".current") || rail.current?.querySelector(".secondary");
    if (node) rail.current.scrollLeft = Math.max(0, node.offsetLeft - 15);
  }, [i, side]);
  function select(n) {
    if (i === undefined) {
      if (inCourse && side !== null && n !== side) return beside(n);
      return assignment(n);
    }
    if (i === n) return;
    const partner = side === n ? i : side;
    detail = { kind: "assignment", i: n, side: data.openTasks.includes(partner) ? partner : null };
    visit("assignment/" + (n + 1), !!history.state?.up, true);
  }
  const moving = useRef(null);
  const [dragging, dragTab] = useState(null);
  const [over, highlightTab] = useState(null);
  function beginTab(n) {
    moving.current = n;
    dragTab(n);
  }
  function endTab() {
    moving.current = null;
    dragTab(null);
    highlightTab(null);
  }
  function moveTab(n, target) {
    if (n === target || !tabs.includes(target)) return;
    const next = tabs.filter(t => t !== n);
    next.splice(tabs.indexOf(target), 0, n);
    data.openTasks = next;
    update(next);
    save();
    requestAnimationFrame(() => rail.current?.querySelector('[data-tab="' + n + '"]')?.scrollIntoView?.({block:"nearest",inline:"nearest"}));
  }
  function dropTab(target) {
    const n = moving.current;
    endTab();
    if (n === null || target == null) return;
    if (target === "right") {
      if (n === i && side !== null) select(side);
      else if (n !== i) beside(n);
    } else if (target === "left") {
      if (inCourse) showDetail("assignment", n, side !== n ? side : null);
      else select(n);
    } else moveTab(n, target);
  }
  function tabTarget(e) {
    const el = document.elementFromPoint?.(e.clientX,e.clientY)?.closest("[data-tab],[data-pane]");
    if (!el) return null;
    if (el.dataset.tab !== undefined) {
      const rect = rail.current.getBoundingClientRect();
      if (e.clientX > rect.right - 28) rail.current.scrollLeft += 24;
      if (e.clientX < rect.left + 28) rail.current.scrollLeft -= 24;
      return Number(el.dataset.tab);
    }
    if (side === null && e.clientX > el.getBoundingClientRect().left + el.clientWidth / 2) return "right";
    return el.dataset.pane;
  }
  function targetEvents() {
    return {
      onDragOverCapture(e) {
        if (moving.current === null) return;
        e.preventDefault();
        e.stopPropagation();
        highlightTab(tabTarget(e));
      },
      onDropCapture(e) {
        if (moving.current === null) return;
        e.preventDefault();
        e.stopPropagation();
        dropTab(tabTarget(e));
      }
    };
  }
  function dismiss(n) {
    const rest = tabs.filter((t) => n !== t);
    data.openTasks = rest;
    save();
    if (n === i) {
      if (side !== null) {
        setTimeout(() => select(side), 0);
        return;
      }
      setTimeout(
        () =>
          rest.length
            ? select(rest[Math.max(0, tabs.indexOf(n) - 1)])
            : go(1, 1),
        0,
      );
      return;
    }
    if (n === side) beside(null);
    update(rest);
  }
  function chooser(split) {
    box(
      split ? "Відкрити поруч" : "Нова вкладка",
      <div className="task-picker">
        {split && !inCourse && (
          <button className="line pair-course" onClick={later(() => showDetail("course", subjectOf(i), i))}>
            <Icon k="book" />
            <span className="grow">Матеріали курсу<small>{courses[subjectOf(i)]}</small></span>
            <Icon k="split" />
          </button>
        )}
        {taskIds
          .filter((n) => n !== i && (split || !tabs.includes(n)))
          .sort((a,b) => Number(subjectOf(b) === currentCourse) - Number(subjectOf(a) === currentCourse))
          .map((n) => (
            <button
              key={n}
              className="line"
              data-pick={n}
              onClick={later(() => {
                if (!split) return inCourse ? assignment(n) : select(n);
                beside(n);
              })}
            >
              <Icon k={symbols[subjectOf(n)]} />
              <span className="grow">
                {tasks[n]}
                <small>
                  {courses[subjectOf(n)]} ·{" "}
                  {done(n)
                    ? "Здано"
                    : data.drafts[n]
                      ? "Чернетка"
                      : deadline(n)}
                </small>
              </span>
              <Icon k="arrow" />
            </button>
          ))}
      </div>,
    );
  }
  if (!inCourse && i === undefined && !tabs.length) return null;
  return (
    <>
      <div className="work-strip">
        {(inCourse || i !== undefined) && (
            <button className="material-tab" aria-pressed={inCourse}
              title={courses[currentCourse]}
              onClick={later(() => inCourse ? beside(null) : course(currentCourse))}>
              <Icon k="book" size={17} /> Курс
            </button>
          )}
        <div className="desk-options" ref={rail} {...targetEvents()}>
          {tabs.map((n) => (
            <div
              key={n}
              data-tab={n}
              draggable
              onDragStart={e => {
                if (e.target.closest(".tab-handle")) { e.preventDefault(); return; }
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("application/x-universe-tab", String(n));
                beginTab(n);
              }}
              onDragEnd={endTab}
              className={
                "work-tab " + (dragging === n ? "drag-tab " : "") + (over === n ? "over-tab " : "") +
                (n === i ? "current" : n === side ? "secondary" : "")
              }
            >
              <button className="tab-handle" title="Перетягнути вкладку · Стрілки для зміни порядку"
                aria-label={"Перемістити вкладку · " + tasks[n]}
                draggable={false}
                onPointerDown={e => {
                  if (e.button !== 0) return;
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  beginTab(n);
                }}
                onPointerMove={e => {
                  if (moving.current === n && e.currentTarget.hasPointerCapture(e.pointerId))
                    highlightTab(tabTarget(e));
                }}
                onPointerUp={e => { if (moving.current === n) dropTab(tabTarget(e)); }}
                onPointerCancel={endTab}
                onKeyDown={e => {
                  if (!["ArrowRight","ArrowLeft"].includes(e.key)) return;
                  e.preventDefault();
                  moveTab(n,tabs[tabs.indexOf(n)+(e.key==="ArrowRight"?1:-1)]);
                }}>
                <Icon k="grip" size={15} />
              </button>
              <button
                className="select-task"
                aria-pressed={n === i || n === side}
                title={tasks[n]}
                onClick={later(() => select(n))}
              >
                <Icon k={symbols[subjectOf(n)]} size={16} />
                <span>{tasks[n]}</span>
              </button>
              <button
                aria-label={"Закрити · " + tasks[n]}
                className="close-task"
                onClick={() => dismiss(n)}
              >
                <Icon k="close" size={15} />
              </button>
            </div>
          ))}
        </div>
        {inCourse && side === null && !tabs.includes(nextWork(courseId)) && (
          <button className="quick-work" onClick={later(() => assignment(nextWork(courseId)))}>
            <Icon k="file" size={16} /> Завдання
          </button>
        )}
        {tabs.length < taskIds.length && (
          <button className="new-task-tab" onClick={() => chooser(false)}>
            ＋ Вкладка
          </button>
        )}
        {(inCourse || i !== undefined) && (
          <button
            className="split-task"
            aria-pressed={side !== null}
            onClick={() => (side !== null ? beside(null) : chooser(true))}
          >
            <Icon k="split" size={17} />
            {side !== null ? "Згорнути" : "Split · Поруч"}
          </button>
        )}
      </div>
      {(inCourse || i !== undefined) && (
        <div className={side !== null ? "work-panes dual" : "work-panes"}
          style={{"--split": (data.splitRatio ?? 50) + "%"}} {...targetEvents()}
          data-drop={over === "left" || over === "right" ? over : undefined}>
          {inCourse && (
            <article className="work-pane course-pane" key="course" data-pane="left">
              <CoursePage i={courseId} side={side} beside={beside} />
            </article>
          )}
          {[i ?? null, side]
            .filter((n) => n !== null)
            .map((n) => (
              <article key={n} className="work-pane" data-pane={n === side ? "right" : "left"}>
                <TaskPage i={n} onSent={() => refreshStatus(v => v + 1)} />
              </article>
            ))}
          {side !== null && <SplitGrip />}
        </div>
      )}
    </>
  );
}
function DetailView() {
  const { kind, i } = detail;
  useLayoutEffect(() => {
    document.querySelector(".folio h1")?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="detail-screen">
      {kind === "course" ? (
        <OpenWork courseId={i} />
      ) : kind === "assignment" ? (
        <OpenWork i={i} />
      ) : (
        <OpportunityPage i={i} />
      )}
    </div>
  );
}

