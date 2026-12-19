// Illustrative weather, computed locally. No geolocation or remote API.
const weatherCities = ["Харків", "Київ", "Львів", "Одеса", "Дніпро", "Полтава"];
const weatherKinds = ["Ясно", "Мінлива хмарність", "Хмарно", "Дощ", "Сніг"];
function WeatherGlyph({ code, night = false }) {
  return (
    <svg className="wx-art" viewBox="0 0 100 90" aria-hidden="true">
      {code < 2 &&
        (night ? (
          <path fill="#fff3c5" d="M61 4a27 27 0 1 0 25 39A30 30 0 0 1 61 4" />
        ) : (
          <g transform={code === 0 ? "translate(50 42)" : "translate(63 33)"}>
            <g
              className="wx-rays"
              stroke="#ffda72"
              strokeWidth="4"
              strokeLinecap="round"
            >
              {Array.from({ length: 12 }, (_, i) => (
                <path
                  key={i}
                  d="M0 -28v-7"
                  transform={"rotate(" + 30 * i + ")"}
                />
              ))}
            </g>
            <circle r="21" fill="#ffca4b" />
          </g>
        ))}
      {code > 0 && (
        <g className="wx-cloud">
          <path
            fill="#c1d5f5"
            d="M24 66a15 15 0 0 1-2-30a24 24 0 0 1 45 4a13 13 0 1 1 5 26Z"
          />
          <path
            fill="#f2f8ff"
            d="M22 62a13 13 0 1 1 5-25a20 20 0 0 1 38 4a11 11 0 1 1 5 21Z"
          />
        </g>
      )}
      {code >= 3 &&
        [25, 40, 55, 70].map((x, i) => (
          <path
            className="wx-drop"
            key={i}
            style={{ animationDelay: -i * 0.38 + "s" }}
            transform={"translate(" + x + " 70)"}
            d={code === 3 ? "M1 0l-4 7" : "M-3 3h6M0 0v6"}
            stroke={code === 3 ? "#7bd6ff" : "white"}
            strokeLinecap="round"
            strokeWidth="3"
          />
        ))}
    </svg>
  );
}
function WeatherWidget({ id, cfg }) {
  const [now, tick] = useState(() => new Date()),
    [picked, select] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);
  const city = cfg.city || 0,
    forecast = id === "forecast",
    fahrenheit = cfg.unit === "F";
  const count = forecast ? (cfg.mode === 1 ? 3 : 7) : 6;
  const unit = fahrenheit ? "°F" : "°C",
    temp = (n) => Math.round(fahrenheit ? n * 1.8 + 32 : n) + "°";
  function sample(n) {
    const d = new Date(now);
    if (forecast) d.setDate(d.getDate() + n);
    else d.setHours(d.getHours() + n * 2);
    const h = d.getHours(),
      month = d.getMonth(),
      key = d.getDate() + city * 3 + month * 2;
    const low =
      [-6, -5, 1, 6, 11, 15, 18, 17, 11, 6, 1, -4][month] +
      [0, 1, -1, 5, 2, 0][city] +
      (key % 5) -
      2;
    const high = low + 6 + ((key * 3) % 5);
    const code = [1, 0, 2, 3, 1, 3, 0][
      (key + (forecast ? 0 : Math.floor(h / 6))) % 7
    ];
    const value = Math.round(
      low + (high - low) * (0.5 + 0.5 * Math.cos(((h - 15) * Math.PI) / 12)),
    );
    return {
      low,
      high,
      code: code === 3 && (forecast ? high : value) <= 1 ? 4 : code,
      night: !forecast && (h < 7 || h >= 19),
      value,
      label: !n
        ? forecast
          ? "Сьогодні"
          : "Зараз"
        : forecast
          ? ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"][d.getDay()] +
            " " +
            d.getDate()
          : String(h).padStart(2, "0") + ":00",
      wind: 2 + ((key + h) % 7),
      rain: code === 3 ? 80 : code * 15,
    };
  }
  const days = Array.from({ length: count }, (_, n) => sample(n)),
    selected = days[picked] || days[0];
  return (
    <div className="wx">
      <div
        className={"wx-sky wx-" + (selected.night ? "night" : selected.code)}
      >
        <div className="wx-town">
          <b>{weatherCities[city]}</b>
          <span>Демо · {unit}</span>
        </div>
        <div className="wx-main">
          <div>
            <strong>
              {temp(forecast ? selected.high : selected.value)}
              {forecast && <em> / {temp(selected.low)}</em>}
            </strong>
            <div>
              {selected.label} · {weatherKinds[selected.code]}
            </div>
          </div>
          <WeatherGlyph {...selected} />
        </div>
        {!cfg.hideWeather && (
          <div className="wx-facts">
            Вітер {selected.wind} м/с　 Опади {selected.rain}%
          </div>
        )}
      </div>
      {(!cfg.mode || forecast) && (
        <div className={forecast ? "wx-week" : "wx-hours"}>
          {days.map((v, i) => (
            <button
              key={i}
              aria-pressed={selected === v}
              aria-label={
                v.label +
                " · " +
                weatherKinds[v.code] +
                " · " +
                temp(forecast ? v.high : v.value)
              }
              onClick={() => select(i)}
            >
              <span>{v.label}</span>
              <WeatherGlyph {...v} />
              {forecast && (
                <span className="wx-track">
                  <i
                    style={{
                      left:
                        (v.low - Math.min(...days.map((d) => d.low))) * 6 + "%",
                      width: (v.high - v.low) * 6 + "%",
                    }}
                  />
                </span>
              )}
              <b>
                {forecast ? temp(v.high) + " / " + temp(v.low) : temp(v.value)}
              </b>
            </button>
          ))}
        </div>
      )}
      <small>Приклад погоди · без оновлень з мережі</small>
    </div>
  );
}
function WeatherSettings({ c, patch }) {
  return (
    <>
      <div className="h-fields">
        <label>
          Місто
          <select
            name="city"
            value={c.city || 0}
            onChange={(e) => patch({ city: +e.target.value })}
          >
            {weatherCities.map((name, i) => (
              <option value={i} key={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Одиниці
          <select
            name="unit"
            value={c.unit || "C"}
            onChange={(e) => patch({ unit: e.target.value })}
          >
            <option value="C">°C</option>
            <option value="F">°F</option>
          </select>
        </label>
      </div>
      <label className="tile-check">
        <input
          type="checkbox"
          checked={!c.hideWeather}
          onChange={() => patch({ hideWeather: !c.hideWeather })}
        />
        Вітер та опади
      </label>
      <small>Демонстраційні дані, без доступу до геолокації.</small>
    </>
  );
}

function catalogWeather() {
  box("Погода · демо", <CatalogWeather />);
}
function CatalogWeather() {
  const [city, pick] = useState(data.weatherCity || 0),
    [weekly, toggle] = useState(false);
  return (
    <div className="stack">
      <div className="bar wrapline">
        <select
          className="wx-city"
          aria-label="Місто"
          value={city}
          onChange={(e) => {
            data.weatherCity = +e.target.value;
            pick(data.weatherCity);
            save();
          }}
        >
          {weatherCities.map((c, i) => (
            <option key={c} value={i}>
              {c}
            </option>
          ))}
        </select>
        <button className="pad wx-swap" onClick={() => toggle(!weekly)}>
          {weekly ? "За годинами" : "На 7 днів"}
        </button>
      </div>
      <WeatherWidget
        key={String(weekly)}
        id={weekly ? "forecast" : "weather"}
        cfg={{ city }}
      />
    </div>
  );
}

// Grid units: four columns on wide screens; mobile follows reading order.
const library = [
  ["schedule", "Продуктивність", "cal", "План на день, задачі та зустрічі", 2, 6, () => go(2)],
  [
    "tasks",
    "Завдання",
    "file",
    "Дедлайни й прогрес здачі",
    2,
    6,
    () => go(1, 1),
  ],
  [
    "marks",
    "Оцінки",
    "star",
    "Останні бали з усіх предметів",
    2,
    5,
    () => go(1, 2),
  ],
  [
    "offers",
    "Можливості",
    "compass",
    "Карусель програм і стажувань",
    2,
    5,
    () => go(3),
  ],
  ["note", "Нотатка", "edit", "Особистий запис з автозбереженням", 1, 4],
  ["timer", "Фокус", "focus", "Таймер та кількість сесій", 1, 4],
  [
    "events",
    "Особисті задачі",
    "clock",
    "Найближчі події з календаря",
    2,
    4,
    () => go(2),
  ],
  [
    "courses",
    "Мої курси",
    "book",
    "Швидкий доступ до предметів",
    2,
    5,
    () => go(1),
  ],
  ["quick", "Швидкі дії", "home", "Пошук, події та навчання", 1, 4],
  [
    "stats",
    "Успішність",
    "star",
    "Графік балів за семестр",
    2,
    4,
    () => go(1, 2),
  ],
  ["pins", "Обране", "save", "Збережені можливості", 2, 4, () => go(3, 1)],
  [
    "plan",
    "План роботи",
    "kanban",
    "Статуси з канбан-дошки",
    1,
    4,
    () => go(1, 1),
  ],
  [
    "weather",
    "Погода зараз",
    "sun",
    "Погода та прогноз за годинами · демо",
    2,
    5,
  ],
  ["forecast", "Прогноз погоди", "cal", "На 3 або 7 днів · демо", 2, 7],
];
const widgetDef = (id) => library.find((w) => w[0] === tileFamily(id));
const newTile = (id) => ({
  id,
  w: widgetDef(id)[4],
  h: widgetDef(id)[5],
  x: 0,
  y: 0,
});
const rowMajor = (items) => [...items].sort((a, b) => a.y - b.y || a.x - b.x);
const phoneRank = (b) => b.phone ?? b.y * 4 + b.x;
const phoneOrder = (list) =>
  [...list].sort((a, b) => phoneRank(a) - phoneRank(b));
const meets = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function vacant(layout, tile, minY = 0) {
  for (let y = minY; ; y++)
    for (let x = 0; x <= 4 - tile.w; x++) {
      const option = { ...tile, x, y };
      if (!layout.some((b) => meets(option, b))) return option;
    }
}
function packWidgets(list) {
  return list.reduce((arr, b) => [...arr, vacant(arr, b)], []);
}
function initialWidgets() {
  return packWidgets(library.slice(0, 4).map(([id]) => newTile(id)));
}
function settleLayout(layout, target) {
  const old = layout.find((b) => b.id === target.id);
  let rest = layout.filter((b) => b.id !== target.id);
  let free = [target, ...rest.filter((b) => !meets(b, target))];
  for (let b of rowMajor(rest.filter((b) => meets(b, target)))) {
    let swap = { ...b, x: old.x, y: old.y };
    if (swap.x + swap.w <= 4 && !free.some((c) => meets(c, swap)))
      free.push(swap);
    else free.push(vacant(free, b));
  }
  return rowMajor(free);
}
function WidgetGallery({ list, onAdd }) {
  const [q, search] = useState("");
  const options = library.filter((w) =>
    portalLanguage.search(w[1] + " " + w[3]).includes(q.toLowerCase().trim()),
  );
  return (
    <div className="stack">
      <input
        type="search"
        placeholder="Знайти віджет…"
        aria-label="Пошук віджета"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <div className="widget-options">
        {options.map(([id, title, icon, description]) => {
          const exists = list.some((b) => tileFamily(b.id) === id);
          return (
            <button
              key={id}
              className="widget-choice"
              data-add={id}
              title={exists ? "Додати ще один" : title}
              onClick={() => {
                closeBox();
                onAdd(id);
              }}
            >
              <span
                className="tile"
                style={avatarCSS(library.findIndex((b) => b[0] === id) % 6)}
              >
                <Icon k={icon} size={22} />
              </span>
              <span className="grow">
                {title}
                <small>{description}</small>
              </span>
              <span className="choose-plus">{exists ? "+1" : "+"}</span>
            </button>
          );
        })}
        {!options.length && <p className="muted">Немає збігів</p>}
      </div>
    </div>
  );
}
function MemoWidget({ uid, mode }) {
  const notes = activeDesk().notes;
  const [value, edit] = useState(notes[uid] || ""),
    [stored, confirm] = useState(true);
  return (
    <div className="memo-widget">
      <textarea
        aria-label="Текст нотатки"
        placeholder="Що варто запам’ятати?"
        value={value}
        maxLength={3000}
        onChange={(e) => {
          notes[uid] = e.target.value;
          if (data.activeSpace === "main" && uid === "note")
            data.scratch = e.target.value;
          edit(e.target.value);
          confirm(save());
        }}
      />
      <small hidden={mode && stored}>
        {stored
          ? value
            ? "Збережено · " + value.length + "/3000"
            : "Автозбереження"
          : "Лише до перезавантаження"}
      </small>
    </div>
  );
}
function TimerWidget({ mode }) {
  const [, paint] = useState(0);
  useEffect(() => {
    const id = setInterval(() => paint((n) => n + 1), 500);
    return () => clearInterval(id);
  }, []);
  const c = clockState;
  return (
    <button className="timer-widget" onClick={focusBox}>
      <span
        className="timer-orb"
        style={{ "--sweep": (100 * c.remaining) / c.duration + "%" }}
      >
        <b>{clockText(c.remaining)}</b>
      </span>
      <span>
        {c.active ? "Відкрити таймер" : "Почати сесію"}
        <small hidden={!!mode}>Завершено · {data.sessions || 0}</small>
      </span>
    </button>
  );
}
function WidgetContent({ id, uid, cfg = {} }) {
  if (id === "weather" || id === "forecast")
    return <WeatherWidget key={JSON.stringify(cfg)} id={id} cfg={cfg} />;
  const { mode = 0, count = id === "tasks" ? 3 : 0, off = [], hide } = cfg;
  const allowed = (i) => !off.includes(i),
    limit = count || Infinity;
  const empty = <p className="muted">За цим фільтром нічого немає</p>;
  const rows = (list) => (list.length ? list : empty);
  const points = mode && id === "stats" ? series[mode - 1] : trendAll;
  if (id === "note") return <MemoWidget uid={uid} mode={mode} />;
  if (id === "timer") return <TimerWidget mode={mode} />;
  if (id === "marks")
    return mode ? (
      rows(
        ids
          .filter(allowed)
          .map((i) => (
            <PageLink
              key={i}
              icon={symbols[i]}
              title={courses[i]}
              sub={grades[i] + " / 20"}
              act={() => gradeInfo(i)}
            />
          )),
      )
    ) : ids.some(allowed) ? (
      <Graph key={off.join()} off={off} />
    ) : (
      empty
    );
  if (id === "offers" && mode === 2) {
    const rec = hRecommendations(hub.people[0]);
    return (
      <>
        <HLink to="jobs">Усі посади Project Spaces →</HLink>
        {rec.length
          ? rec.map(({ p, r, match }) => (
              <PageLink
                key={r.id}
                title={r.title}
                sub={p.name + " · " + match.join(", ")}
                icon="focus"
                act={() => {
                  hub.actor = 0;
                  hubGo("project/" + p.id + "/" + r.id);
                }}
              />
            ))
          : empty}
      </>
    );
  }
  if (id === "offers")
    return mode ? (
      rows(
        offers
          .map(
            (o, i) =>
              allowed(i) && (
                <PageLink
                  key={i}
                  icon="compass"
                  title={o.t}
                  sub={o.type}
                  act={() => offer(i)}
                />
              ),
          )
          .filter(Boolean),
      )
    ) : (
      <Tickets />
    );
  if (id === "schedule" || id === "events") {
    const daily=id==="schedule";
    const items=productivityItems().filter(t=>t.date&&!t.done&&!t.parked).filter(t=>{
      const d=Math.max(0,offsetISO(t.date));
      return daily ? d===day && (!mode || (mode===1)===(t.kind==="moodle"))
        : t.kind!=="moodle" && (!mode || d < (mode===1?1:7));
    }).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
    return <>
      {daily&&!hide&&<><Week/><div className="widget-calendar" dangerouslySetInnerHTML={{__html:weekStrip()}}/></>}
      {!daily&&<button className="link" onClick={()=>openProductivity("new")}>＋ Нова задача</button>}
      {items.slice(0,limit).map(t=><PageLink key={t.id} icon={t.kind==="moodle"?"book":t.kind==="meet"?"cal":"check"}
        title={t.title} sub={[t.date<iso(0)?"Прострочено":shortDay(offsetISO(t.date)),t.time,t.course||t.cat].filter(Boolean).join(" · ")}
        act={()=>t.kind==="moodle"?assignment(t.courseId):openProductivity(t.id)}/>)}
      {!items.length&&<p className="summary">Немає запланованих задач</p>}
    </>;
  }
  if (id === "tasks") {
    const open = taskIds.filter((i) => !done(i)),
      n = taskIds.length - open.length,
      pct = Math.round((n / taskIds.length) * 100);
    const visible = taskIds
      .filter(i => allowed(subjectOf(i)))
      .filter(
        (i) =>
          mode === 4 ||
          (mode === 3
            ? done(i)
            : !done(i) && (!mode || planStatus(i) === mode - 1)),
      );
    return (
      <>
        {!hide && (
          <div className="row summary task-progress">
            <span
              className="ring"
              style={{
                background:
                  "conic-gradient(var(--a) " + pct + "%,var(--line) 0)",
              }}
            >
              <b>{pct}%</b>
            </span>
            <div>
              <strong>{n} із {taskIds.length} здано</strong>
              <small>
                {open.length
                  ? "Залишилося здати · " + open.length
                  : "Усі роботи здано"}
              </small>
            </div>
          </div>
        )}
        {!visible.length && empty}
        <div
          dangerouslySetInnerHTML={{
            __html: visible.slice(0, limit).map(taskRow).join(""),
          }}
        />
        {visible.length > limit && (
          <button className="link" onClick={later(() => go(1, 1))}>
            Ще {visible.length - limit} завдання <Icon k="arrow" size={15} />
          </button>
        )}
      </>
    );
  }
  if (id === "courses")
    return rows(
      [...data.pinned, ...ids.filter((i) => !data.pinned.includes(i))]
        .filter(allowed)
        .filter((i) => !mode || data.pinned.includes(i))
        .slice(0, limit)
        .map((i) => (
          <PageLink
            key={i}
            title={courses[i]}
            icon={symbols[i]}
            sub={hide ? "" : teacher[i]}
            act={() => course(i)}
          />
        )),
    );
  if (id === "pins") return <FavoriteRows mode={mode} limit={limit} />;
  if (id === "quick")
    return (
      <div className="shortcut-grid">
        {rows(
          [
            ["search", "Пошук", palette],
            ["cal", "Нова задача", () => openProductivity("new")],
            ["kanban", "Планер", () => go(1, 1)],
            ["focus", "Фокус", focusBox],
          ]
            .filter((_, i) => allowed(i))
            .map(([k, s, f]) => (
              <button key={k} onClick={later(f)}>
                <Icon k={k} size={21} />
                {s}
              </button>
            )),
        )}
      </div>
    );
  if (id === "stats")
    return (
      <button className="mini-trend" onClick={later(() => go(1, 2))}>
        <span>
          <b>{digit(avg(points))}</b> / 20
          <small>{mode ? courses[mode - 1] : "Середній бал за семестр"}</small>
        </span>
        <Spark values={points} />
      </button>
    );
  if (id === "plan")
    return (
      <div className="stage-summary">
        {lanes.map((s, i) => {
          let n = taskIds.filter((j) => planStatus(j) === i).length;
          if (mode && !n) return null;
          return (
            <button
              key={s}
              className={"s" + i}
              onClick={later(() => {
                data.layout = "board";
                planUI.state = i;
                planUI.showFilters = true;
                go(1, 1);
              })}
            >
              <span className="bar">
                {s}
                <b>{n}</b>
              </span>
              <span className="stage-track">
                <i style={{ width: (100 * n) / taskIds.length + "%" }} />
              </span>
            </button>
          );
        })}
      </div>
    );
  return null;
}
function FavoriteRows({ mode, limit }) {
  const fav = useFavorites();
  return fav.length ? (
    fav
      .filter((i) => all()[i])
      .sort((a, b) => (mode ? fav.indexOf(b) - fav.indexOf(a) : 0))
      .slice(0, limit)
      .map((i) => (
        <PageLink
          key={i}
          title={all()[i].t}
          sub={all()[i].type}
          icon="save"
          act={() => offer(i)}
        />
      ))
  ) : (
    <div className="empty-dash">
      <p>Зберігайте програми закладкою в каталозі.</p>
      <button className="link" onClick={later(() => go(3))}>
        До каталогу →
      </button>
    </div>
  );
}
const StableWidget = React.memo(WidgetContent);
function Dashboard() {
  const [layout, setLayout] = useState(() => data.widgets || initialWidgets()),
    [preview, setPreview] = useState(null),
    [previous, undo] = useState(null),
    [editing, edit] = useState(false),
    [status, notify] = useState(""),
    [active, setActive] = useState(null);
  const grid = useRef(null),
    drag = useRef(null),
    rects = useRef(null),
    focusId = useRef(null);
  const reduced = () =>
    !data.motion ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const mobile = () =>
    window.matchMedia?.("(max-width: 820px)").matches || false;
  const current = preview || layout;
  function capture() {
    if (reduced()) return;
    rects.current = new Map(
      [...grid.current.querySelectorAll("[data-widget]")].map((el) => [
        el.dataset.widget,
        el.getBoundingClientRect(),
      ]),
    );
  }
  useLayoutEffect(() => {
    if (rects.current) {
      for (let el of grid.current.querySelectorAll("[data-widget]")) {
        let old = rects.current.get(el.dataset.widget),
          r = el.getBoundingClientRect();
        el.getAnimations?.()
          .filter((a) => a.id === "slide-widget")
          .forEach((a) => a.cancel());
        if (
          old &&
          el.dataset.widget !== active &&
          (old.left !== r.left || old.top !== r.top)
        )
          el.animate?.(
            [
              {
                transform:
                  "translate(" +
                  (old.left - r.left) +
                  "px," +
                  (old.top - r.top) +
                  "px)",
              },
              { transform: "translate(0,0)" },
            ],
            {
              duration: 220,
              easing: "cubic-bezier(.2,.7,.25,1)",
              id: "slide-widget",
            },
          );
      }
      rects.current = null;
    }
    if (focusId.current) {
      let el = grid.current.querySelector(
        '[data-widget="' + focusId.current + '"]',
      );
      focusId.current = null;
      el?.scrollIntoView?.({
        behavior: reduced() ? "instant" : "smooth",
        block: "nearest",
      });
      if (!reduced())
        el?.animate?.(
          [
            { opacity: 0, transform: "translateY(16px) scale(.965)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 320 },
        );
    }
  }, [current, active]);
  function commit(next, message = "Збережено", allowUndo = true) {
    if (!drag.current) capture();
    if (allowUndo) undo(layout);
    else undo(null);
    activeDesk().widgets = data.widgets = rowMajor(next);
    setLayout(data.widgets);
    notify(save() ? message : "Зміни діють до перезавантаження");
  }
  function add(id) {
    if (layout.some((t) => t.id === id)) id += "~" + nextUID();
    const b = vacant(layout, newTile(id));
    if (layout.some((x) => x.phone != null))
      b.phone = 1 + Math.max(...layout.map(phoneRank));
    focusId.current = id;
    commit([...layout, b], "Додано · " + widgetDef(id)[1]);
  }
  function remove(id) {
    commit(
      layout.filter((b) => b.id !== id),
      "Віджет прибрано",
    );
  }
  function reset() {
    commit(initialWidgets(), "Початковий вигляд");
  }
  function smallMove(list, item, at) {
    let sorted = phoneOrder(list),
      i = sorted.findIndex((b) => item.id === b.id);
    sorted.splice(i, 1);
    sorted.splice(clamp(at, 0, sorted.length), 0, item);
    return sorted.map((b, i) => ({ ...b, phone: i }));
  }
  function normalize(b, motion, dx, dy, list) {
    let end = Math.max(...list.map((a) => a.y + a.h), 0);
    if (motion === "size") {
      let w = mobile() ? b.w : clamp(b.w + dx, 1, 4),
        h = clamp(b.h + dy, 3, 12);
      return settleLayout(list, { ...b, w, h, x: Math.min(b.x, 4 - w) });
    }
    if (mobile())
      return smallMove(
        list,
        b,
        phoneOrder(list).findIndex((tile) => tile.id === b.id) + dy,
      );
    return settleLayout(list, {
      ...b,
      x: clamp(b.x + dx, 0, 4 - b.w),
      y: clamp(b.y + dy, 0, end),
    });
  }
  function nudge(b, how, dx, dy) {
    const next = normalize(b, how, dx, dy, layout);
    if (JSON.stringify(next) !== JSON.stringify(layout)) commit(next);
  }
  function key(e, b, how) {
    const vector = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (!vector) return;
    e.preventDefault();
    nudge(b, how, ...vector);
  }
  function pointerDown(e, b, how) {
    if (e.button !== 0 || e.isPrimary === false || drag.current) return;
    const el = e.currentTarget;
    el.setPointerCapture?.(e.pointerId);
    let root = grid.current,
      r = root.getBoundingClientRect(),
      list = mobile() ? phoneOrder(layout) : rowMajor(layout);
    let geometry = list.map((tile) => {
      let box = root
        .querySelector('[data-widget="' + tile.id + '"]')
        .getBoundingClientRect();
      return { id: tile.id, center: box.top + scrollY + box.height / 2 };
    });
    drag.current = {
      item: b,
      pid: e.pointerId,
      how,
      source: layout,
      x: e.clientX,
      y: e.clientY + scrollY,
      lastX: e.clientX,
      lastY: e.clientY,
      col: (r.width + 16) / 4,
      geometry,
    };
  }
  function project() {
    const a = drag.current;
    if (!a?.started) return;
    const dx = Math.round((a.lastX - a.x) / a.col),
      dy = Math.round((a.lastY + scrollY - a.y) / 76);
    let next;
    if (mobile() && a.how === "move") {
      let target = a.geometry.filter(
        (p) => p.id !== a.item.id && p.center < a.lastY + scrollY,
      ).length;
      next = smallMove(a.source, a.item, target);
    } else next = normalize(a.item, a.how, dx, dy, a.source);
    const tile = next.find((b) => b.id === a.item.id);
    a.ghost.style.left =
      clamp(a.lastX + 12, 5, Math.max(5, innerWidth - 195)) + "px";
    a.ghost.style.top = clamp(a.lastY - 52, 6, innerHeight - 64) + "px";
    a.ghost.textContent =
      a.how === "size"
        ? (mobile() ? "" : tile.w * 25 + "% · ") + (tile.h * 76 - 16) + " px"
        : widgetDef(tile.id)[1];
    if (a.signature === JSON.stringify(next)) return;
    a.signature = JSON.stringify(next);
    a.next = next;
    capture();
    setPreview(next);
  }
  function follow() {
    const a = drag.current;
    if (!a?.started) return;
    const scroll =
      a.lastY < 72
        ? -12
        : a.lastY > innerHeight - (mobile() ? 112 : 56)
          ? 12
          : 0;
    if (scroll) {
      window.scrollBy(0, scroll);
      project();
    }
    a.frame = requestAnimationFrame(follow);
  }
  function pointerMove(e) {
    let a = drag.current;
    if (!a || a.pid !== e.pointerId) return;
    a.lastX = e.clientX;
    a.lastY = e.clientY;
    if (!a.started && Math.hypot(a.x - a.lastX, a.y - a.lastY - scrollY) < 5)
      return;
    if (!a.started) {
      a.started = true;
      setActive(a.item.id);
      document.body.classList.add("widget-moving");
      a.ghost = document.createElement("span");
      a.ghost.className = "widget-ghost";
      document.body.append(a.ghost);
      a.frame = requestAnimationFrame(follow);
    }
    project();
  }
  function stop() {
    let a = drag.current;
    if (!a) return;
    cancelAnimationFrame(a.frame);
    a.ghost?.remove();
    document.body.classList.remove("widget-moving");
    drag.current = null;
  }
  function end(e, cancel = false) {
    const a = drag.current;
    if (!a || (e && a.pid !== e.pointerId)) return;
    if (!cancel && e && a.started) pointerMove(e);
    if (!cancel && a.next && a.signature !== JSON.stringify(layout))
      commit(a.next);
    else if (a.started) capture();
    stop();
    setPreview(null);
    setActive(null);
  }
  useEffect(() => {
    function abort() {
      end(null, true);
    }
    function escape(e) {
      if (e.key === "Escape") abort();
    }
    window.addEventListener("blur", abort);
    window.addEventListener("resize", abort);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("blur", abort);
      window.removeEventListener("resize", abort);
      window.removeEventListener("keydown", escape);
      stop();
    };
  }, []);
  function controls(b, kind) {
    return {
      onPointerDown: (e) => pointerDown(e, b, kind),
      onPointerMove: pointerMove,
      onPointerUp: (e) => end(e),
      onLostPointerCapture: (e) => end(e, true),
      onPointerCancel: (e) => end(e, true),
      onKeyDown: (e) => key(e, b, kind),
      onClick: (e) => {
        if (e.detail === 0) edit(true);
      },
    };
  }
  return (
    <div
      className={
        "studio " + (editing ? "editing " : "") + (active ? "previewing" : "")
      }
    >
      <div className="studio-head bar wrapline">
        <div>
          <h2>Мій простір</h2>
          <small role="status">
            {status || (document.body.dataset.scheme === "jinx" && !editing ? "Віджети · " + layout.length + (data.linked ? "　Нездані завдання · " + taskIds.filter(id => !done(id)).length : "") :
              "Тягніть за значок, щоб перемістити, або за кут, щоб змінити розмір.")}
          </small>
        </div>
        <div className="row studio-actions">
          <button
            className="round widget-undo"
            title="Скасувати останню зміну"
            aria-label="Скасувати зміну віджетів"
            disabled={!previous}
            onClick={() => commit(previous, "Зміну скасовано", false)}
          >
            <Icon k="undo" size={17} />
          </button>
          <button
            className="pad arrange"
            aria-pressed={editing}
            onClick={() => edit(!editing)}
          >
            <Icon k={editing ? "check" : "sliders"} size={17} />
            {editing ? "Готово" : "Налаштувати"}
          </button>
          <button
            className="primary add-widget"
            onClick={() =>
              box("Додати віджет", <WidgetGallery list={layout} onAdd={add} />)
            }
          >
            ＋ Віджет
          </button>
        </div>
      </div>
      <Desks />
      {editing && (
        <div className="edit-hint bar wrapline">
          <span>
            Стрілки на клавіатурі працюють на ручці переміщення та в куті зміни
            розміру.
          </span>
          <div className="row">
            <button
              className="link pack"
              onClick={() =>
                commit(packWidgets(rowMajor(layout)), "Проміжки прибрано")
              }
            >
              Ущільнити
            </button>
            <button className="link reset-grid" onClick={reset}>
              Стандартно
            </button>
          </div>
        </div>
      )}
      {!layout.length && (
        <div className="panel empty-dash">
          <h3>Додайте перший віджет</h3>
          <button className="link" onClick={reset}>
            Повернути початкові віджети
          </button>
        </div>
      )}
      <div className="widget-grid" ref={grid}>
        {layout.map((source) => {
          const b = current.find((x) => x.id === source.id),
            [type, base, icon, description, w, h, target] = widgetDef(b.id),
            id = b.id,
            label = b.cfg?.title || base;
          return (
            <section
              className={"panel dash-card " + (active === id ? "held" : "")}
              key={id}
              data-widget={id}
              style={{
                ...tilePaint(b.cfg),
                "--cx": b.x + 1,
                "--cy": b.y + 1,
                "--cw": b.w,
                "--ch": b.h,
                "--order": phoneRank(b),
              }}
            >
              <header className="dash-header">
                <button
                  className="drag-tile"
                  aria-label={"Перемістити · " + label}
                  title="Перетягнути або перемістити стрілками"
                  {...controls(b, "move")}
                >
                  <span className="widget-symbol"><Icon k={icon} size={17} /></span>
                  <span className="widget-grip"><Icon k="grip" size={19} /></span>
                </button>
                <h2 title={label}>{label}</h2>
                <button
                  className="edit-tile"
                  title="Налаштувати віджет"
                  aria-label={"Налаштувати · " + label}
                  onClick={() =>
                    box(
                      "Налаштувати віджет",
                      <WidgetEditor
                        tile={b}
                        onApply={(cfg) =>
                          commit(
                            layout.map((t) =>
                              t.id === id ? { ...t, cfg } : t,
                            ),
                            "Віджет оновлено",
                          )
                        }
                      />,
                    )
                  }
                >
                  <Icon k="sliders" size={16} />
                </button>
                {target && (
                  <button
                    className="jump-widget"
                    onClick={later(
                      type === "offers" && b.cfg?.mode === 2
                        ? () => hubGo("jobs")
                        : target,
                    )}
                    title={"Відкрити · " + label}
                    aria-label={"Відкрити · " + label}
                  >
                    <Icon k="arrow" size={17} />
                  </button>
                )}
                {editing && (
                  <button
                    className="remove-widget"
                    onClick={() => remove(id)}
                    title="Прибрати віджет"
                    aria-label={"Прибрати · " + label}
                  >
                    <Icon k="close" size={17} />
                  </button>
                )}
              </header>
              {editing && (
                <div className="widget-dimensions">
                  <div className="widget-x">
                    <button
                      disabled={b.w === 1}
                      aria-label="Вужче"
                      onClick={() => nudge(b, "size", -1, 0)}
                    >
                      −
                    </button>
                    <span>{25 * b.w}%</span>
                    <button
                      disabled={b.w === 4}
                      aria-label="Ширше"
                      onClick={() => nudge(b, "size", 1, 0)}
                    >
                      +
                    </button>
                  </div>
                  <div>
                    <button
                      aria-label="Нижче за висотою"
                      disabled={b.h <= 3}
                      onClick={() => nudge(b, "size", 0, -1)}
                    >
                      −
                    </button>
                    <span>↕ {b.h * 76 - 16}</span>
                    <button
                      disabled={b.h >= 12}
                      aria-label="Вище за висотою"
                      onClick={() => nudge(b, "size", 0, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
              <div className="dash-body">
                <StableWidget id={type} uid={id} cfg={b.cfg} />
              </div>
              <button
                className="resize-widget"
                title="Змінити розмір"
                aria-label={"Змінити розмір · " + label}
                {...controls(b, "size")}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  aria-hidden="true"
                >
                  <path
                    d="M3 15L15 3M9 15L15 9"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </section>
          );
        })}
      </div>
    </div>
  );
}
const activeDesk = () => data.spaces.find((s) => s.id === data.activeSpace);
function initDesks() {
  data.spaces ??= [
    {
      id: "main",
      name: "Мій день",
      widgets: data.widgets || initialWidgets(),
      notes: { note: data.scratch || "" },
    },
    {
      id: "work",
      name: "Навчання",
      widgets: packWidgets(
        [
          "tasks",
          "timer",
          "note",
          "courses",
          "stats",
          "weather",
          "forecast",
        ].map(newTile),
      ),
      notes: {},
    },
  ];
  data.activeSpace = activeDesk()?.id || data.spaces[0].id;
  data.widgets = activeDesk().widgets;
  data.openTasks ??= [];
}
function useDesk(id) {
  data.activeSpace = id;
  data.widgets = activeDesk().widgets;
  const saved = save();
  setTimeout(() => {
    closeBox();
    render();
    if (!saved) toast("Зміни діють до перезавантаження");
  }, 0);
}
function DeskEditor({ create }) {
  const source = activeDesk(),
    [name, setName] = useState(create ? "" : source.name),
    [copy, setCopy] = useState(true),
    [confirm, ask] = useState(false);
  const valid =
    name.trim() &&
    !data.spaces.some(
      (s) =>
        (create || s.id !== source.id) &&
        s.name.toLowerCase() === name.trim().toLowerCase(),
    );
  function submit(e) {
    e.preventDefault();
    if (!valid) return;
    if (create) {
      const desk = {
        ...(copy
          ? JSON.parse(JSON.stringify(source))
          : { widgets: [], notes: {} }),
        name: name.trim(),
        id: nextUID(),
      };
      data.spaces.push(desk);
      useDesk(desk.id);
    } else {
      source.name = name.trim();
      useDesk(source.id);
    }
  }
  if (confirm)
    return (
      <div className="stack">
        <p>
          Видалити «{source.name}» разом із віджетами та нотатками? Завдання та
          події залишаться.
        </p>
        <div className="bar">
          <button className="pad" onClick={() => ask(false)}>
            Назад
          </button>
          <button
            className="primary delete-now"
            onClick={() => {
              data.spaces = data.spaces.filter((d) => d !== source);
              useDesk(data.spaces[0].id);
            }}
          >
            Видалити
          </button>
        </div>
      </div>
    );
  return (
    <form className="stack" onSubmit={submit}>
      <label>
        Назва розкладки
        <input
          className="desk-name"
          autoFocus
          maxLength={28}
          value={name}
          placeholder="Наприклад, Сесія"
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      {name.trim() && !valid && <small>Така назва вже є</small>}
      {create ? (
        <div className="choice-line">
          {["Копія «" + source.name + "»", "Порожня"].map((s, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={copy === !i}
              onClick={() => setCopy(!i)}
            >
              {s}
            </button>
          ))}
        </div>
      ) : (
        <small>
          Віджетів · {source.widgets.length}　 Зміни розкладки зберігаються
          автоматично.
        </small>
      )}
      <div className="bar">
        {!create && data.spaces.length > 1 && (
          <button
            className="link delete-desk"
            type="button"
            onClick={() => ask(true)}
          >
            Видалити
          </button>
        )}
        <button className="primary save-desk" disabled={!valid}>
          {create ? "Створити" : "Зберегти"}
        </button>
      </div>
    </form>
  );
}
function Desks() {
  const rail = useRef(null);
  useLayoutEffect(() => {
    const node = rail.current.querySelector("[aria-pressed=true]");
    rail.current.scrollLeft = Math.max(0, node.offsetLeft - 24);
  }, []);
  return (
    <div className="desk-strip">
      <div className="desk-options" ref={rail}>
        {data.spaces.map((s) => (
          <button
            key={s.id}
            aria-pressed={s === activeDesk()}
            onClick={() => s !== activeDesk() && useDesk(s.id)}
          >
            {s.name}
            <small>{s.widgets.length}</small>
          </button>
        ))}
      </div>
      <button
        className="desk-edit"
        title="Керувати розкладкою"
        aria-label="Керувати розкладкою"
        onClick={() => box("Моя розкладка", <DeskEditor />)}
      >
        <Icon k="edit" size={16} />
      </button>
      <button
        className="desk-new"
        onClick={() => box("Нова розкладка", <DeskEditor create />)}
      >
        ＋ Розкладка
      </button>
    </div>
  );
}
const tileFamily = (id) => id.split("~")[0];
function tilePaint(c = {}) {
  const tone = c.color || "var(--a)",
    paint = c.bg || tone;
  const style = { "--wash": paint };
  if (c.color)
    Object.assign(style, {
      "--a": tone,
      "--soft": "color-mix(in srgb,var(--a) 16%,var(--paper))",
    });
  const tint = "color-mix(in srgb,var(--wash) 15%,var(--paper))";
  if (c.skin === "tint") style.background = tint;
  if (c.skin === "wave")
    style.background =
      "radial-gradient(ellipse at 98% 0%,color-mix(in srgb,var(--wash) 36%,transparent),transparent 67%),linear-gradient(145deg,var(--paper) 42%," +
      tint +
      ")";
  if (c.skin === "dots")
    style.background =
      "radial-gradient(color-mix(in srgb,var(--wash) 22%,transparent) 1px, transparent 1.3px) 0 0 / 14px 14px,var(--paper)";
  if (c.skin === "solid") {
    const bg = c.bg || "#292442",
      v = [1, 3, 5]
        .map((i) => parseInt(bg.slice(i, i + 2), 16) / 255)
        .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    const ink =
      0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] > 0.18 ? "#10101a" : "#fff";
    Object.assign(style, {
      background: bg,
      "--paper": bg,
      "--ink": ink,
      color: ink,
      "--sub": "color-mix(in srgb,var(--ink) 80%,var(--paper))",
      "--bg": "color-mix(in srgb,var(--ink) 7%,var(--paper))",
      "--line": "color-mix(in srgb,var(--ink) 19%,var(--paper))",
      "--a": c.color || ink,
      "--soft": "color-mix(in srgb,var(--a) 14%,var(--paper))",
    });
  }
  return style;
}
const tileOptions = {
  weather: ["Зараз і за годинами", "Лише зараз"],
  forecast: ["На 7 днів", "На 3 дні"],
  tasks: ["Усі нездані", "Заплановані", "У роботі", "Здані", "Усі завдання"],
  schedule: ["Усі задачі", "З курсів", "Особисті та зустрічі"],
  marks: ["Діаграма", "Список оцінок"],
  offers: ["Карусель", "Список програм", "Посади Project Spaces для мене"],
  events: ["Усі майбутні", "Сьогодні", "Наступні 7 днів"],
  courses: ["Усі предмети", "Лише закріплені"],
  stats: ["Усі предмети", ...courses],
  plan: ["Усі статуси", "Лише непорожні"],
  pins: ["Спочатку давніші", "Спочатку новіші"],
  note: ["З лічильником символів", "Лише текст"],
  timer: ["Таймер і статистика", "Лише таймер"],
};
function WidgetEditor({ tile, onApply }) {
  const [id, title, icon] = widgetDef(tile.id),
    [c, change] = useState(tile.cfg || {});
  const patch = (delta) => change((prev) => ({ ...prev, ...delta }));
  const choices =
    id === "quick"
      ? ["Пошук", "Нова задача", "Завдання", "Фокус"]
      : ["tasks", "courses", "marks"].includes(id)
        ? courses
        : id === "offers"
          ? offers.map((o) => o.t)
          : null;
  const palette = [
    "#8059ed",
    "#487bee",
    "#07977c",
    "#e18527",
    "#df577b",
    "#a276ef",
  ];
  return (
    <form
      className="stack tile-form"
      onSubmit={(e) => {
        e.preventDefault();
        closeBox();
        onApply({ ...c, title: c.title?.trim() });
      }}
    >
      <div className="tile-sample" style={tilePaint(c)}>
        <Icon k={icon} size={24} />
        <strong>{c.title?.trim() || title}</strong>
        <span />
      </div>
      <label>
        Назва
        <input
          className="tile-name"
          value={c.title || ""}
          placeholder={title}
          maxLength={42}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </label>
      <div className="swatches">
        <b>Акцент</b>
        {palette.map((color) => (
          <button
            type="button"
            key={color}
            aria-label={color}
            aria-pressed={c.color === color}
            style={{ background: color }}
            onClick={() => patch({ color })}
          />
        ))}
        <input
          aria-label="Інший акцент"
          type="color"
          value={c.color || "#8059ed"}
          onChange={(e) => patch({ color: e.target.value })}
        />
      </div>
      <div className="swatches">
        <b>Фон</b>
        <select
          aria-label="Стиль фону"
          className="tile-skin"
          value={c.skin || ""}
          onChange={(e) => patch({ skin: e.target.value })}
        >
          {["", "tint", "wave", "dots", "solid"].map((v, i) => (
            <option key={i} value={v}>
              {["Як у темі", "Відтінок", "Сяйво", "Крапки", "Суцільний"][i]}
            </option>
          ))}
        </select>
        <input
          type="color"
          aria-label="Колір фону"
          value={
            c.bg || (c.skin === "solid" ? "#292442" : c.color || "#8059ed")
          }
          onChange={(e) =>
            patch({ bg: e.target.value, skin: c.skin || "solid" })
          }
        />
      </div>
      {(id === "weather" || id === "forecast") && (
        <WeatherSettings c={c} patch={patch} />
      )}
      {tileOptions[id] && (
        <label>
          Відображати
          <select
            className="tile-mode"
            value={c.mode || 0}
            onChange={(e) => patch({ mode: +e.target.value })}
          >
            {tileOptions[id].map((v, i) => (
              <option key={i} value={i}>
                {v}
              </option>
            ))}
          </select>
        </label>
      )}
      {["tasks", "events", "courses", "pins"].includes(id) && (
        <label>
          Кількість записів
          <select
            className="tile-count"
            value={c.count ?? (id === "tasks" ? 3 : 0)}
            onChange={(e) => patch({ count: +e.target.value })}
          >
            {[0, 1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n || "Усі"}
              </option>
            ))}
          </select>
        </label>
      )}
      {["tasks", "schedule", "courses"].includes(id) && (
        <label className="tile-check">
          <input
            type="checkbox"
            checked={!c.hide}
            onChange={() => patch({ hide: !c.hide })}
          />
          {
            {
              tasks: "Загальний прогрес",
              schedule: "Навігація тижнем",
              courses: "Викладачі",
            }[id]
          }
        </label>
      )}
      {choices && !(id === "offers" && c.mode !== 1) && (
        <details open={id === "quick"}>
          <summary>
            {id === "quick"
              ? "Вибрати дії"
              : id === "offers"
                ? "Вибрати програми"
                : "Вибрати предмети"}
          </summary>
          {choices.map((s, i) => (
            <label key={i} className="tile-check">
              <input
                type="checkbox"
                checked={!c.off?.includes(i)}
                onChange={(e) =>
                  patch({
                    off: e.target.checked
                      ? c.off.filter((x) => x !== i)
                      : [...(c.off || []), i],
                  })
                }
              />
              {s}
            </label>
          ))}
        </details>
      )}
      <div className="bar">
        <button type="button" className="link" onClick={() => change({})}>
          Стандартно
        </button>
        <button className="primary save-tile">Застосувати</button>
      </div>
    </form>
  );
}
initDesks();
mountProductivity(null,true);
restoreRoute();
