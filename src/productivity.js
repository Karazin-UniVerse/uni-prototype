let productivityIntent;
function openProductivity(intent) {
  productivityIntent = intent;
  go(2);
}
function journeyArtwork(theme){
  return theme==="jinx" && data.yuumiBook ? `<svg class="book-art yuumi-art" viewBox="0 0 120 86" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
 <path d="M61 78C30 90 10 84 10 72Q10 61 20 53M88 18Q112 11 111 26" opacity=".32" stroke-dasharray="3 5"/>
 <path d="M16 21v9m-4-4.5h8M99 5v7m-3.5-3.5h7M60 2Q61 9 66 10Q61 11 60 18Q59 11 54 10Q59 9 60 2Z"/>
 <path d="M87 41C93 22 114 19 112 34C111 44 98 42 101 34Q102 32 104 33"/>
 <path d="M25 46L17 45L22 69Q42 69 60 79Q78 69 98 69L103 45L95 46"/>
 <path d="M38 42Q31 40 25 40L29 63Q47 64 60 75Q73 64 91 63L95 40Q89 40 82 42M49 46L60 52L71 46M60 52V75"/>
 <path opacity=".7" d="M36 53L49 58M37 59L49 64M84 53L71 58M83 59L71 64"/>
 <path d="M42 39Q37 35 38 28Q32 23 31 10Q42 12 49 19Q52 17 55 17M65 17Q68 17 71 19Q78 12 89 10Q88 23 82 28Q83 35 78 39M37 17L41 22M83 17L79 22M49 42Q60 48 71 42"/>
 <path d="M46 29Q50 24 54 29M66 29Q70 24 74 29M58 32L60 33L62 32M55 35Q58 38 60 33Q62 38 65 35M40 31L30 29M40 34L32 36M80 31L90 29M80 34L88 36"/>
 <path d="M43.5 49v-3M76.5 49v-3M38 44C38 37 49 37 49 44C49 51 38 50 38 44ZM71 44C71 37 82 37 82 44C82 50 71 51 71 44Z"/>
</svg>` : `<svg class="book-art" viewBox="0 0 120 86" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
 <ellipse cx="60" cy="46" rx="54" ry="22" transform="rotate(-24 60 46)" opacity=".32" stroke-dasharray="3 5"/>
 <g class="pages"><path d="M17 37Q40 38 60 51Q80 38 103 37L98 65Q75 66 60 75Q45 66 22 65Z" fill="var(--paper)"/>
 <path d="M60 47Q47 31 25 29L29 59Q47 61 60 71Q73 61 91 59L95 29Q73 31 60 47V71" fill="var(--book-page)"/>
 <path d="M60 47Q65 31 84 22L82 32M60 47Q55 31 36 22L38 32M36 40l13 6m-12 1 13 6m34-13-13 6m12 1-13 6" opacity=".7"/></g>
 <path d="M60 5q0 11 9 12-9 1-9 12-1-11-9-12 8-1 9-12Z" fill="currentColor"/><path d="M20 13v9m-4-5h8m74 1v8m-4-4h8"/></svg>`;
}
function syncJourneyArtwork(host){
  if(!host.shadowRoot)return;
  const theme=host.dataset.theme;
  for(const icon of host.shadowRoot.querySelectorAll(".xp-banner .book-art")){
    if(icon.classList.contains("yuumi-art") !== (theme==="jinx" && !!data.yuumiBook))icon.outerHTML=journeyArtwork(theme);
  }
}
function updateProductivityTheme() {
  const host = document.querySelector("#productivity");
  if (!host) return;
  host.dataset.theme=document.body.dataset.scheme;
  syncJourneyArtwork(host);
  host.style.setProperty("--action-text", document.body.style.getPropertyValue("--on-accent") || contrastInk(readPalette().accent));
  host.classList.toggle("quiet", !data.motion);
}
window.addEventListener("universe-appearance", updateProductivityTheme);

function productivityItems() {
  const p = data.productivity;
  const academic = data.linked
    ? taskIds.map((i) => {
        const a = assignments[i],
          extra = p?.academic[i];
        return {
          id: -1000 - i,
          courseId: i,
          kind: "moodle",
          cat: "Навчання",
          prio: due[i] < 2 ? "high" : "med",
          tags: [courses[a.subject]],
          time: "23:59",
          dur: 60,
          ...extra,
          title: a.title,
          course: courses[a.subject] + " · КС-31",
          date: iso(data.planning.days[i]),
          parked: extra?.parkedAt === data.planning.days[i],
          orig: iso(due[i]),
          done: planStatus(i) === 2,
          subs: a.steps
            .map((t, j) => ({ t, d: data.checks[i].includes(j), step: j }))
            .concat(extra?.extras || []),
        };
      })
    : [];
  return [...academic, ...(p?.personal || [])];
}
function mountProductivity(host, initOnly = false) {
  const TODAY = new Date(2026, 11, 14);
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const off = (n) => {
    const d = new Date(TODAY);
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  const parse = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const TS = iso(TODAY);
  const MON = [
    "січ",
    "лют",
    "бер",
    "кві",
    "тра",
    "чер",
    "лип",
    "сер",
    "вер",
    "жов",
    "лис",
    "гру",
  ];
  const MONTHS = [
    "Січень",
    "Лютий",
    "Березень",
    "Квітень",
    "Травень",
    "Червень",
    "Липень",
    "Серпень",
    "Вересень",
    "Жовтень",
    "Листопад",
    "Грудень",
  ];
  const DOW = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
  const dshort = (s) => {
    const d = parse(s);
    return `${d.getDate()} ${MON[d.getMonth()]}`;
  };
  const dlong = (s) => {
    const d = parse(s);
    return `${DOW[(d.getDay() + 6) % 7]}, ${d.getDate()} ${MON[d.getMonth()]}`;
  };

  const CATS = ["Навчання", "Проєкти", "UNIverse", "Особисте"];
  const PRIO = { high: "Високий", med: "Середній", low: "Низький" };

  let nextId = 100;
  const state = {
    variant: 1,
    device: "desktop",
    collapsed: false,
    tab: "today",
    sel: TS,
    month: { y: 2026, m: 11 },
    q: "",
    cat: "",
    prio: "",
    tag: "",
    showFilters: false,
    taskView: "kanban",
    weekMode: "list",
    modal: null,
    toast: "",
    points: 1240,
    propose: false,
    tasks: [
      {
        id: 6,
        kind: "meet",
        title: "Міт команди UNIverse: планування спринту",
        cat: "UNIverse",
        date: TS,
        time: "17:00",
        dur: 45,
        prio: "med",
        tags: ["Команда", "Спринт 12"],
        subs: [
          { t: "Підготувати статус по «Можливостях»", d: false },
          { t: "Список блокерів", d: false },
        ],
        done: false,
      },
      {
        id: 7,
        kind: "task",
        title: "Підготувати слайди до захисту курсової",
        cat: "Навчання",
        date: TS,
        time: "14:00",
        dur: 90,
        prio: "high",
        tags: ["Курсова", "Презентація"],
        subs: [
          { t: "Структура доповіді", d: true },
          { t: "Діаграми", d: true },
          { t: "Скріншоти системи", d: false },
          { t: "Репетиція", d: false },
        ],
        done: false,
      },
      {
        id: 8,
        kind: "task",
        title: "Code review: PR #48 — фільтри «Можливостей»",
        cat: "UNIverse",
        date: TS,
        time: "11:30",
        dur: 40,
        prio: "med",
        tags: ["Frontend", "Review"],
        subs: [],
        done: false,
      },
      {
        id: 9,
        kind: "task",
        title: "Конспект лекції з дискретної математики",
        cat: "Навчання",
        date: TS,
        time: "09:00",
        dur: 30,
        prio: "low",
        tags: ["Конспект"],
        subs: [],
        done: true,
      },
      {
        id: 10,
        kind: "task",
        title: "Подати форму на практику в деканат",
        cat: "Особисте",
        date: off(-1),
        time: "16:00",
        dur: 20,
        prio: "med",
        tags: ["Практика", "Документи"],
        subs: [],
        done: false,
      },
      {
        id: 11,
        kind: "task",
        title: "Зареєструватися на хакатон KhNU Hack",
        cat: "Проєкти",
        date: off(2),
        time: "12:00",
        dur: 15,
        prio: "low",
        tags: ["Хакатон"],
        subs: [],
        done: false,
      },
      {
        id: 12,
        kind: "task",
        title: "Speaking club — англійська B2",
        cat: "Особисте",
        date: off(3),
        time: "18:30",
        dur: 60,
        prio: "low",
        tags: ["Англійська"],
        subs: [],
        done: false,
      },
      {
        id: 13,
        kind: "meet",
        title: "Консультація з науковим керівником",
        cat: "Навчання",
        date: off(4),
        time: "12:00",
        dur: 30,
        prio: "med",
        tags: ["Курсова", "Консультація"],
        subs: [],
        done: false,
      },
      {
        id: 14,
        kind: "meet",
        title: "Демо UNIverse: результати спринту 12",
        cat: "UNIverse",
        date: off(7),
        time: "15:00",
        dur: 60,
        prio: "high",
        tags: ["Команда", "Демо"],
        subs: [],
        done: false,
      },
      {
        id: 15,
        kind: "task",
        title: "Прочитати «Clean Architecture», розділ 5",
        cat: "Особисте",
        date: null,
        time: "",
        dur: 60,
        prio: "low",
        tags: ["Читання"],
        subs: [],
        done: false,
      },
      {
        id: 16,
        kind: "task",
        title: "Оновити резюме та профіль на LinkedIn",
        cat: "Особисте",
        date: null,
        time: "",
        dur: 45,
        prio: "low",
        tags: ["Кар’єра"],
        subs: [],
        done: false,
      },
      {
        id: 17,
        kind: "task",
        title: "Рефакторинг модуля сповіщень",
        cat: "Проєкти",
        date: null,
        time: "",
        dur: 120,
        prio: "med",
        tags: ["Frontend"],
        subs: [],
        done: false,
      },
    ],
    habits: [
      {
        id: "h1",
        name: "Вода 2 л",
        goal: "щодня",
        streak: 11,
        week: [1, 1, 1, 1, 0, 0, 0],
      },
      {
        id: "h2",
        name: "Англійська 20 хв",
        goal: "щодня",
        streak: 7,
        week: [1, 1, 1, 1, 0, 0, 0],
      },
      {
        id: "h3",
        name: "Пробіжка / спорт",
        goal: "3 р. на тиждень",
        streak: 2,
        week: [1, 0, 1, 0, 0, 0, 0],
      },
      {
        id: "h4",
        name: "Читання 30 хв",
        goal: "щодня",
        streak: 4,
        week: [0, 1, 1, 1, 0, 0, 0],
      },
      {
        id: "h5",
        name: "Без соцмереж до 12:00",
        goal: "щодня",
        streak: 3,
        week: [0, 0, 1, 1, 0, 0, 0],
      },
    ],
  };
  if (!data.productivity) {
    const personal = state.tasks;
    for (const e of data.events)
      personal.push({
        id: nextId++,
        kind: "meet",
        title: e.title,
        cat: "Особисте",
        date: off(e.d),
        time: timeStr(e.start),
        dur: e.end - e.start,
        prio: "med",
        tags: [e.place].filter(Boolean),
        subs: [],
        done: false,
      });
    data.productivity = {
      personal,
      academic: {},
      habits: state.habits.map((h) => ({ ...h, week: Array(7).fill(0) })),
      points: state.points,
      nextId,
    };
  }
  if (initOnly) return;
  const p = data.productivity;
  const root = host.attachShadow({ mode: "open" });
  portalLanguage.observe(root);
  root.innerHTML = "<style>" + productivityCSS + '</style><div id="app"></div>';
  updateProductivityTheme();
  nextId = p.nextId;
  Object.assign(state, {
    tasks: productivityItems(),
    habits: p.habits,
    points: p.points,
    tab: p.tab || "today",
    taskView: p.taskView || "kanban",
    sel: p.sel || TS,
    month: p.month || state.month,
    variant: p.variant || 1,
  });
  function persist() {
    if (!host.isConnected) return;
    Object.assign(p, {
      personal: state.tasks.filter((t) => t.kind !== "moodle"),
      points: state.points,
      nextId,
      tab: state.tab,
      taskView: state.taskView,
      sel: state.sel,
      month: state.month,
      variant: state.variant,
      group: todayExample,
    });
    for (const t of state.tasks) {
      if (t.kind !== "moodle") continue;
      const i = t.courseId;
      data.planning.days[i] = offsetISO(t.date);
      if (!done(i) && t.done !== (planStatus(i) === 2))
        data.planning.status[i] = t.done ? 2 : 1;
      data.checks[i] = t.subs
        .filter((s) => s.d && s.step != null)
        .map((s) => s.step);
      const { cat, prio, time, dur, tags } = t;
      p.academic[i] = {
        cat,
        prio,
        time,
        dur,
        tags,
        parkedAt: t.parked ? data.planning.days[i] : null,
        extras: t.subs.filter((s) => s.step == null),
      };
    }
    save();
  }
  let lastTab;
  /* ================= Допоміжні ================= */
  const isOver = (t) => !t.parked && !t.done && t.date && t.date < TS;
  const eff = (t) => (isOver(t) ? TS : t.date); // прострочені автоматично переносяться на «Сьогодні»
  const changed = (t) => t.kind === "moodle" && t.orig && t.orig !== t.date;
  const status = (t) =>
    t.done ? "done" : isOver(t) ? "over" : changed(t) ? "chg" : "norm";
  const byTime = (a, b) =>
    (eff(a) || "9").localeCompare(eff(b) || "9") ||
    (a.time || "99").localeCompare(b.time || "99");
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const $ = (s, r = root) => r.querySelector(s);
  const taskById = (id) => state.tasks.find((t) => t.id === +id);
  const fmtDur = (m) =>
    m >= 60
      ? `${Math.floor(m / 60)} год${m % 60 ? " " + (m % 60) + " хв" : ""}`
      : `${m} хв`;

  function visible() {
    const q = state.q.trim().toLowerCase();
    return state.tasks.filter(
      (t) =>
        (!state.cat || t.cat === state.cat) &&
        (!state.prio || t.prio === state.prio) &&
        (!state.tag || t.tags.includes(state.tag)) &&
        (!q ||
          portalLanguage.search(t.title + " " + t.tags.join(" ") + " " + (t.course || ""))
            .includes(q)),
    );
  }
  const tasksOn = (day, list = visible()) =>
    list
      .filter(
        (t) =>
          !t.parked &&
          t.date &&
          (state.tab === "calendar" ? t.date : eff(t)) === day,
      )
      .sort(byTime);

  const ICON = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    spark:
      '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 21a2 2 0 012-2h13"/>',
    folder:
      '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
    check:
      '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 12l3 3 5-6"/>',
    tr: '<path d="M5 8h8M9 5v3M7 13c1.5 3 4 5 7 6M12 8c-.5 4-3 7-7 9M14 20l4-9 4 9M15.5 17h5"/>',
    cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>',
    out: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    left: '<path d="M15 6l-6 6 6 6"/>',
    right: '<path d="M9 6l6 6-6 6"/>',
    flame:
      '<path d="M12 2c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" fill="#F59E0B" stroke="#E0731A"/>',
    filt: '<path d="M3 7h10M17 7h4M3 17h4M11 17h10"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 8a5 5 0 010 8"/>',
    bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
    user: '<circle cx="12" cy="9" r="3.5"/><path d="M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    ok: '<path d="M5 12l5 5 9-10"/>',
    sync: '<path d="M20 11a8 8 0 00-14-4M4 5v4h4M4 13a8 8 0 0014 4M20 19v-4h-4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
    week: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    kan: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="10" rx="1.5"/><rect x="17" y="4" width="4" height="13" rx="1.5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    trophy:
      '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H4v1a4 4 0 004 4M16 6h4v1a4 4 0 01-4 4M12 13v4M8 21h8M10 17h4"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  };
  const ic = (n, s = 18, extra = "") =>
    `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra}>${ICON[n] || ""}</svg>`;

  /* ================= Компоненти ================= */
  function taskTags(t) {
    const tags = [...new Set(t.tags || [])].sort((a,b)=>Number(b===state.tag)-Number(a===state.tag));
    if (!tags.length) return "";
    return `<div class="tags" data-limit="4">${tags.map((tag,i)=>`<button class="tag" data-act="task-tag" data-fold-tag data-value="${esc(tag)}" aria-pressed="${tag===state.tag}" ${i>=4?"hidden":""}>${esc(tag)}</button>`).join("")}${tags.length>4?`<button class="tags-more" data-act="more-tags" aria-label="Показати ще ${tags.length-4} тегів" aria-expanded="false">+${tags.length-4}</button>`:""}</div>`;
  }
  function activeFilters() {
    const items = ["cat","prio","tag"].filter(field=>state[field]);
    if(!items.length)return "";
    return `<div class="filter-strip">${items.map(field=>`<button class="selected-tag" data-act="unfilter" data-field="${field}">${esc(field==="prio"?PRIO[state.prio]:state[field])} ${ic("x",13)}</button>`).join("")}</div>`;
  }
  function card(t, compact = false) {
    const st = status(t),
      done = t.subs.filter((s) => s.d).length;
    const kindBadge =
      t.kind === "moodle"
        ? `<span class="bdg moodle">${ic("cap", 13)} Moodle</span>`
        : t.kind === "meet"
          ? `<span class="bdg meet">${ic("user", 13)} Міт</span>`
          : `<span class="bdg">${t.cat}</span>`;
    const stBadge =
      st === "over"
        ? `<span class="bdg red">${ic("clock", 13)} Прострочено · перенесено на сьогодні</span>`
        : st === "chg"
          ? `<span class="bdg warn">${ic("clock", 13)} Дедлайн змінено</span>`
          : st === "done"
            ? `<span class="bdg green">Виконано</span>`
            : "";
    const prio = `<span class="bdg ${t.prio}">${PRIO[t.prio]}</span>`;
    let when;
    if (changed(t))
      when = `<span class="new">${ic("clock", 12)} ${dshort(t.date)} ${t.time}</span><s>${dshort(t.orig)}</s>`;
    else if (isOver(t))
      when = `<span style="color:var(--red);font-weight:700">було ${dshort(t.date)} ${t.time}</span>`;
    else
      when = `<span>${t.date ? dshort(t.date) : "Без дати"}${t.time ? " · " + t.time : ""}</span>`;
    return `<div class="card ${st} ${compact ? "compact" : ""}" data-act="open" data-id="${t.id}">
    <button class="chk" data-act="toggle" data-id="${t.id}" aria-label="Виконано">${t.done ? ic("ok", 14) : ""}</button>
    ${t.kind === "moodle" ? `<button class="chk" style="right:42px;border-color:var(--line);color:var(--warn)" data-act="edit" data-id="${t.id}" title="Змінити дедлайн локально">${ic("edit", 12)}</button>` : ""}
    <div class="badges" ${t.kind === "moodle" ? 'style="padding-right:62px"' : ""}>${kindBadge}${stBadge}${compact ? "" : prio}</div>
    <div class="ct">${esc(t.title)}</div>
    <div class="meta">${when}<span>${ic("clock", 12)} ${fmtDur(t.dur)}</span>${t.course && !compact ? `<span>${esc(t.course)}</span>` : ""}</div>
    ${t.subs.length ? `<div class="subs-line"><span>${done}/${t.subs.length}</span><div class="prog"><i style="width:${(done / t.subs.length) * 100}%"></i></div></div>` : ""}
    ${taskTags(t)}
  </div>`;
  }
  const cards = (arr, compact) =>
    arr.length
      ? `<div class="grid">${arr.map((t) => card(t, compact)).join("")}</div>`
      : "";

  function calendar(mini) {
    const { y, m } = state.month,
      first = new Date(y, m, 1);
    const lead = (first.getDay() + 6) % 7,
      total = Math.ceil((lead + new Date(y, m + 1, 0).getDate()) / 7) * 7;
    const list = visible();
    let cells = DOW.map((d) => `<div class="cal-dow">${d}</div>`).join("");
    for (let i = 0; i < total; i++) {
      const d = new Date(y, m, 1 - lead + i),
        s = iso(d),
        ts = tasksOn(s, list);
      const cls = [
        "cal-cell",
        d.getMonth() !== m ? "out" : "",
        s === TS ? "today" : "",
        s === state.sel ? "sel" : "",
      ].join(" ");
      let inner;
      if (mini)
        inner = `<span class="dn">${d.getDate()}</span><span class="dots">${ts
          .slice(0, 3)
          .map(
            (t) =>
              `<i class="${t.kind === "meet" && status(t) === "norm" ? "meet" : status(t) === "norm" ? "" : status(t)}"></i>`,
          )
          .join("")}</span>`;
      else
        inner =
          `<span class="dn">${d.getDate()}</span>` +
          ts
            .map(
              (t) =>
                `<div class="ev ${status(t) === "norm" && t.kind === "meet" ? "meet" : status(t)}" data-move="${t.id}" data-act="open" data-id="${t.id}" title="${esc(t.title)}">${grip(t)}<span>${t.time ? t.time + " " : ""}${esc(t.title)}</span></div>`,
            )
            .join("");
      cells += `<div class="${cls}" role="button" tabindex="0" data-act="day" data-day="${s}">${inner}</div>`;
    }
    return `<div class="${mini ? "mini" : ""}">
    <div class="cal-head"><span class="serif">${MONTHS[m]} ${y}</span>
      <div class="cal-nav"><button data-act="mprev" aria-label="Назад">${ic("left", 16)}</button><button data-act="mtoday" style="width:auto;padding:0 10px;font-size:12px">Сьогодні</button><button data-act="mnext" aria-label="Вперед">${ic("right", 16)}</button></div></div>
    <div class="cal-grid">${cells}</div></div>`;
  }

  function dayPanel(withTitle = true) {
    const ts = tasksOn(state.sel);
    return `<div class="panel" id="daypanel"><h3>${withTitle ? dlong(state.sel) : ""}<small>${ts.length} ${ts.length === 1 ? "подія" : "події/задач"}</small></h3>
    ${
      ts.length
        ? ts
            .map((t) => {
              const st = status(t);
              return `<div class="dayrow ${st}" data-act="open" data-id="${t.id}"><span class="tm">${t.time || "—"}</span><span class="bar-c"></span><div style="flex:1;min-width:0"><b>${esc(t.title)}</b><small>${t.kind === "moodle" ? "Moodle · " : t.kind === "meet" ? "Міт · " : ""}${fmtDur(t.dur)}${st === "chg" ? " · дедлайн змінено" : ""}${st === "over" ? " · прострочено" : ""}</small></div></div>`;
            })
            .join("")
        : `<div class="empty">На цей день нічого не заплановано</div>`
    }
    <button class="pill-btn sm" style="margin-top:12px;width:100%;justify-content:center" data-act="new" data-date="${state.sel}">${ic("plus", 14)} Додати на ${dshort(state.sel)}</button></div>`;
  }

  function backlog() {
    const b = visible().filter((t) => (!t.date || t.parked) && !t.done);
    return `<div class="panel"><h3>Беклог <small>${b.length} без дати</small></h3>
    ${b.map((t) => `<div class="dayrow" data-act="open" data-id="${t.id}"><span class="bar-c"></span><div style="flex:1;min-width:0"><b>${esc(t.title)}</b><small>${t.cat} · ${fmtDur(t.dur)}</small></div><button class="pill-btn sm" data-act="plan" data-id="${t.id}">На сьогодні</button></div>`).join("") || '<div class="empty">Беклог порожній</div>'}</div>`;
  }

  const habitArt = {
    h1: [
      "#37a9ed",
      "M12 2C9 7 5 10 5 14a7 7 0 0 0 14 0c0-4-4-7-7-12ZM8 14q0 3 3 4",
    ],
    h2: [
      "#a58aff",
      "M3 5h11M8 3v2M5 9q2 4 6 6M12 5Q11 13 3 17M12 21l5-12 5 12m-8-4h6",
    ],
    h3: ["#f19445", "M2 12h5l4-9 3 18 3-9h5"],
    h4: ["#32b898", "M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5q-6-2-10 1v14"],
    h5: [
      "#ea719d",
      "M18 11V5a2 2 0 0 0-2-2H8M6 8v11a2 2 0 0 0 2 2h8q2 0 2-2M11 18h2M3 3l18 18",
    ],
  };
  function habitsPanel(full) {
    const n = state.habits.filter((h) => h.week[0]).length,
      total = state.habits.length;
    return `<section class="panel rituals ${full ? "extended" : ""}">
 <h3>Звички <small aria-live="polite">${n === total ? "Усе виконано" : n + " з " + total + " сьогодні"}</small></h3>
 <div class="habit-meter" aria-hidden="true">${state.habits.map((_, i) => `<i class="${i < n ? "filled" : ""}"></i>`).join("")}</div>
 ${state.habits
   .map((h) => {
     const active = !!h.week[0],
       [tone, path] = habitArt[h.id] || habitArt.h3,
       streak = h.streak + Number(active);
     return `<div class="habit-row"><button class="hbtn ${active ? "checked" : ""}" data-act="habit" data-id="${h.id}" aria-pressed="${active}" title="${esc(h.goal)} · +5 балів" style="--tone:${tone}">
 <span class="routine-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg></span>
 <span class="routine-name">${esc(h.name)}${full ? `<small>${esc(h.goal)}</small>` : ""}</span>
 <span class="streak-days" aria-label="Серія днів · ${streak}">${streak} дн.</span>
 <span class="tick">${ic("ok", 14)}</span></button>
 ${full ? `<div class="ritual-week">${h.week.map((v, i) => `<span class="${v ? "marked" : ""}">${DOW[i]}</span>`).join("")}</div>` : ""}</div>`;
   })
   .join("")}</section>`;
  }
  function gamePanel(full) {
    const level = Math.max(5, 5 + Math.floor((state.points - 1000) / 500)),
      cap = 1500 + (level - 5) * 500,
      pct = Math.max(0, (state.points - cap + 500) / 5);
    const chapter = level >= 8 ? 5 : level >= 6 ? 4 : 3;
    const stages = [
      "Брама університету",
      "Лекторій",
      "Лабораторія",
      "Архів Каразіна",
      "Бібліотека",
    ];
    return `<section class="panel journey">
 <h3>Шлях до Бібліотеки</h3>
 <div class="xp-banner">
 ${journeyArtwork(host.dataset.theme)}
<button type="button" class="secret-book" data-act="secret-book" aria-label="${data.yuumiBook?'Юмі на книзі':'Зазирнути в книгу'}" aria-pressed="${!!data.yuumiBook}" title="${data.yuumiBook?'Юмі на книзі':'Зазирнути в книгу'}"></button>
 <small>Рівень ${level}</small><strong>Дослідник</strong>
 <span>${state.points.toLocaleString("uk-UA")} / ${cap.toLocaleString("uk-UA")} балів</span>
 </div>
 <div class="xp-track" role="progressbar" aria-label="Прогрес рівня" aria-valuenow="${Math.round(pct)}"><i style="width:${pct}%"></i></div>
 <div class="xp-caption">До рівня ${level + 1} ще ${cap - state.points} балів</div>
 <details class="milestones" ${full ? "open" : ""}><summary>Розділ ${chapter} з 5 · ${stages[chapter - 1]} ${ic("chev", 16)}</summary>
 <div class="story">${stages.map((name, i) => `<div class="chap ${i + 1 < chapter ? "ok" : i + 1 === chapter ? "now" : "lock"}"><span class="node">${i + 1 < chapter ? ic("ok", 12) : i + 1 > chapter ? ic("lock", 11) : i + 1}</span><div><b>${name}</b><small>${i + 1 < chapter ? "Завершено" : i + 1 === chapter ? "Поточний розділ" : "Рівень " + (i === 3 ? 6 : 8)}</small></div></div>`).join("")}</div>
 <div class="awards"><b>Досягнення</b><span>${ic("flame", 16)} 7 днів поспіль</span><span>${ic("trophy", 16)} 10 завдань вчасно</span><span>${ic("lock", 16)} Лабораторний майстер</span></div>
 </details></section>`;
  }
  /* ================= Вкладки ================= */
  const TABS = [
    ["today", "Сьогодні", "sun"],
    ["week", "Тиждень", "week"],
    ["board", "Канбан", "kan"],
    ["calendar", "Календар", "week"],
    ["habits", "Звички", "trophy"],
  ];

  function groups() {
    const L = visible(),
      wk = off(7);
    return [
      {
        k: "backlog",
        title: "Беклог",
        date: null,
        items: L.filter((t) => (!t.date || t.parked) && !t.done),
      },
      {
        k: "today",
        title: "Сьогодні",
        date: TS,
        items: L.filter(
          (t) => !t.parked && t.date && !t.done && eff(t) === TS,
        ).sort(byTime),
      },
      {
        k: "next",
        title: "Найближчі",
        date: off(1),
        items: L.filter(
          (t) => !t.parked && t.date && !t.done && t.date > TS,
        ).sort(byTime),
      },
      {
        k: "done",
        title: "Виконано",
        date: TS,
        items: L.filter((t) => t.done),
      },
    ];
  }

  let todayExample = p.group || "timeline";
  let todayCompletedOpen = false;

  function todayCard(task, showOverdue) {
    const title = esc(task.title);
    const overdue = isOver(task);
    const moodle = task.kind === "moodle";
    const time = task.time ? esc(task.time) : "Час не вказано";
    const deadline = overdue
      ? dshort(task.date) + (task.time ? " · " + time : "")
      : time;
    const progress = task.subs.filter((subtask) => subtask.d).length;
    return `<article class="card today-task ${status(task)}${moodle ? " has-edit" : ""}" data-act="open" data-id="${task.id}">
    <h3 class="ct"><button type="button" class="task-title" data-act="open" data-id="${task.id}">${title}</button></h3>
    <button type="button" class="chk" data-act="toggle" data-id="${task.id}" aria-label="Позначка «Виконано»: ${title}" aria-pressed="${task.done}">${task.done ? ic("ok", 14) : ""}</button>
    ${moodle ? `<button type="button" class="chk today-edit" data-act="edit" data-id="${task.id}" aria-label="Змінити дедлайн у своєму плані: ${title}">${ic("edit", 12)}</button>` : ""}
    <div class="today-task-info">
      <span class="today-deadline${overdue ? " late" : ""}">${overdue && showOverdue ? "Прострочено · " : ""}${deadline}</span>
      ${task.dur ? `<span>${fmtDur(task.dur)}</span>` : ""}
      ${moodle ? "<span>Moodle</span>" : task.kind === "meet" ? "<span>Міт</span>" : ""}
      ${changed(task) ? '<span class="today-changed">Дедлайн змінено у вашому плані</span>' : ""}
      ${task.prio === "high" && !task.done ? "<span>Високий пріоритет</span>" : ""}
      ${task.subs.length ? `<span aria-label="Виконано підзадач: ${progress} з ${task.subs.length}">Підзадачі: ${progress}/${task.subs.length}</span>` : ""}
    </div>
    ${taskTags(task)}
  </article>`;
  }

  function dayCards(items, showOverdue = false) {
    return `<div class="day-card-grid">${items.map((task) => todayCard(task, showOverdue)).join("")}</div>`;
  }

  function viewDayTimeline(planned, overdue) {
    const bands = [
      {
        label: "Ранок",
        time: "до 12:00",
        items: planned.filter((t) => t.time && t.time < "12:00"),
      },
      {
        label: "День",
        time: "12:00–15:59",
        items: planned.filter((t) => t.time >= "12:00" && t.time < "16:00"),
      },
      {
        label: "Вечір",
        time: "від 16:00",
        items: planned.filter((t) => t.time >= "16:00"),
      },
      { label: "Час не вказано", items: planned.filter((t) => !t.time) },
      {
        label: "Прострочені",
        time: "У плані на сьогодні",
        items: overdue,
        overdue: true,
      },
    ];
    return `<div class="day-timeline">${bands
      .filter((band) => band.items.length)
      .map(
        (band) => `<section class="day-band">
    <h2 class="${band.overdue ? "is-overdue" : ""}">${band.label}${band.time ? `<small>${band.time}</small>` : ""}</h2>
    ${dayCards(band.items)}
  </section>`,
      )
      .join("")}</div>`;
  }

  function viewDayContexts(planned, overdue) {
    const contexts = new Map();
    for (const t of [...overdue, ...planned]) {
      const category = t.cat || "Без категорії";
      if (!contexts.has(category)) contexts.set(category, []);
      contexts.get(category).push(t);
    }
    return `<div class="context-board">${[...contexts]
      .sort(([a], [b]) => a.localeCompare(b, "uk"))
      .map(
        ([category, items]) => `<section class="context-zone">
    <h2 class="sec-title">${esc(category)} <span class="cnt">${items.length}</span></h2>
    ${dayCards(items, true)}
  </section>`,
      )
      .join("")}</div>`;
  }

  function viewToday() {
    const tasks = visible();
    const planned = tasksOn(TS, tasks).filter((t) => !t.done && !isOver(t));
    const overdue = tasks.filter(isOver).sort(byTime);
    const done = tasks.filter((t) => t.done && t.date === TS);
    const searching = state.q.trim().length > 0;
    const filtering = Boolean(state.cat || state.prio || state.tag);
    const noMatches =
      filtering && searching
        ? "За запитом і фільтрами немає активних задач."
        : filtering
          ? "Активних задач за вибраними фільтрами немає."
          : "Активних задач за цим запитом немає.";
    const clearLabel =
      filtering && searching
        ? "Скинути пошук і фільтри"
        : filtering
          ? "Скинути фільтри"
          : "Очистити пошук";
    return `<div class="today-layout">
    ${
      planned.length || overdue.length
        ? todayExample === "timeline"
          ? viewDayTimeline(planned, overdue)
          : viewDayContexts(planned, overdue)
        : searching || filtering
          ? `<div class="empty today-no-matches"><span role="status">${noMatches}</span><button class="pill-btn sm" data-act="clear-today-search">${clearLabel}</button></div>`
          : `<div class="empty" role="status">${done.length ? "Усі задачі на сьогодні виконано." : "На сьогодні задач немає."}</div>`
    }
    ${done.length ? `<details class="day-completed" ${todayCompletedOpen ? "open" : ""}><summary>Виконані задачі <span class="cnt">${done.length}</span>${ic("chev", 14, 'aria-hidden="true"')}</summary>${dayCards(done)}</details>` : ""}
  </div>`;
  }

  function viewWeek() {
    const L = visible();
    let out = "";
    for (let i = 0; i < 7; i++) {
      const s = off(i),
        ts = tasksOn(s, L);
      out += `<div><div class="sec-title">${i === 0 ? "Сьогодні · " : ""}${dlong(s)} <span class="cnt">${ts.length}</span>
      <button class="pill-btn sm" style="margin-left:auto;text-transform:none;letter-spacing:0" data-act="new" data-date="${s}">${ic("plus", 12)}</button></div>
      ${ts.length ? cards(ts, true) : '<div class="empty">Вільний день</div>'}</div>`;
    }
    return `<div class="col">${out}</div>`;
  }

  function overview() {
    const week = DOW.map((label, i) => {
      const date = off(i),
        items = state.tasks.filter((t) => !t.parked && t.date === date);
      return {
        label,
        date,
        n: items.length,
        finished: items.filter((t) => t.done).length,
      };
    });
    const max = Math.max(1, ...week.map((d) => d.n)),
      total = week.reduce((n, d) => n + d.n, 0),
      finished = week.reduce((n, d) => n + d.finished, 0);
    const pct = total ? Math.round((finished * 100) / total) : 0;
    const paths = Array.from(
      { length: 20 },
      (_, i) =>
        `<path d="M-10 ${118 - i * 3} C145 ${200 - i * 7} 228 ${-115 + i * 10} 395 ${32 + i * 4} S550 ${200 - i * 7} 710 ${16 + i * 4}"/>`,
    ).join("");
    return `<section class="pulse">
 <svg class="weekly-ink" aria-hidden="true" viewBox="0 0 420 170" fill="none" stroke-linecap="round" stroke-linejoin="round">
 <g stroke="var(--a)" stroke-width="3">
  <path d="M-8 121Q79 62 93 92C105 119 60 132 64 109Q66 99 78 103M3 133Q55 98 51 121Q48 146 103 120L134 100"/>
  <path d="M272 61Q320 5 361 35C387 57 337 81 335 56Q334 46 347 49M315 79Q380 49 429 82"/>
  <path stroke-width="1" d="M-3 117Q83 55 94 88M267 58Q337 -7 369 42M107 126Q146 97 156 101"/>
  <path d="M112 51l-12-10m22 1-4-18m16 16 7-12M306 122l12-23 1 15 14-22"/>
 </g>
 <g transform="rotate(-12 209 84)" stroke="var(--spark)">
  <path stroke-width="5" d="M166 53l27 30m-31-5 31-26m32 1 26 25m-30 4 29-34M158 92Q203 160 260 85Q207 110 158 92Z"/>
  <path stroke-width="1.8" d="M167 59l25 29m34-40 22 32m-75-4-3 19m64-22-2 16M183 100l4 14m12-12 2 18m14-19-2 18m17-22-3 16M157 87q-4 5-1 11m98-16 10 6"/>
  <path stroke="var(--a)" stroke-width="3" d="M211 37l-7-21 15 9 8-17 6 16 16-10-8 21z"/>
 </g>
 <path fill="var(--spark)" d="M46 51l22-25-9 19 21-8-31 30 9-20zM248 146l80-25-49 24 23-1-86 21 52-21z"/>
 <g fill="var(--a)"><circle cx="139" cy="73" r="3"/><circle cx="129" cy="85" r="1.5"/><circle cx="281" cy="93" r="2"/><circle cx="296" cy="83" r="3.5"/></g>
 </svg>
 <svg class="wave" aria-hidden="true" viewBox="0 0 700 160" preserveAspectRatio="none">
 <g class="flow-art">${paths}</g>
 <g class="orbit-art" transform="rotate(-16 340 80)">
 ${Array.from({length:10},(_,i)=>`<ellipse cx="340" cy="80" rx="${66+i*12}" ry="${42+i*5}"/>`).join("")}
 <circle cx="242" cy="42" r="6" fill="currentColor"/><circle cx="453" cy="111" r="4" fill="currentColor"/></g>
 <g class="signal-art">${Array.from({length:9},(_,i)=>`<path d="M30 ${142-i*9}h193l73 -73h94l50 50h190"/>`).join("")}</g>
 <g class="sunset-art"><circle cx="338" cy="76" r="53" stroke="none" fill="currentColor"/>
 ${Array.from({length:11},(_,i)=>`<path d="M120 ${78+i*6}h450"/>`).join("")}</g>
 </svg>
 <div class="pulse-copy"><span class="pulse-date">${ic("week", 16)} 14 – 20 грудня · КС-31</span>
 <h1>Продуктивність</h1>
 <div class="btns"><button class="pill-btn primary" data-act="new" data-date="${state.sel}">${ic("plus", 16)} Нова задача</button>
 <details class="today-actions"><summary class="pill-btn">Інші дії ${ic("chev", 14)}</summary>
 <div class="today-actions-panel">
 <button data-act="sync">${ic("sync", 16)} Оновити з курсів</button>
 <button data-act="io">${ic("link", 16)} Імпорт і експорт .ics</button>
 <div class="moodle-strip">Moodle · демо · ${state.tasks.filter((t) => t.kind === "moodle").length} завдань</div>
 </div></details></div></div>
 <div class="week-pulse">
 <div class="pulse-total"><strong>${pct}<small>%</small></strong><span>За тиждень</span><b>${finished} з ${total} виконано</b></div>
 <div class="pulse-bars">${week
   .map(
     (
       d,
       i,
     ) => `<button data-act="peek-day" data-day="${d.date}" aria-label="${dlong(d.date)}. Виконано ${d.finished} з ${d.n}" style="--delay:${i * 40}ms">
 <span class="amount">${d.n}</span><span class="stem" style="--load:${Math.max(4, (100 * d.n) / max)}%;--filled:${d.n ? (100 * d.finished) / d.n : 0}%"></span><span>${d.label}</span>
 </button>`,
   )
   .join("")}</div></div></section>`;
  }
  function grip(t) {
    return `<button class="move-grip" data-act="move-menu" data-id="${t.id}" aria-label="Перемістити · ${esc(t.title)}" title="Перетягніть або натисніть для вибору дати"><svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor" aria-hidden="true">${[3, 8, 13].map((y) => `<circle cx="4" cy="${y}" r="1.35"/><circle cx="10" cy="${y}" r="1.35"/>`).join("")}</svg></button>`;
  }
  function boardCard(t) {
    return `<article class="card board-card ${status(t)}" data-move="${t.id}" data-act="open" data-id="${t.id}">
 <div class="board-line">${grip(t)}<span class="category">${esc(t.kind === "moodle" ? "Moodle" : t.cat)}</span>
 <span class="priority ${t.prio}" title="${PRIO[t.prio]} пріоритет"></span>
 <button class="chk" data-act="toggle" data-id="${t.id}" aria-label="Виконано" aria-pressed="${t.done}">${t.done ? ic("ok", 14) : ""}</button></div>
 <button class="board-title" data-act="open" data-id="${t.id}">${esc(t.title)}</button>
 ${t.subs.length ? `<div class="subs-line">${t.subs.filter((s) => s.d).length}/${t.subs.length}<div class="prog"><i style="width:${(100 * t.subs.filter((s) => s.d).length) / t.subs.length}%"></i></div></div>` : ""}
 ${taskTags(t)}
 <div class="board-line meta">${ic("clock", 14)}<span>${t.parked || !t.date ? "Без дати" : dshort(t.date) + " " + t.time}</span><span>${fmtDur(t.dur)}</span><button data-act="edit" data-id="${t.id}" title="Редагувати">${ic("edit", 14)}</button></div></article>`;
  }
  function orderCards(items) {
    const rank = (id) => p.order?.indexOf(id) ?? -1;
    return items.sort(
      (a, b) =>
        (rank(a.id) < 0 ? Infinity : rank(a.id)) -
        (rank(b.id) < 0 ? Infinity : rank(b.id)),
    );
  }
  function moveMenu(t) {
    return `<div class="overlay" data-act="close"><div class="modal move-menu">
 <div class="m-head"><h2>Перемістити</h2><button data-act="close" aria-label="Закрити">${ic("x", 20)}</button></div>
 <div class="m-body"><strong>${esc(t.title)}</strong><div class="lane-list">${groups()
   .map(
     (c) =>
       `<button class="pill-btn" data-act="move-lane" data-lane="${c.k}">${c.title}</button>`,
   )
   .join("")}</div>
 <label class="fld">Дата в плані<input type="date" id="move-date" value="${t.date || TS}"></label>
 <button class="pill-btn primary" data-act="move-day">Перенести на дату</button>
 </div></div></div>`;
  }
  function viewBoard() {
    const g = groups();
    for (const c of g) orderCards(c.items);
    const seg = `<div class="seg"><button data-act="tview" data-v="kanban" class="${state.taskView === "kanban" ? "on" : ""}">Канбан</button><button data-act="tview" data-v="list" class="${state.taskView === "list" ? "on" : ""}">Список</button></div>`;
    if (state.taskView === "list")
      return `<div class="col">${seg}${g.map((c) => `<div><div class="sec-title">${c.title} <span class="cnt">${c.items.length}</span></div>${cards(c.items, true) || '<div class="empty">Порожньо</div>'}</div>`).join("")}</div>`;
    return `<div><div class="board-controls">${seg}<small>Тягніть картку або натисніть на крапки, щоб вибрати дату</small></div><div class="kanban">${g.map((c) => `<div class="kcol" data-column="${c.k}"><h4><span>${c.title} · ${c.items.length}</span>${c.k !== "done" ? `<button data-act="new" data-date="${c.date || ""}" aria-label="Додати">${ic("plus", 15)}</button>` : ""}</h4>${c.items.map(boardCard).join("") || '<div class="empty" style="background:var(--paper)">Порожньо</div>'}</div>`).join("")}</div></div>`;
  }

  function viewCalendar() {
    return `<div class="panel month-panel"><small class="calendar-hint">Перетягніть задачу на інший день або натисніть на крапки для вибору дати.</small><div class="month-grid">${calendar(false)}</div>
    <div class="moodle-strip" style="margin:14px 0 0">
      <span>Легенда:</span><span class="ev" style="font-size:12px">задача</span><span class="ev meet" style="font-size:12px">міт</span><span class="ev chg" style="font-size:12px">Moodle · дедлайн змінено</span><span class="ev over" style="font-size:12px">прострочено</span>
      <span style="margin-left:auto"><button class="pill-btn sm" data-act="io">${ic("link", 13)} Імпорт / експорт .ics</button></span></div></div>`;
  }

  function viewHabits() {
    return `<div class="layout" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">${habitsPanel(true)}${gamePanel(true)}</div>`;
  }

  const MAIN = {
    today: viewToday,
    week: viewWeek,
    board: viewBoard,
    calendar: viewCalendar,
    habits: viewHabits,
  };

  /* ============ Бічна панель — різниця між варіантами ============ */
  function side() {
    const v = state.variant,
      mini = `<div class="panel">${calendar(true)}</div>`;
    if (["habits", "board", "calendar"].includes(state.tab)) return "";
    const habits = state.tab === "today" ? habitsPanel() : "";
    const game =
      state.tab === "today" || state.tab === "week" ? gamePanel(false) : "";
    if (v === 1)
      return `${habits}${game}${mini}${state.sel !== TS || state.tab === "calendar" ? dayPanel() : ""}`;
    if (v === 2) return `${habits}${mini}${dayPanel()}`;
    return `${habits}${dayPanel()}${backlog()}`;
  }

  function filters() {
    const tags = [...new Set(state.tasks.flatMap((t) => t.tags))].sort();
    const sel = (id, label, opts, v) =>
      `<label>${label}<select data-f="${id}"><option value="">Усі</option>${opts.map((o) => `<option value="${esc(o[0])}" ${o[0] === v ? "selected" : ""}>${esc(o[1])}</option>`).join("")}</select></label>`;
    return `<div class="filters">${sel(
      "cat",
      "Категорія",
      CATS.map((c) => [c, c]),
      state.cat,
    )}${sel("prio", "Пріоритет", Object.entries(PRIO), state.prio)}${sel(
      "tag",
      "Мітка",
      tags.map((c) => [c, c]),
      state.tag,
    )}
    <button class="pill-btn sm" data-act="clear">Скинути</button></div>`;
  }

  function render(store = true) {
    if (drag) finishDrag(false);
    if (store) persist();
    const completed = $(".day-completed");
    if (completed) todayCompletedOpen = completed.open;
    const keepQ = root.activeElement && root.activeElement.id === "q";
    const caret = keepQ ? root.activeElement.selectionStart : 0;
    const scroll = [".tabs", ".kanban", ".month-grid", ".modal"].map((sel) => [
      sel,
      $(sel)?.scrollLeft || 0,
      $(sel)?.scrollTop || 0,
    ]);
    const sd = side();
    const body = `
    ${overview()}
    <div class="view-tools"><div class="tabs">${TABS.map(([k, n, i]) => `<button class="tab ${state.tab === k ? "on" : ""}" data-act="tab" data-k="${k}">${ic(i, 18)}${n}</button>`).join("")}</div>
    ${["today", "week"].includes(state.tab) ? '<select class="today-layout-choice" data-f="variant" aria-label="Компонування">' + ["Фокус на дні", "Робочий простір", "Календар і план"].map((label, i) => '<option value="' + (i + 1) + '" ' + (i + 1 === state.variant ? "selected" : "") + ">" + label + "</option>").join("") + "</select>" : ""}</div>
    ${
      state.tab !== "habits"
        ? `<div class="searchrow${state.tab === "today" ? " today-filters" : ""}"><label class="search">${ic("search", 18)}<input id="q" ${state.tab === "today" ? 'aria-label="Пошук задач"' : ""} placeholder="Пошук за назвою, міткою або курсом…" value="${esc(state.q)}"></label><button class="sq-btn ${state.showFilters || state.cat || state.prio || state.tag ? "on" : ""}" data-act="filters" aria-label="Фільтри">${ic("filt", 20)}</button>
    ${
      state.tab === "today"
        ? `<select id="today-layout-choice" class="today-layout-choice" aria-label="Групувати задачі">
      <option value="timeline"${todayExample === "timeline" ? " selected" : ""}>За часом</option>
      <option value="context"${todayExample === "context" ? " selected" : ""}>За категоріями</option>
    </select>`
        : ""
    }</div>${state.showFilters ? filters() : ""}`
        : '<div style="height:16px"></div>'
    }
    ${state.tab!=="habits"?activeFilters():""}
    <div class="layout ${sd ? "" : "no-side"}"><div style="min-width:0">${MAIN[state.tab]()}</div>${sd ? `<div class="col">${sd}</div>` : ""}</div>`;
    app.innerHTML =
      '<div class="productivity-surface"' +
      (state.modal ? " inert" : "") +
      ">" +
      body +
      "</div>" +
      modalHtml() +
      (state.toast
        ? '<div class="toast" role="status">' +
          esc(state.toast) +
          (undoMove ? '<button data-act="undo-move">Скасувати</button>' : "") +
          "</div>"
        : "");
    if (lastTab !== state.tab) {
      $(".layout")?.classList.add("fresh");
      $(".pulse-bars")?.classList.add("enter-bars");
    }
    lastTab = state.tab;
    if (state.modal) {
      const modal = $(".modal");
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      (
        modal.querySelector("#f-title:not([readonly])") ||
        modal.querySelector("button")
      )?.focus({ preventScroll: true });
    }
    for (const [sel, x, y] of scroll) {
      const node = $(sel);
      if (node) {
        node.scrollLeft = x;
        node.scrollTop = y;
      }
    }
    if (keepQ && $("#q")) {
      const q = $("#q");
      q.focus();
      q.setSelectionRange(caret, caret);
    }
  }

  /* ================= Модальні вікна ================= */
  function openTask(id) {
    const t = taskById(id);
    state.propose = false;
    state.modal = {
      type: "task",
      isNew: false,
      d: { ...JSON.parse(JSON.stringify(t)), tags: t.tags.join(", ") },
    };
  }
  function openNew(date) {
    state.propose = false;
    state.modal = {
      type: "task",
      isNew: true,
      d: {
        id: null,
        kind: "task",
        title: "",
        cat: state.cat || "Навчання",
        date: date || "",
        orig: null,
        time: "12:00",
        dur: 30,
        prio: "med",
        tags: "",
        subs: [],
        done: false,
      },
    };
  }
  function syncDraft() {
    if (!state.modal || state.modal.type !== "task" || !$("#f-title")) return;
    const d = state.modal.d,
      g = (id) => $("#f-" + id);
    d.title = g("title").value;
    d.cat = g("cat").value;
    d.prio = g("prio").value;
    if (g("date").value !== d.date) d.parked = false;
    d.date = g("date").value || (d.kind === "moodle" ? d.orig : "");
    d.time = g("time").value;
    d.dur = +g("dur").value || 15;
    d.tags = g("tags").value;
  }
  function dayModal() {
    const ts = tasksOn(state.sel);
    return `<div class="overlay" data-act="close"><div class="modal" data-stop="1" style="max-width:480px"><div class="m-head"><div><h1 style="font-size:20px">${dlong(state.sel)}</h1><div class="meta" style="font-family:var(--sans);margin-top:4px">${ts.length ? "Задач і подій: " + ts.length : "Нічого не заплановано"}</div></div><button data-act="close" aria-label="Закрити">${ic("x", 20)}</button></div>
    <div class="m-body" style="gap:0">${
      ts
        .map((t) => {
          const st = status(t);
          return `<div class="dayrow ${st}" data-act="open" data-id="${t.id}"><span class="tm">${t.time || "—"}</span><span class="bar-c"></span><div style="flex:1;min-width:0"><b>${esc(t.title)}</b><small>${t.kind === "moodle" ? "Moodle · " : t.kind === "meet" ? "Міт · " : ""}${fmtDur(t.dur)}${st === "chg" ? " · дедлайн змінено" : ""}${st === "over" ? " · прострочено" : ""}</small></div></div>`;
        })
        .join("") ||
      '<div class="empty">На цей день нічого не заплановано</div>'
    }</div>
    <div class="m-foot" style="justify-content:flex-end"><button class="pill-btn primary" data-act="new" data-date="${state.sel}">${ic("plus", 16)} Додати на ${dshort(state.sel)}</button></div></div></div>`;
  }
  function modalHtml() {
    const m = state.modal;
    if (!m) return "";
    if (m.type === "move") return moveMenu(taskById(m.id));
    if (m.type === "day") return dayModal();
    if (m.type === "io")
      return `<div class="overlay" data-act="close"><div class="modal" data-stop="1"><div class="m-head"><h1 style="font-size:20px">Імпорт і експорт календаря</h1><button data-act="close" aria-label="Закрити">${ic("x", 20)}</button></div>
    <div class="m-body"><button class="opt" data-act="imp">${ic("cap", 22)}<span><b>Імпортувати файл .ics</b><small>Події з файлу буде додано як задачі.</small></span></button>
    <button class="opt" data-act="exp">${ic("week", 22)}<span><b>Завантажити файл .ics</b><small>Файл міститиме всі задачі з датою. Його можна відкрити в Google Календарі або Apple Calendar.</small></span></button>
    <input type="file" id="file" accept=".ics,text/calendar" style="display:none"></div></div></div>`;
    const d = m.d,
      t = d.id ? taskById(d.id) : null,
      mo = d.kind === "moodle",
      ch = mo && d.orig && d.orig !== d.date;
    const over = t && isOver({ ...t, date: d.date });
    const cls = over ? "over" : ch ? "chg" : "";
    return `<div class="overlay" data-act="close"><div class="modal ${cls}" data-stop="1">
    <div class="m-head"><div><div class="badges" style="margin-bottom:6px">${mo ? `<span class="bdg moodle">${ic("cap", 13)} Moodle · ${esc(d.course || "")}</span>` : ""}${ch ? `<span class="bdg warn">Дедлайн змінено</span>` : ""}${over ? `<span class="bdg red">Прострочено</span>` : ""}</div>
      <h1 style="font-size:20px">${m.isNew ? "Нова задача" : "Редагувати задачу"}</h1></div><button data-act="close" aria-label="Закрити">${ic("x", 20)}</button></div>
    <div class="m-body">
    ${
      mo
        ? ch
          ? `<div class="notice">${ic("clock", 18)}<div><b>Дедлайн змінено лише у вашому плані</b><br>Дата в Moodle: <b>${dshort(d.orig)}</b>. У вашому плані: <b>${dshort(d.date)} ${d.time}</b>.
        <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="pill-btn sm" data-act="reset">Відновити дату з Moodle</button><button class="pill-btn sm" data-act="propose">Запропонувати зміни викладачу</button></div></div></div>`
          : `<div class="notice" style="background:var(--soft);border-color:var(--line);color:var(--a)">${ic("link", 18)}<div>Дата з Moodle. Зміни тут діють лише у вашому плані.
        <div style="margin-top:8px"><button class="pill-btn sm" data-act="propose">Запропонувати зміни викладачу</button></div></div></div>`
        : ""
    }
    ${over ? `<div class="notice red">${ic("clock", 18)}<div>Дедлайн минув ${dshort(d.date)}. Задача залишається у вкладці «Сьогодні» до виконання.</div></div>` : ""}
    ${state.propose ? `<label class="fld">Повідомлення викладачу<textarea id="f-prop" rows="3">Доброго дня! Прошу розглянути можливість перенесення дедлайну до ${dshort(d.date)} — у команди збіг із захистом курсової.</textarea></label><div><button class="pill-btn sm primary" data-act="sendprop">Імітувати надсилання</button></div>` : ""}
    <label class="fld">Назва задачі<input id="f-title" aria-describedby="f-title-error" ${mo ? "" : "required"} value="${esc(d.title)}" ${mo ? "readonly" : ""} placeholder="Наприклад, підготувати слайди"><small id="f-title-error" class="title-error" role="alert"></small></label>
    <div class="row2"><label class="fld">Категорія<select id="f-cat">${CATS.map((c) => `<option ${c === d.cat ? "selected" : ""}>${c}</option>`).join("")}</select></label>
      <label class="fld">Пріоритет<select id="f-prio">${Object.entries(PRIO)
        .map(
          ([k, v]) =>
            `<option value="${k}" ${k === d.prio ? "selected" : ""}>${v}</option>`,
        )
        .join("")}</select></label></div>
    <div class="row3"><label class="fld">${mo ? "Дедлайн у вашому плані" : "Дата"}<input type="date" id="f-date" value="${d.date || ""}"></label>
      <label class="fld">Час<input type="time" id="f-time" value="${d.time || ""}"></label>
      <label class="fld">Тривалість, хв<input type="number" id="f-dur" min="5" step="5" value="${d.dur}"></label></div>
    <label class="fld">Мітки (через кому)<input id="f-tags" value="${esc(d.tags)}" placeholder="Курсова, Frontend…"></label>
    <div class="fld">Підзадачі${d.subs.map((s, i) => `<div class="sub-row ${s.d ? "d" : ""}"><input type="checkbox" ${s.d ? "checked" : ""} data-act="subtoggle" data-i="${i}"><span>${esc(s.t)}</span><button ${s.step != null ? "hidden" : ""} data-act="subdel" data-i="${i}" aria-label="Видалити підзадачу: ${esc(s.t)}">${ic("x", 14)}</button></div>`).join("")}
      <div style="display:flex;gap:8px"><input id="f-sub" style="flex:1" aria-label="Назва підзадачі" placeholder="Назва підзадачі"><button class="pill-btn sm" data-act="subadd" aria-label="Додати підзадачу">${ic("plus", 13)}</button></div></div>
    </div>
    <div class="m-foot"><div>${!m.isNew && !mo ? `<button class="pill-btn sm" style="color:var(--red)" data-act="del">Видалити задачу</button>` : mo ? `<button class="pill-btn sm" data-act="learn" data-id="${d.id}">Відкрити в «Навчанні»</button>` : ""}</div>
      <div style="display:flex;gap:8px"><button class="pill-btn" data-act="close">Скасувати</button><button class="pill-btn primary" data-act="save">Зберегти</button></div></div></div></div>`;
  }

  /* ================= Імпорт / експорт ICS ================= */
  function exportIcs() {
    const z = (s) => s.replace(/-/g, ""),
      L = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//UNIverse//Productivity//UK",
      ];
    state.tasks
      .filter((t) => t.date && !t.parked)
      .forEach((t) => {
        const tm = (t.time || "09:00").replace(":", "") + "00";
        L.push(
          "BEGIN:VEVENT",
          `UID:universe-${t.id}@universe.local`,
          `DTSTART:${z(t.date)}T${tm}`,
          `SUMMARY:${t.title.replace(/[\r\n,;]/g, " ")}`,
          `DESCRIPTION:${t.cat} / ${t.tags.join(" ")}`,
          "END:VEVENT",
        );
      });
    L.push("END:VCALENDAR");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([L.join("\r\n")], { type: "text/calendar" }),
    );
    a.download = "universe-productivity.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function importIcs(text) {
    let n = 0;
    text
      .split("BEGIN:VEVENT")
      .slice(1)
      .forEach((b) => {
        const sm = /SUMMARY:(.+)/.exec(b),
          ds = /DTSTART[^:]*:(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/.exec(b);
        if (!sm || !ds) return;
        const day = ds[1] + "-" + ds[2] + "-" + ds[3];
        if (iso(parse(day)) !== day || +ds[4] > 23 || +ds[5] > 59) return;
        state.tasks.push({
          id: nextId++,
          kind: "task",
          title: sm[1].trim(),
          cat: "Навчання",
          date: `${ds[1]}-${ds[2]}-${ds[3]}`,
          time: ds[4] ? `${ds[4]}:${ds[5]}` : "",
          dur: 60,
          prio: "med",
          tags: ["Імпорт"],
          subs: [],
          done: false,
        });
        n++;
      });
    state.modal = null;
    toast(
      n
        ? `Імпортовано подій: ${n}`
        : "З цього файлу .ics не вдалося додати події. Спробуйте інший файл календаря.",
    );
  }

  /* ================= Події ================= */
  function toast(msg, allowUndo = false) {
    if (!allowUndo) undoMove = null;
    state.toast = msg;
    render();
    clearTimeout(toast.t);
    toast.t = setTimeout(
      () => {
        state.toast = "";
        const e = $(".toast");
        if (e) e.remove();
      },
      allowUndo ? 6000 : 2600,
    );
  }
  function handle(act, el) {
    const id = el.dataset.id,
      m = state.modal;
    if (
      undoMove &&
      ["habit", "plan", "del", "save", "sync", "subtoggle"].includes(act)
    ) {
      undoMove = null;
      state.toast = "";
    }
    switch (act) {
      case "peek-day":
        state.tab = "calendar";
        return handle("day", el);
      case "move-menu":
        state.modal = { type: "move", id: +id };
        break;
      case "move-lane":
        return moveTask(m.id, el.dataset.lane);
      case "move-day":
        return moveTask(m.id, null, $("#move-date").value);
      case "undo-move":
        return revertMove();
      case "open": {
        const t = taskById(id);
        if (t.kind === "moodle") return assignment(t.courseId);
        openTask(id);
        break;
      }
      case "edit":
        openTask(id);
        break;
      case "learn":
        return assignment(taskById(id).courseId);
      case "back":
        state.page = null;
        break;
      case "toggle": {
        const prev = positions();
        const t = taskById(id);
        if (t.kind === "moodle" && done(t.courseId))
          return toast("Роботу вже здано в курсі");
        t.done = !t.done;
        if (t.done) t.parked = false;
        const p = { high: 20, med: 15, low: 10 }[t.prio];
        state.points += t.done ? p : -p;
        toast(
          t.done
            ? `Виконано · +${p} балів`
            : `Задачу знову відкрито · −${p} балів`,
        );
        slideCards(prev);
        return;
      }
      case "tab":
        state.tab = el.dataset.k;
        state.sel = TS;
        break;
      case "day":
        state.sel = el.dataset.day;
        if (state.tab === "calendar") state.modal = { type: "day" };
        const dd = parse(state.sel);
        {
          state.month = { y: dd.getFullYear(), m: dd.getMonth() };
        }
        break;
      case "mprev":
        state.month.m--;
        if (state.month.m < 0) {
          state.month = { y: state.month.y - 1, m: 11 };
        }
        break;
      case "mnext":
        state.month.m++;
        if (state.month.m > 11) {
          state.month = { y: state.month.y + 1, m: 0 };
        }
        break;
      case "mtoday":
        state.month = { y: 2026, m: 11 };
        state.sel = TS;
        break;
      case "new":
        openNew(el.dataset.date);
        break;
      case "plan": {
        taskById(id).parked = false;
        const t = taskById(id);
        t.date = TS;
        break;
      }
      case "habit": {
        const h = state.habits.find((x) => x.id === id);
        h.week[0] = h.week[0] ? 0 : 1;
        state.points += h.week[0] ? 5 : -5;
        const expanded = $(".milestones")?.open;
        const old = $(".xp-track i")?.style.width;
        render();
        const row = $('.hbtn[data-id="' + id + '"]');
        row?.focus({ preventScroll: true });
        const details = $(".milestones");
        if (details) details.open = expanded;
        if (
          !host.classList.contains("quiet") &&
          !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
        ) {
          const track = $(".xp-track i");
          if (track && old)
            track.animate?.([{ width: old }, { width: track.style.width }], {
              duration: 350,
              easing: "ease-out",
            });
          row?.classList.add("tapped");
        }
        return;
      }
      case "tview":
        state.taskView = el.dataset.v;
        break;
      case "collapse":
        state.collapsed = !state.collapsed;
        break;
      case "nav":
        if (el.dataset.n === "Продуктивність") state.page = null;
        else
          return toast("Розділ «" + el.dataset.n + "» — поза межами прототипу");
        break;
      case "sync":
        state.tasks = productivityItems();
        return toast("Завдання оновлено з локальних курсів Canvas");
      case "io":
        state.modal = { type: "io" };
        break;
      case "more-tags":
        return toggleTagRow(el);
      case "task-tag":
        state.tag=state.tag===el.dataset.value?"":el.dataset.value;
        break;
      case "unfilter":
        state[el.dataset.field]="";
        break;
      case "filters":
        state.showFilters = !state.showFilters;
        break;
      case "clear-today-search":
        state.cat = state.prio = state.tag = state.q = "";
        render();
        $("#q").focus();
        return;
      case "clear":
        state.cat = state.prio = state.tag = state.q = "";
        break;
      case "close":
        state.modal = null;
        break;
      case "exp":
        exportIcs();
        return toast("Файл .ics завантажено");
      case "imp":
        $("#file").click();
        return;
      case "propose":
        syncDraft();
        state.propose = true;
        break;
      case "sendprop":
        state.propose = false;
        state.modal = null;
        render();
        return toast("Демо завершено. Повідомлення викладачу не надіслано.");
      case "reset":
        syncDraft();
        m.d.parked = false;
        m.d.date = m.d.orig;
        m.d.time = "23:59";
        break;
      case "subtoggle":
        syncDraft();
        m.d.subs[+el.dataset.i].d = el.checked;
        break;
      case "subdel":
        syncDraft();
        if (m.d.subs[+el.dataset.i].step != null) return;
        m.d.subs.splice(+el.dataset.i, 1);
        break;
      case "subadd": {
        syncDraft();
        const i = $("#f-sub");
        if (i.value.trim()) m.d.subs.push({ t: i.value.trim(), d: false });
        break;
      }
      case "del":
        state.tasks = state.tasks.filter((t) => t.id !== m.d.id);
        state.modal = null;
        render();
        return toast("Задачу видалено");
      case "save": {
        syncDraft();
        const d = m.d;
        if (!d.title.trim()) {
          const title = $("#f-title");
          title.setAttribute("aria-invalid", "true");
          $("#f-title-error").textContent = "Введіть назву задачі.";
          title.focus();
          return;
        }
        const out = {
          ...d,
          title: d.title.trim(),
          date: d.date || null,
          tags: d.tags
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        };
        if (m.isNew) {
          out.id = nextId++;
          state.tasks.push(out);
        } else state.tasks[state.tasks.findIndex((t) => t.id === out.id)] = out;
        state.modal = null;
        render();
        return toast(
          out.kind === "moodle" && out.orig !== out.date
            ? "Дедлайн збережено у вашому плані. Дата в Moodle лишилася без змін."
            : "Задачу збережено.",
        );
      }
    }
    render();
    if (act === "day" && innerWidth < 900) {
      const p = $("#daypanel");
      if (p) p.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    }
  }

  const app = $("#app");
  let undoMove = null,
    drag = null;
  function positions() {
    const layout = new Map();
    if (
      !host.classList.contains("quiet") &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      for (const el of root.querySelectorAll("[data-move]")) {
        const b = el.getBoundingClientRect();
        if (b.bottom >= 0 && b.top < innerHeight)
          layout.set(el.dataset.move, b);
      }
    }
    return layout;
  }
  function slideCards(previous) {
    if (!previous.size) return;
    for (const el of root.querySelectorAll("[data-move]")) {
      const prev = previous.get(el.dataset.move);
      if (!prev) continue;
      const now = el.getBoundingClientRect(),
        x = prev.left - now.left,
        y = prev.top - now.top;
      if ((!x && !y) || Math.abs(y) > innerHeight || Math.abs(x) > innerWidth)
        continue;
      el.animate?.(
        [
          { transform: "translate(" + x + "px," + y + "px)", opacity: 0.55 },
          { transform: "translate(0px,0px)", opacity: 1 },
        ],
        { duration: 320, easing: "cubic-bezier(.2,.75,.24,1)" },
      );
    }
  }
  function moveTask(id, lane, date, before = null) {
    const t = taskById(id);
    state.modal = null;
    if (!t) return render();
    if (t.kind === "moodle" && done(t.courseId))
      return toast("Роботу вже здано в курсі");
    const old = groups().find((c) => c.items.includes(t))?.k;
    const snapshot = {
      id,
      task: { ...t },
      order: p.order,
      points: state.points,
      plan: data.planning.status[t.courseId],
      month: state.month,
      sel: state.sel,
    };
    if (lane) {
      if (lane !== old) {
        const complete = lane === "done";
        if (complete !== t.done)
          state.points +=
            (complete ? 1 : -1) * { high: 20, med: 15, low: 10 }[t.prio];
        t.done = complete;
        t.parked = lane === "backlog" && t.kind === "moodle";
        if (lane === "backlog" && !t.parked) t.date = null;
        if (lane === "today") t.date = TS;
        if (lane === "next" && (!t.date || t.date <= TS)) t.date = off(1);
      }
      const items = orderCards(state.tasks.filter((x) => x !== t));
      const pos = items.findIndex((x) => x.id === before);
      items.splice(pos < 0 ? items.length : pos, 0, t);
      p.order = items.map((x) => x.id);
    } else {
      if (!date || (date === t.date && !t.parked)) return render();
      t.date = date;
      t.parked = false;
      state.sel = date;
      const d = parse(date);
      state.month = { y: d.getFullYear(), m: d.getMonth() };
    }
    const prev = positions();
    undoMove = snapshot;
    const title = lane ? groups().find((c) => c.k === lane).title : dlong(date);
    toast("Переміщено · " + title, true);
    slideCards(prev);
    const target = $('[data-move="' + id + '"]');
    target?.classList.add("landed");
    target?.scrollIntoView?.({
      block: "nearest",
      inline: "nearest",
      behavior: host.classList.contains("quiet") ? "instant" : "auto",
    });
  }
  function revertMove() {
    if (!undoMove) return;
    const prev = positions();
    const u = undoMove;
    undoMove = null;
    Object.assign(taskById(u.id), u.task, { parked: !!u.task.parked });
    if (u.task.kind === "moodle")
      data.planning.status[u.task.courseId] = u.plan;
    p.order = u.order;
    state.points = u.points;
    state.month = u.month;
    state.sel = u.sel;
    toast("Переміщення скасовано");
    slideCards(prev);
  }
  function findDrop() {
    const a = drag;
    if (!a || !a.ghost) return;
    const node = root.elementFromPoint?.(a.x, a.y) || a.hit;
    const zone = node?.closest(
      a.lane ? "[data-column]" : ".month-grid .cal-cell",
    );
    const items =
      zone && a.lane ? [...zone.querySelectorAll("[data-move]")] : [];
    const before = items.find((el) => {
      const b = el.getBoundingClientRect();
      return el !== a.el && a.y < b.top + b.height / 2;
    });
    if (zone === a.zone && before === a.before) return;
    a.zone?.classList.remove("drop-here");
    a.before?.classList.remove("insert-before");
    a.zone = zone;
    a.before = before;
    zone?.classList.add("drop-here");
    before?.classList.add("insert-before");
  }
  function cancelKey(e) {
    if (e.key === "Escape") finishDrag(false);
  }
  function panDrag() {
    const a = drag;
    if (!a?.ghost) return;
    if (!host.isConnected) {
      finishDrag(false);
      return;
    }
    const rail = a.rail;
    const b = rail.getBoundingClientRect();
    const edge = (n, lo, hi) => (n < lo + 38 ? -12 : n > hi - 38 ? 12 : 0);
    const dx = edge(a.x, b.left, b.right),
      dy = edge(a.y, 0, innerHeight);
    if (dx) rail.scrollLeft += dx;
    if (dy) window.scrollBy(0, dy);
    if (dx || dy) findDrop();
    a.raf = requestAnimationFrame(panDrag);
  }
  function finishDrag(commit) {
    const a = drag;
    if (!a) return;
    drag = null;
    if (a.el.hasPointerCapture?.(a.pid)) a.el.releasePointerCapture(a.pid);
    if (!a.ghost) return;
    window.removeEventListener("keydown", cancelKey);
    cancelAnimationFrame(a.raf);
    a.ghost.remove();
    a.el.classList.remove("lifted");
    host.classList.remove("moving");
    a.zone?.classList.remove("drop-here");
    a.before?.classList.remove("insert-before");
    const block = (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    app.addEventListener("click", block, { capture: true, once: true });
    setTimeout(() => app.removeEventListener("click", block, true), 120);
    if (commit && a.zone) {
      if (
        a.zone === a.el.closest("[data-column]") &&
        ((!a.before && !a.el.nextElementSibling) ||
          a.before === a.el.nextElementSibling)
      )
        return;
      moveTask(
        a.id,
        a.zone.dataset.column,
        a.zone.dataset.day,
        a.before ? +a.before.dataset.move : null,
      );
    }
  }
  app.addEventListener("pointerdown", (e) => {
    const el = e.target.closest("[data-move]");
    if (
      !el ||
      drag ||
      e.button !== 0 ||
      e.isPrimary === false ||
      e.target.closest("button:not(.move-grip,.board-title)")
    )
      return;
    if (e.pointerType === "touch" && !e.target.closest(".move-grip")) return;
    drag = {
      el,
      id: +el.dataset.move,
      lane: !!el.closest(".kanban"),
      rail: el.closest(".kanban,.month-grid"),
      pid: e.pointerId,
      x: e.clientX,
      y: e.clientY,
    };
  });
  app.addEventListener("pointermove", (e) => {
    const a = drag;
    if (!a || e.pointerId !== a.pid) return;
    if (!a.ghost) {
      if (Math.hypot(a.x - e.clientX, a.y - e.clientY) < 5) return;
      a.el.setPointerCapture?.(e.pointerId);
      window.addEventListener("keydown", cancelKey);
      a.ghost = document.createElement("div");
      a.ghost.className = "moving-task";
      a.ghost.textContent = taskById(a.id).title;
      root.appendChild(a.ghost);
      a.el.classList.add("lifted");
      host.classList.add("moving");
      a.raf = requestAnimationFrame(panDrag);
    }
    e.preventDefault();
    a.hit = e.target;
    a.x = e.clientX;
    a.y = e.clientY;
    a.ghost.style.transform = `translate3d(${Math.max(5, Math.min(a.x + 14, innerWidth - 230))}px,${Math.max(0, Math.min(a.y + 12, innerHeight - 82))}px,0) rotate(-2deg)`;
    findDrop();
  });
  app.addEventListener("pointerup", (e) => {
    if (e.pointerId !== drag?.pid) return;
    if (drag.ghost) {
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.hit = e.target;
      findDrop();
    }
    finishDrag(true);
  });
  for (const name of ["lostpointercapture", "pointercancel"])
    app.addEventListener(name, (e) => {
      if (e.target === drag?.el || name === "pointercancel") finishDrag(false);
    });
  app.addEventListener("pointerleave", () => {
    if (!drag?.ghost) finishDrag(false);
  });

  app.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    if (el.classList.contains("overlay") && e.target !== el) return; // клік усередині модалки не закриває її
    if (el.type === "checkbox") return;
    if(el.dataset.act==="secret-book"){
      if(host.dataset.theme!=="jinx") return;
      data.yuumiBook=!data.yuumiBook;
      syncJourneyArtwork(host);
      el.setAttribute("aria-pressed",String(data.yuumiBook));
      el.title=data.yuumiBook?"Юмі на книзі":"Зазирнути в книгу";
      el.setAttribute("aria-label",el.title);
      save();
      return;
    }
    handle(el.dataset.act, el);
  });
  app.addEventListener("change", (e) => {
    const t = e.target;
    if (t.type === "checkbox" && t.dataset.act) return handle(t.dataset.act, t);
    if (t.id === "today-layout-choice") {
      todayExample = t.value;
      render();
      $("#today-layout-choice").focus();
      return;
    }
    if (t.dataset.f) {
      state[t.dataset.f] = t.dataset.f === "variant" ? +t.value : t.value;
      render();
    }
    if (t.id === "f-date") {
      syncDraft();
      render();
    }
    if (t.id === "file" && t.files[0])
      t.files[0]
        .text()
        .then(importIcs)
        .catch(() => toast("Не вдалося прочитати файл"));
  });
  app.addEventListener("input", (e) => {
    const field = e.target;
    if (field.id === "q") {
      state.q = field.value;
      render(false);
    }
    if (field.id === "f-title" && field.value.trim()) {
      field.removeAttribute("aria-invalid");
      $("#f-title-error").textContent = "";
    }
  });
  app.addEventListener("keydown", (e) => {
    if (e.target.id === "f-sub" && e.key === "Enter") {
      e.preventDefault();
      handle("subadd", e.target);
    }
  });
  app.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (state.modal) {
      state.modal = null;
      render();
      return;
    }
    const actions = e.target.closest(".today-actions[open]");
    if (actions) {
      actions.open = false;
      actions.querySelector("summary").focus();
    }
  });

  app.addEventListener("keydown", (e) => {
    if (e.target.matches(".cal-cell") && ["Enter", " "].includes(e.key)) {
      e.preventDefault();
      e.target.click();
    }
  });
  const intent = productivityIntent;
  productivityIntent = null;
  if (intent === "new") openNew(TS);
  else if (typeof intent === "number" && taskById(intent)) openTask(intent);
  else if (typeof intent === "string" && MAIN[intent]) state.tab = intent;
  render();
}
