const $ = (s) => document.querySelector(s),
  icons = {
    home: "M5 3h4a2 2 0 0 1 2 2v6H3V5a2 2 0 0 1 2-2ZM15 3h4a2 2 0 0 1 2 2v3h-6zM3 15h8v6H5a2 2 0 0 1-2-2zM15 12h6v7a2 2 0 0 1-2 2h-4z",
    book: "M12 6Q8 3 2.5 4.5V19Q8 17.5 12 20q4-2.5 9.5-1V4.5Q16 3 12 6v14",
    plan: "M9 4H5a2 2 0 0 0-2 2v13q0 2 2 2h14q2 0 2-2V6q0-2-2-2h-4M9 3h6v4H9zM8 14l3 3 5-6",
    trend: "M3 4v16h18M6 15l5-5 3 3 6-7m-5 0h5v5",
    parallel: "M3 5h5v5H3zM16 5h5v5h-5zM9.5 15h5v5h-5zM8 7.5h8M12 7.5V15",
    activity: "M2 12h5l3-9 4 18 3-9h5",
    cal: "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 14h1m4 0h1m-6 3h1",
    compass:
      "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2.5 5.5L8 16l2.5-5.5z",
    bell: "M5.5 10a6.5 6.5 0 0 1 13 0c0 4 1.5 5.5 2 7H3.5c.5-1.5 2-3 2-7ZM10 20q2 2 4 0",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    right: "m9 6 6 6-6 6",
    left: "m15 6-6 6 6 6",
    close: "M6 6l12 12M6 18 18 6",
    clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
    code: "m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
    db: "M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0",
    cpu: "M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3m6 4h-2m2 6h-2M9 19v3m6-3v3M3 9h2m-2 6h2",
    globe:
      "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-8 10 0 20 8-10 0-20",
    file: "M6 2.5h8l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4q0-1.5 1-1.5ZM14 3v5h5M9 12h6m-6 4h4",
    save: "M6 3h12v18l-6-4-6 4z",
    moon: "M20 15A9 9 0 0 1 9 3a9.2 9.2 0 1 0 11 12Z",
    star: "m12 2 2.8 6.5 7.2.9-5.3 4.9 1.4 7L12 18l-6.1 3.3 1.4-7L2 9.4l7.2-.9z",
    cap: "m2 9 10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-2v8",
  };
function I(k, s = 20) {
  return (
    '<svg width="' +
    s +
    '" height="' +
    s +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[k] +
    '"/></svg>'
  );
}
const logo =
  '<svg width="39" height="39" viewBox="0 0 40 40"><circle cx="20" cy="20" r="14.5" fill="#694cf0"/><g transform="rotate(-32 20 20)" fill="none"><ellipse cx="20" cy="20" rx="20" ry="6" stroke="var(--paper)" stroke-width="4"/><ellipse cx="20" cy="20" rx="20" ry="6" stroke="#694cf0" stroke-width="2"/></g><path d="M5 1l1.6 4L11 6 6.6 7.5 5 12 3.5 7.5 0 6l3.5-1z" fill="#987fff"/></svg>UniVerse';
const nav = ["Головна", "Навчання", "Продуктивність", "Можливості"],
  navIcons = ["home", "book", "plan", "compass"],
  courses = [
    "Алгоритми та структури даних",
    "Організація баз даних",
    "Іноземна мова",
    "Архітектура комп’ютерів",
    "Паралельні обчислення",
    "Фізичне виховання",
  ],
  teacher = [
    "О. Коваленко",
    "І. Мельник",
    "Л. Бондар",
    "М. Павленко",
    "А. Кравець",
    "В. Мороз",
  ],
  colors = [
    "#ede8ff #7050de",
    "#d9f5ee #09826b",
    "#ffebda #c96521",
    "#dfeeff #376bd9",
    "#ffdfec #b83976",
    "#f9edbb #9c7510",
  ],
  symbols = ["code", "db", "globe", "cpu", "parallel", "activity"],
  // Stable assignment IDs keep existing drafts, links and plans intact.
  assignments = [
    [0,0,1,"Лабораторна робота №5","Реалізуйте сортування злиттям. Порівняйте час виконання для трьох масивів різного розміру.",["Реалізувати алгоритм","Порівняти три масиви","Додати висновки"]],
    [1,1,0,"Проєктування бази даних","Побудуйте ER-діаграму бібліотеки та опишіть зв’язки між сутностями.",["Виділити сутності","Побудувати ER-діаграму","Описати зв’язки"]],
    [2,3,2,"Academic writing","Write a 200-word abstract for your course project.",["Describe the problem","Summarize findings","Check the word count"]],
    [3,4,1,"Тест з архітектури ПК","Опишіть відмінності між кешем L1 і L2.",["Описати L1","Описати L2","Порівняти швидкість"]],
    [4,7,0,"Робота з потоками","Порівняйте послідовний та паралельний пошук у масиві.",["Виконати послідовний пошук","Виконати паралельний пошук","Порівняти результати"]],
    [5,9,2,"Щоденник тренувань","Опишіть тренування за минулий тиждень.",["Зібрати записи за тиждень","Вказати тривалість","Підбити підсумки"]],
    [0,5,2,"Обхід графа в ширину","Покажіть порядок обходу графа з ребрами A–B, A–C, B–D, C–E. Почніть з A, сусідів розглядайте за абеткою.",["Намалювати граф","Записати стан черги","Перевірити порядок"]],
    [1,6,1,"Запити SQL · JOIN","Для таблиць книг і авторів напишіть запити INNER та LEFT JOIN. Поясніть, що буде з авторами без книг.",["Створити тестові рядки","Виконати обидва запити","Порівняти результати"]],
    [2,7,0,"Email to a supervisor","Write a 120-word email asking your supervisor for feedback on a research proposal. Include a subject line and a suggested deadline.",["Choose a subject","Describe the proposal","Proofread the request"]],
    [3,8,2,"Адресація пам’яті","Для сторінки розміром 4 КіБ поділіть адресу 0x23A7 на номер сторінки та зміщення. Поясніть обчислення.",["Перевести адресу","Виділити зміщення","Перевірити результат"]],
    [4,10,1,"Синхронізація потоків","Покажіть на псевдокоді, як два потоки змінюють спільний лічильник. Усуньте стан гонитви за допомогою м’ютекса.",["Описати конфлікт","Виділити критичну секцію","Перевірити лічильник"]],
    [5,11,0,"План активності на тиждень","Складіть календар звичних активностей на тиждень. Позначте тривалість кожної та дні відпочинку.",["Вибрати активності","Розподілити за днями","Порахувати загальний час"]],
    [0,12,0,"Аналіз складності пошуку","Порівняйте кількість кроків лінійного та бінарного пошуку для трьох відсортованих масивів.",["Вибрати розміри масивів","Скласти таблицю кроків","Вказати асимптотику"]],
    [1,13,2,"Нормалізація до 3НФ","Розкладіть таблицю замовлень із полями номер, клієнт, телефон, товар і кількість на пов’язані таблиці у третій нормальній формі.",["Знайти залежності","Визначити ключі","Показати схему"]],
    [2,14,1,"Project pitch","Prepare a two-minute pitch for a campus app. Describe the problem, demonstrate one feature and suggest a next step.",["Introduce the audience","Explain the feature","Time the pitch"]],
    [3,15,0,"Конвеєр процесора","Накресліть часову діаграму виконання трьох незалежних команд у п’ятистадійному конвеєрі.",["Назвати стадії","Побудувати діаграму","Порахувати такти"]],
    [4,16,2,"Закон Амдала","Обчисліть теоретичне прискорення для 2, 4 та 8 ядер, якщо 20% програми виконується послідовно.",["Записати формулу","Обчислити три значення","Пояснити межу прискорення"]],
    [5,17,1,"Аналіз щоденника","За записами за два тижні порівняйте тривалість активності та опишіть відмінності між тижнями.",["Зібрати записи","Скласти порівняння","Написати висновок"]],
  ].map(([subject, deadline, initial, title, description, steps]) =>
    ({subject, deadline, initial, title, description, steps})),
  subjectOf = id => assignments[id].subject,
  tasks = assignments.map(a => a.title),
  desc = assignments.map(a => a.description),
  due = assignments.map(a => a.deadline),
  taskIds = assignments.map((_, i) => i).sort((a,b) => due[a] - due[b]),
  courseTasks = courses.map((_, c) => taskIds.filter(t => subjectOf(t) === c)),
  nextWork = c => courseTasks[c].find(t => !done(t)) ?? courseTasks[c][0],
  grades = [18, 20, 17, 19, 16, 20],
  topics = [
    "Дерева та графи",
    "Нормалізація таблиць",
    "Ділове листування",
    "Ієрархія пам’яті",
    "Синхронізація потоків",
    "Розминка",
  ],
  week = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"],
  times = ["08:30", "10:10", "11:50", "13:30"],
  ends = ["09:50", "11:30", "13:10", "14:50"],
  plan = [[0, 1, 2], [3, 4, 1], [1, 3, 5], [4, 2, 0, 3], [2, 0], [], []];
const base = new Date(2026, 11, 14, 12),
  date = (d) => new Date(2026, 11, 14 + d, 12),
  fmt = (d, opt = { day: "numeric", month: "long" }) =>
    date(d).toLocaleDateString("uk-UA", opt),
  cap = (s) => s[0].toUpperCase() + s.slice(1),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
let data = {
    widgets: null,
    scratch: "",
    events: [
      {
        id: "mentor",
        title: "Зустріч з ментором",
        d: 0,
        start: 825,
        end: 885,
        place: "Онлайн",
        color: 4,
        notes: "Обговорити проєкт і наступні кроки.",
      },
      {
        id: "english",
        title: "Speaking club",
        d: 1,
        start: 900,
        end: 975,
        place: "Ауд. 214",
        color: 3,
        notes: "",
      },
      {
        id: "team",
        title: "Проєкт команди",
        d: 2,
        start: 870,
        end: 960,
        place: "Бібліотека",
        color: 0,
        notes: "",
      },
      {
        id: "music",
        title: "Репетиція",
        d: 4,
        start: 765,
        end: 855,
        place: "Студія",
        color: 4,
        notes: "",
      },
      {
        id: "bike",
        title: "Велопрогулянка",
        d: 5,
        start: 630,
        end: 750,
        place: "Парк",
        color: 1,
        notes: "",
      },
      {
        id: "weekend",
        title: "План на тиждень",
        d: 6,
        start: 720,
        end: 780,
        place: "",
        color: 5,
        notes: "",
      },
    ],
    personalLayout: {},
    adjusted: {},
    zoom: 72,
    weekMode: 1,
    chosenGroup: "КС-31",
    customLessons: false,
    planning: {
      order: [], status: [], days: [],
    },
    layout: "board",
    themeId: 5, catalogVersion: 2,
    readings: {},
    checks: { 0: [1, 2], 2: [0, 1, 2], 3: [0], 5: [0, 1, 2] },
    memo: {},
    letters: {},
    attachments: {},
    avatarId: 0,
    paletteId: 0,
    pinned: [],
    minutes: 25,
    accent: 0,
    motion: true,
    compact: false,
    drafts: {},
    sent: {},
    fav: [],
    apps: {},
    own: [],
    dark: true,
    read: false,
    linked: true,
    notifications: [],
    paymentFilter: "",
    modPending: null,
  },
  page = 0,
  study = 0,
  day = 0,
  mode = 1,
  opp = 0,
  filter = "",
  sort = false,
  hide = false,
  from = "",
  to = "",
  group = "КС-31",
  login = true;
try {
  Object.assign(data, JSON.parse(localStorage.getItem("universe-canvas-1")));
  if (/^КН-3[12]$/.test(data.chosenGroup))
    data.chosenGroup = data.chosenGroup.replace("КН-", "КС-");
} catch {}
// Extend previously saved six-task plans without resetting user choices.
for (const id of taskIds) {
  const plan = data.planning;
  if (!plan.order.includes(id)) plan.order.push(id);
  plan.status[id] ??= assignments[id].initial;
  plan.days[id] ??= [0,1,2,3,5,7][id] ?? due[id];
  data.checks[id] ??= plan.status[id] === 2 ? [0,1,2] : [];
}
const save = () => {
    try {
      localStorage.setItem("universe-canvas-1", JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  },
  btn = (a, t, c = "", label = "") =>
    `<button type="button" class="${c}" onclick="${a}" ${label ? 'aria-label="' + label + '" title="' + label + '"' : ""}>${t}</button>`,
  arrow = I("right", 17),
  tile = (i, k = symbols[i]) =>
    '<span class="tile" style="background:' +
    colors[i].split(" ")[0] +
    ";color:" +
    colors[i].split(" ")[1] +
    '">' +
    I(k, 23) +
    "</span>",
  title = (a, b = "") => '<div class="bar"><h2>' + a + "</h2>" + b + "</div>",
  link = (a, t) => btn(a, t + I("arrow", 17), "link"),
  panel = (a, b, c = "") =>
    '<section class="panel">' + title(a, c) + b + "</section>",
  tabs = (names, v, action) =>
    '<div class="tabs">' +
    names
      .map((t, i) =>
        btn(
          action === "study"
            ? "go(1," + i + ")"
            : action + "=" + i + ";render()",
          t,
          i === v ? "active" : "",
        ),
      )
      .join("") +
    "</div>",
  line = (a, l, t, s, r = "") =>
    btn(
      a,
      l +
        '<span class="grow">' +
        t +
        "<small>" +
        s +
        "</small></span>" +
        r +
        '<span class="chev">' +
        arrow +
        "</span>",
      "line",
    ),
  tag = (t, c = "") => '<span class="tag ' + c + '">' + t + "</span>",
  go = (p, v = 0) => navigate(p, v),
  dialog = $("dialog"),
  closeBox = () => dialog.close();
function modal(t, s) {
  releaseDialog();
  dialog.innerHTML =
    title(t, btn("closeBox()", I("close"), "round", "Закрити")) +
    '<div class="stack">' +
    s +
    "</div>";
  dialog.showModal();
  dialog.scrollTop = 0;
}
dialog.onclick = (e) => {
  let r = dialog.getBoundingClientRect();
  if (
    e.target === dialog &&
    (e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom)
  )
    closeBox();
};
let timer;
function toast(s) {
  $("#toast").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 3000);
}
function done(i) {
  return !!data.sent[i];
}
const ids = [0, 1, 2, 3, 4, 5],
  deadline = (i) =>
    due[i] === 0
      ? "Сьогодні"
      : due[i] === 1
        ? "Завтра"
        : fmt(due[i], { day: "numeric", month: "short" });
function taskRow(i) {
  return line(
    "assignment(" + i + ")",
    tile(subjectOf(i), "file"),
    tasks[i],
    courses[subjectOf(i)],
    tag(
      done(i) ? "Здано" : deadline(i),
      done(i) ? "good" : i === 0 ? "urgent" : "",
    ),
  );
}
function grade(i) {
  return line(
    "gradeInfo(" + i + ")",
    tile(i),
    courses[i],
    topics[i],
    '<span class="score">' +
      grades[i] +
      '<span class="muted"> / 20</span></span>',
  );
}
function gradeInfo(i) {
  modal(
    "Оцінка за роботу",
    `<h3>${topics[i]}</h3>${courses[i]}<strong class="score">${grades[i]} / 20</strong><p>${teacher[i]} · ${grades[i] == 20 ? "Відмінно, усі вимоги виконано." : "Добра робота. Додайте більше прикладів до висновків."}</p>` +
      btn("course(" + i + ")", "До курсу", "pad") +
      btn("courseGrades(" + i + ")", "Динаміка оцінок", "primary"),
  );
}
function weekStrip() {
  let start = Math.floor(day / 7) * 7;
  return (
    '<div class="week">' +
    week
      .map((w, i) =>
        btn(
          "day=" + (start + i) + ";render()",
          "<small>" + w + "</small>" + date(start + i).getDate(),
          day === start + i ? "active" : "",
          fmt(start + i),
        ),
      )
      .join("") +
    "</div>"
  );
}
function home() {
  const i = taskIds.find(t => !done(t));
  return `<section class="hero scenery"><img class="campus-shot" src="${campusPhotos.home}" width="1920" height="768" alt="Головний корпус Каразінського університету. Фото Михайла Проценка"><div id="sky-control"></div><div class="row">${I("cal", 17)} Понеділок, 14 грудня 2026</div><h1>Привіт, Єгоре!</h1><div class="hero-buttons">${btn(i === undefined ? "go(1)" : "assignment(" + i + ")", I("clock", 18) + (i === undefined ? "Усі роботи здано" : "До дедлайну · " + tasks[i] + ' <b id="count"></b>') + arrow, "next")}${btn("focusBox()", I("focus", 19) + "Фокус", "primary launch")}</div></section>
<div id="widgets"></div>`;
}
const start = Date.now();
function countdown() {
  let el = $("#count");
  if (!el) return;
  let i = taskIds.find((i) => !done(i)),
    m = Math.max(
      0,
      Math.ceil((due[i] * 86400 + 47580 - (Date.now() - start) / 1000) / 60),
    );
  el.textContent =
    (m >= 1440 ? Math.floor(m / 1440) + " д " : "") +
    Math.floor((m % 1440) / 60) +
    " год " +
    (m % 60) +
    " хв";
}
setInterval(countdown, 10000);
// Static line icons. Only the shapes behind the icons move.
function poster(i, op = false) {
  const k = op
    ? ["globe", "code", "cap", "db", "compass", "book"][i]
    : symbols[i];
  const [paper, ink] = colors[op ? [3, 0, 2, 1, 5, 4][i] : i].split(" ");
  return `<div class="cover icon-cover pattern-${i % 3}" style="--tint:${paper};--pigment:${ink};--phase:-${i * 2}s"><span class="aura" aria-hidden="true"><i></i><i></i><i></i></span>${I(k, 52)}</div>`;
}
const cover = (i, k) => poster(i, k === "compass");
let onlineOnly = false,
  courseFilter = "",
  offerFilter = "",
  onlyOpen = false;
function togglePinned(i) {
  data.pinned = data.pinned.includes(i)
    ? data.pinned.filter((x) => x !== i)
    : [...data.pinned, i];
  save();
  render();
}
function pinOffer(i) {
  if (isOwnOffer(i)) {
    toast("Власне оголошення не можна додати в обране");
    return;
  }
  data.fav = data.fav.includes(i)
    ? data.fav.filter((x) => x !== i)
    : [...data.fav, i];
  save();
  if (opp === 1) render();
  else {
    let el = $("#bookmark-" + i);
    if (page === 3 && $(".tabs button:nth-child(2)"))
      $(".tabs button:nth-child(2)").textContent =
        "Обране · " + data.fav.length;
    if (el) {
      el.classList.toggle("marked", data.fav.includes(i));
      el.setAttribute("aria-pressed", String(data.fav.includes(i)));
    }
  }
  if(page===3 && $(".section-brand")) $(".section-brand").outerHTML=sectionHeading();
  toast(data.fav.includes(i) ? "Збережено в обраному" : "Вилучено з обраного");
}
function markBtn(i, on, isCourse = false) {
  return `<button type="button" class="mark ${on ? "marked" : ""}" id="bookmark-${i}" aria-pressed="${on}" title="${isCourse ? "Закріпити курс" : "Зберегти в обраному"}" aria-label="${isCourse ? "Закріпити курс" : "Зберегти в обраному"}" onclick="${isCourse ? "togglePinned" : "pinOffer"}(${i})">${I(isCourse ? "star" : "save", 19)}</button>`;
}
function findCards(q, studyMode) {
  if (studyMode) courseFilter = q;
  else {
    offerFilter = q;
    filterOpportunities();
    return;
  }
  let count = 0;
  document.querySelectorAll(".poster-card").forEach((el) => {
    el.hidden = !portalLanguage.search(el.dataset.search)
      .includes(q.toLowerCase().trim());
    if (!el.hidden) count++;
  });
  if($(".course-summary")){
    $(".course-summary span").textContent="Курси · "+count+" із "+courses.length;
    $(".course-reset").hidden=!onlyOpen&&!q;
  }
  if ($("#none-found")) $("#none-found").hidden = !!count;
}
function searchField(studyMode) {
  return `<label class="searchbox">${I("search", 18)}<input type="search" aria-label="Пошук у розділі" placeholder="${studyMode ? "Предмет, викладач або тема" : "Назва, організація, теги чи ключові слова"}" value="${esc(studyMode ? courseFilter : offerFilter)}" oninput="findCards(this.value,${studyMode})"></label>`;
}
function foldTagRow(row, expanded=false){
  const chips = [...row.querySelectorAll('[data-fold-tag]')];
  const limit = Number(row.dataset.limit);
  const selected = chips.filter(el=>el.getAttribute('aria-pressed')==='true').length;
  let slots = Math.max(0,limit-selected);
  let extra=0;
  for(const el of chips){
    const overflow = el.getAttribute('aria-pressed')!=='true' && slots--<=0;
    el.hidden = !expanded && overflow;
    if(overflow)extra++;
  }
  const toggle=row.querySelector('.tags-more');
  if(!toggle)return;
  toggle.hidden = !extra;
  toggle.setAttribute('aria-expanded',String(expanded));
  toggle.setAttribute('aria-label',expanded?'Згорнути теги':'Показати ще '+extra+' тегів');
  toggle.textContent=expanded?'Згорнути':'+'+extra;
}
function toggleTagRow(button){
  foldTagRow(button.parentElement,button.getAttribute('aria-expanded')!=='true');
}
function opportunityTags(tags){
  if(!tags?.length)return "";
  const cards=tags.map(id=>facetButton(id).replace("<button ", '<button data-fold-tag data-id="'+id+'" ')).join("");
  return '<div class="ot-tags" data-limit="4">'+cards+(tags.length>4?btn("toggleTagRow(this)","+"+(tags.length-4),"tags-more"):"")+'</div>';
}
function sectionHeading(){
 const learn=page===1;
 const text=learn ? (data.linked ? "Курси · "+courses.length+"　Завдання · "+taskIds.length+"　Здано · "+taskIds.filter(done).length : "Курси, завдання й оцінки")
 : "Обране · "+data.fav.length+"　Мої заявки · "+Object.keys(data.apps).length;
 return '<div class="space-brand section-brand"><span class="space-logo">'+I(learn?"book":"compass",27)+'</span><div><h1>'+nav[page]+'</h1><small class="section-stats">'+text+'</small></div></div>';
}

function subjects() {
  let order = ids
    .filter((i) => !onlyOpen || courseTasks[i].some(t => !done(t)))
    .sort(
      (a, b) =>
        Number(data.pinned.includes(b)) - Number(data.pinned.includes(a)),
    );
  return (
    '<div class="bar wrapline course-tools">' +
    searchField(true) +
    btn(
      "onlyOpen=!onlyOpen;render()",
      I("file", 17) + "Є завдання · " + taskIds.filter((i) => !done(i)).length,
      onlyOpen ? "primary" : "pad",
    ) +
    '</div><div class="space-summary course-summary"><span aria-live="polite"></span>'+btn("onlyOpen=false;courseFilter='';render()", "Скинути фільтри", "link course-reset")+'</div><div class="three">' +
    order
      .map(
        (
          i,
          j,
        ) => `<article class="panel poster-card" data-search="${courses[i]} ${teacher[i]} ${topics[i]}" style="--delay:${j * 55}ms">
${markBtn(i, data.pinned.includes(i), true)}
${btn("course(" + i + ")", poster(i) + "<h3>" + courses[i] + '</h3><span class="bar muted">' + teacher[i] + arrow + "</span>", "course")}
<div class="course-topic"><span class="plain-topic">${I("book",14)} ${topics[i]}</span></div>
<div class="card-foot">${btn("material(" + i + ")", I("book", 16) + "Завдання · " + courseTasks[i].length, "link")}${btn("assignment(" + nextWork(i) + ")", done(nextWork(i)) ? "Усе здано" : deadline(nextWork(i)), "tag " + (done(nextWork(i)) ? "good" : due[nextWork(i)] === 0 ? "urgent" : ""))}</div></article>`,
      )
      .join("") +
    '</div><p id="none-found" hidden>Курсів за цими умовами немає.</p>'
  );
}
// A fragment identifies each full page even when the file is opened directly.
let detail = null;
const sectionPaths = [
  "home",
  "study",
  "productivity",
  "opportunities",
  "account",
  "hub",
];
function snapshot() {
  return {
    page,
    study,
    opp,
    day,
    mode,
    group,
    filter,
    offerFilter,
    courseFilter,
    onlyOpen,
    onlineOnly,
    hide,
    sort,
    from,
    to,
    detail,
    y: window.scrollY,
  };
}
function remember() {
  if (!login)
    history.replaceState({ ...snapshot(), up: history.state?.up || false }, "");
}
function visit(fragment, up = false, replace = false) {
  const state = { ...snapshot(), up, y: 0 },
    hash = "#" + fragment;
  try {
    history[replace ? "replaceState" : "pushState"](state, "", hash);
  } catch (error) {
    if (error.name !== "SecurityError") throw error;
    // File viewers may only allow fragment navigation, without a History API URL argument.
    if (replace) location.replace(hash);
    else location.hash = hash;
    history.replaceState(state, "");
  }
  drawPage(0);
}
function drawPage(y) {
  closeBox();
  render();
  window.scrollTo(0, y);
  if (y)
    requestAnimationFrame(() =>
      requestAnimationFrame(() => window.scrollTo(0, y)),
    );
}
function navigate(p, v = 0, replace = false) {
  if (!replace) remember();
  detail = null;
  page = p;
  study = p === 1 ? v : 0;
  opp = p === 3 ? v : 0;
  filter = offerFilter = courseFilter = "";
  onlyOpen = false;
  if (p === 0) day = 0;
  if (p === 2) mode = data.weekMode;
  group = data.chosenGroup;
  visit(login ? "login" : sectionPaths[p] + (v ? "/" + v : ""), false, replace);
}
function showDetail(kind, i, side) {
  if (kind !== "opportunity" && !data.linked) {
    go(1);
    return;
  }
  remember();
  detail = { kind, i, side };
  page = kind === "opportunity" ? 3 : 1;
  visit(kind + "/" + (i + 1), true);
}
function course(i) {
  showDetail("course", i);
}
function assignment(i) {
  showDetail("assignment", i);
}
function offer(i) {
  showDetail("opportunity", i);
}
function material(i) {
  course(i);
}
function backToList() {
  if (history.state?.up) {
    history.back();
    return;
  }
  go(
    detail.kind === "opportunity" ? 3 : 1,
    detail.kind === "assignment" ? 1 : 0,
  );
}
function restoreRoute() {
  group = data.chosenGroup;
  mode = data.weekMode;
  let parts = location.hash.slice(1).split("/"),
    kind = parts[0],
    i = Number(parts[1]) - 1,
    prev = history.state;
  let valid =
    ["course", "assignment", "opportunity"].includes(kind) &&
    Number.isInteger(i) &&
    i >= 0 &&
    i < (kind === "opportunity" ? all().length : kind === "assignment" ? tasks.length : courses.length);
  if (kind === "schedule") { login=false; navigate(2,0,true); return; }
  if (!kind) {
    login = false;
    navigate(0, 0, true);
    return;
  }
  if (!valid && !sectionPaths.includes(kind)) {
    login = true;
    detail = null;
    page = 0;
    drawPage(0);
    return;
  }
  login = false;
  if (prev && Number.isInteger(prev.page)) {
    ({
      study,
      opp,
      day,
      mode,
      group,
      filter,
      offerFilter,
      courseFilter,
      onlyOpen,
      onlineOnly,
      hide,
      sort,
      from,
      to,
    } = prev);
  } else {
    study = kind === "study" && [0, 1, 2].includes(i + 1) ? i + 1 : 0;
    opp = kind === "opportunities" && i >= 0 && i < 4 ? i + 1 : 0;
  }
  detail = valid ? { kind, i } : null;
  if (valid && prev?.detail?.kind === kind && prev.detail.i === i &&
      data.openTasks.includes(prev.detail.side) &&
      (kind === "course" || (kind === "assignment" && i !== prev.detail.side)))
    detail.side = prev.detail.side;
  page = valid ? (kind === "opportunity" ? 3 : 1) : sectionPaths.indexOf(kind);
  if (!data.linked && page === 1) detail = null;
  drawPage(prev?.y || 0);
}
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.addEventListener("popstate", restoreRoute);
const notes = [
  "Дерево — зв’язний граф без циклів. Для обходу в ширину використовують чергу, для обходу в глибину — стек.",
  "Перша нормальна форма вимагає атомарних значень. Друга усуває часткові залежності від складеного ключа.",
  "Begin with a short subject line, explain your request and finish with a clear next step.",
  "Найближчий до ядра кеш L1 має малий обсяг і низьку затримку. Наступні рівні зазвичай більші.",
  "М’ютекс забезпечує взаємне виключення під час доступу до спільного ресурсу.",
  "План заняття передбачає вступну частину, основний блок і підбиття підсумків.",
];
function downloadFile(name, s) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([s], {
      type: name.endsWith("ics") ? "text/calendar" : "text/plain",
    }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function iso(d) {
  let t = date(d);
  return [
    t.getFullYear(),
    String(t.getMonth() + 1).padStart(2, "0"),
    String(t.getDate()).padStart(2, "0"),
  ].join("-");
}
function openPlanner(layout) {
  data.layout = layout;
  save();
  go(1, 1);
}
function studyPage() {
  return (
    '<div class="study-nav">' +
    tabs(["Курси", I("kanban", 16) + "Планер <span class=planner-suffix>завдань</span>", "Оцінки"], study, "study") +
    (data.linked && study === 0
      ? '<div class="plan-links"><small>Усі завдання</small>' +
        layouts.map(([key, label, icon]) =>
          btn("openPlanner('" + key + "')", I(icon, 16) + label, "link")
        ).join("") + "</div>"
      : "") + "</div>" +
    (!data.linked
      ? panel(
          "Підключіть Moodle",
          "<p>Щоб побачити навчальні дані, підключіть обліковий запис.</p>",
          btn("moodle()", "Підключити", "pad"),
        )
      : study === 0
        ? subjects()
        : study === 1
          ? '<div id="planner"></div>'
          : '<div id="grade-lab"></div>')
  );
}
const offers = [
  {
    t: "Erasmus+ у Варшаві",
    org: "Відділ міжнародних зв’язків",
    type: "Обмін",
    info: "Семестр у Варшавському університеті для студентів 2–4 курсів. Потрібне знання англійської на рівні B2.",
  },
  {
    t: "Frontend Internship",
    org: "Kharkiv IT Cluster",
    type: "Стажування",
    info: "Вісім тижнів у продуктовій команді. Робота з React і TypeScript, щотижневі зустрічі з ментором.",
  },
  {
    t: "Амбасадори Каразінського",
    org: "Студентська рада",
    type: "Волонтерство",
    info: "Допомагайте абітурієнтам обрати спеціальність і проводьте екскурсії кампусом.",
  },
  {
    t: "Data Science Lab",
    org: "Факультет комп’ютерних наук",
    type: "Стажування",
    info: "Аналіз відкритих даних міста з Python. Заняття двічі на тиждень.",
  },
  {
    t: "Літня школа у Празі",
    org: "Міжнародний центр",
    type: "Обмін",
    info: "Двотижнева програма з цифрової культури для студентів бакалаврату.",
  },
  {
    t: "Цифровий архів",
    org: "Центральна наукова бібліотека",
    type: "Волонтерство",
    info: "Допоможіть оцифрувати архів університетських видань.",
  },
];
const facets = [
  [
    "Формат участі",
    [
      "Дослідження",
      "Навчальний проєкт",
      "Стажування / Практика",
      "Стартап / Бізнес",
      "Челендж",
      "Волонтерство",
      "Менторство",
    ],
    [
      "Research",
      "Study project",
      "Internship Practice",
      "Startup Business",
      "Challenge",
      "Volunteering",
      "Mentoring",
    ],
  ],
  [
    "Галузь",
    [
      "IT",
      "Інженерія / Точні науки",
      "Природничі науки",
      "Бізнес / Маркетинг / Економіка",
      "Гуманітарні / Соціальні науки",
      "Право",
      "Медіа / Дизайн / Комунікації",
      "Медицина",
    ],
    [
      "IT",
      "Engineering Exact sciences",
      "Natural sciences",
      "Business Marketing Economics",
      "Humanities Social sciences",
      "Law",
      "Media Design Communications",
      "Medicine",
    ],
  ],
  [
    "Рівень досвіду",
    ["Без досвіду", "Базові знання", "Просунутий"],
    ["No experience skills", "Basic knowledge", "Advanced"],
  ],
  [
    "Локація",
    ["Дистанційно", "Харків", "Україна", "За кордоном"],
    ["Remote", "Kharkiv", "Ukraine", "Abroad"],
  ],
];
const facetLabel = (id) => facets[id[0]][1][id[1]];
const facetIds = facets.flatMap(([, names], g) =>
  names.map((_, i) => "" + g + i),
);
const demoTags = [
  "01 14 21 33",
  "02 06 10 21 30",
  "05 16 20 31 32",
  "00 02 10 11 21 30",
  "01 14 16 20 33",
  "05 14 20 31 32",
];
const demoPay = [
  "Стипендія",
  "Практика",
  "Досвід",
  "Практика",
  "Грант",
  "Досвід",
];
const extraOpportunities = [
  [
    "Python Backend Developer",
    "Habit Studio",
    "Вакансія",
    "Створіть Telegram-бота для трекінгу звичок. У команді ви спроєктуєте схему PostgreSQL, напишете API та додасте нагадування.",
    "03 10 21 30",
    "15 000 ₴ / міс.",
    "Дистанційно",
    "20 год / тиждень",
    "Python, SQL",
    "Додайте приклад коду та поясніть, як ви зберігали б історію звичок.",
    true,
  ],
  [
    "Екомапа Харкова",
    "Atlas Lab",
    "Практика",
    "Збирайте дані про зелені зони з дослідниками та створіть першу карту спостережень у QGIS.",
    "00 02 12 20 31 32",
    "Практика",
    "Харків",
    "6 тижнів",
    "Без досвіду",
    "Оберіть район для спостережень і поясніть свій вибір.",
  ],
  [
    "Ментор з веброзробки",
    "Code Together",
    "Вакансія",
    "Ведіть невелику групу студентів, переглядайте React-проєкти та допомагайте підготувати портфоліо.",
    "06 10 22 30",
    "1 000 $ / міс.",
    "Дистанційно",
    "12 год / тиждень",
    "React, Git",
    "Розкажіть про свій досвід наставництва та додайте посилання на Git.",
  ],
  [
    "Правова клініка",
    "Школа права",
    "Практика",
    "Допомагайте готувати навчальні кейси разом із юристами та тренуйте навички роботи з документами.",
    "01 02 15 21 31 32",
    "Практика",
    "Харків",
    "4 тижні",
    "Основи права",
    "Опишіть цікаву вам галузь права.",
  ],
  [
    "Health Design Sprint",
    "Health Lab",
    "Конкурс",
    "Протягом вихідних розробіть прототип доступного застосунку для запису до університетської клініки.",
    "04 16 17 20 30 32",
    "Приз 25 000 ₴",
    "Онлайн",
    "2 дні",
    "Для початківців",
    "Вкажіть бажану роль у команді та одну ідею для прототипу.",
  ],
  [
    "Маркетинг для стартапу",
    "Launch Campus",
    "Стажування",
    "Дослідіть аудиторію освітнього продукту, протестуйте рекламні гіпотези та презентуйте висновки засновникам.",
    "02 03 13 21 30",
    "8 000 ₴ / міс.",
    "Дистанційно",
    "2 місяці",
    "Основи маркетингу",
    "Запропонуйте один спосіб перевірити попит на освітній продукт.",
  ],
].map(([t, org, type, info, tags, pay, city, time, level, tip, closed]) => ({
  t,
  org,
  type,
  info,
  tags: tags.split(" "),
  pay,
  closed,
  facts: [city, time, level, "Порада для заявки", tip],
}));
const currentUser = { name: "Єгор Бондаренко", email: "y.bondarenko@karazin.ua" };
const oppPhases = [
  ["start", "Старт"],
  ["active", "Активна"],
  ["paused", "На паузі"],
  ["completed", "Завершена"],
  ["cancelled", "Скасована"],
];
const phaseLabel = (p) => oppPhases.find(([k]) => k === p)?.[1] || "Старт";
const appStatuses = {
  sent: "Надіслано",
  under_review: "На розгляді",
  accepted: "Прийнято",
  rejected: "Відхилено",
  withdrawn: "Відкликано",
};
const nowStamp = () => new Date().toISOString().slice(0, 16).replace("T", " ");
const fmtStamp = (s) => {
  if (!s) return "14 груд. 2026";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s));
  if (!m) return String(s);
  return new Date(+m[1], +m[2] - 1, +m[3], 12).toLocaleDateString("uk-UA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};
function isPaidOffer(o) {
  if (o.paymentType) return o.paymentType === "paid";
  return /₴|\$|Стипендія|Грант|Приз/i.test(o.pay || "");
}
function paymentLabel(o, compact = false) {
  if (o.paymentType === "unpaid") return "Неоплачувана";
  if (o.paymentType === "paid") {
    if (compact) return o.pay || "Оплачувана";
    return o.pay ? "Оплачувана · " + o.pay : "Оплачувана";
  }
  return isPaidOffer(o) ? (o.pay || "Оплачувана") : "Неоплачувана";
}
function isOwnOffer(i) {
  return i >= publicOffers.length && i < publicOffers.length + data.own.length;
}
function isRecruitingFlag(o) {
  const phase = o.phase || (o.closed ? "paused" : "active");
  const open = o.acceptsApplications !== undefined ? !!o.acceptsApplications : !o.closed;
  return open && (phase === "start" || phase === "active");
}
function canAcceptApps(o) {
  return (!o.status || o.status === "Опубліковано") && isRecruitingFlag(o);
}
function oppUnavailableReason(o) {
  if (!o || !o.status || o.status === "Опубліковано") return "";
  if (o.status === "Відхилено") return "Більше недоступно";
  return "Тимчасово недоступно";
}
function isValidEmail(v) {
  const at = v.indexOf("@");
  if (at < 1 || at !== v.lastIndexOf("@") || /\s/.test(v)) return false;
  const domain = v.slice(at + 1);
  const dot = domain.lastIndexOf(".");
  return dot > 0 && dot < domain.length - 1;
}
function isValidContact(s) {
  const v = (s || "").trim();
  if (!v) return true;
  return (
    /^@[a-zA-Z0-9_]{3,32}$/.test(v) ||
    /^(https?:\/\/)?t\.me\/[a-zA-Z0-9_]{3,32}\/?$/i.test(v) ||
    /^\+?\d[\d\s\-()]{8,18}$/.test(v) ||
    isValidEmail(v)
  );
}
function normalizeApp(raw) {
  if (!raw) return null;
  const obj = typeof raw === "string" ? { motivation: raw } : raw;
  return {
    motivation: obj.motivation || "",
    brief: obj.brief || "",
    contact: obj.contact || currentUser.email,
    email: obj.email || currentUser.email,
    name: obj.name || currentUser.name,
    sentAt: obj.sentAt || "2026-12-14",
    status: obj.status || "sent",
    ownerComment: obj.ownerComment || "",
    withdrawCount: obj.withdrawCount || 0,
  };
}
function hasUnreadNotifications() {
  return !data.read || (data.notifications || []).some((n) => !n.read);
}
function pushNotification(text, sub, oppId) {
  data.notifications = [
    {
      id: nextUID(),
      text,
      sub,
      oppId,
      read: false,
      createdAt: "14 груд. 2026",
    },
    ...(data.notifications || []),
  ].slice(0, 30);
  save();
  const bell = $("header .tools button[onclick='notifications()']");
  if (bell) bell.classList.toggle("dot", hasUnreadNotifications());
}
const publicOffers = offers.concat(extraOpportunities);
const demoOwners = [
  ["Олена Коваленко", "o.kovalenko@karazin.ua", "@karazin_intl"],
  ["Ігор Мельник", "i.melnyk@karazin.ua", "@kharkiv_it"],
  ["Людмила Бондар", "l.bondar@karazin.ua", "@studrada_knu"],
  ["Максим Павленко", "m.pavlenko@karazin.ua", "@ds_lab_knu"],
  ["Андрій Кравець", "a.kravets@karazin.ua", "+380577075500"],
  ["Віктор Мороз", "v.moroz@karazin.ua", "v.moroz@karazin.ua"],
  ["Дмитро Савченко", "d.savchenko@karazin.ua", "@habit_studio"],
  ["Софія Мельник", "s.melnyk@karazin.ua", "@sofia_atlas"],
  ["Данило Бондар", "d.bondar@karazin.ua", "@code_together"],
  ["Ірина Ткаченко", "i.tkachenko@karazin.ua", "i.tkachenko@karazin.ua"],
  ["Марта Лісова", "m.lisova@karazin.ua", "@health_lab"],
  ["Олексій Гнатюк", "o.hnatiuk@karazin.ua", "@launch_campus"],
];
offers.forEach((o, i) =>
  Object.assign(o, { tags: demoTags[i].split(" "), pay: demoPay[i] }),
);
publicOffers.forEach((o, i) => {
  const [ownerName, ownerEmail, contact] = demoOwners[i] || demoOwners[0];
  const paid = isPaidOffer(o);
  Object.assign(o, {
    status: "Опубліковано",
    phase: o.closed ? "paused" : i % 3 === 0 ? "start" : "active",
    acceptsApplications: !o.closed,
    paymentType: paid ? "paid" : "unpaid",
    ownerName,
    ownerEmail,
    contact,
    createdAt: "2026-12-" + String(Math.max(1, 14 - i)).padStart(2, "0"),
    updatedAt: "2026-12-14",
  });
});
if (!Array.isArray(data.modPending)) {
  data.modPending = [
    {
      t: "Лабораторія відкритих даних",
      org: "Atlas Lab",
      type: "Практика",
      info: "Збір та візуалізація відкритих екологічних даних Харкова з використанням Python і QGIS.",
      tags: ["00", "10", "21", "31"],
      paymentType: "unpaid",
      pay: "",
      phase: "start",
      acceptsApplications: true,
      ownerName: "Софія Мельник",
      ownerEmail: "s.melnyk@karazin.ua",
      contact: "@sofia_geo",
      status: "На розгляді",
      createdAt: "2026-12-13",
      updatedAt: "2026-12-14",
      submittedAt: "2026-12-14",
      external: true,
      facts: ["Харків", "6 тижнів", "Базові знання", "Порада для заявки", "Опишіть ваш досвід роботи з таблицями або картами."],
    },
    {
      t: "Менторство з UI/UX",
      org: "Study Loop",
      type: "Волонтерство",
      info: "Проводьте щотижневі дизайн-рев’ю для студентських команд та допомагайте покращувати доступність інтерфейсів.",
      tags: ["06", "16", "21", "30"],
      paymentType: "paid",
      pay: "Стипендія 4 000 ₴",
      phase: "active",
      acceptsApplications: true,
      ownerName: "Данило Бондар",
      ownerEmail: "d.bondar@karazin.ua",
      contact: "@db_dev",
      status: "На розгляді",
      createdAt: "2026-12-12",
      updatedAt: "2026-12-14",
      submittedAt: "2026-12-14",
      external: true,
      facts: ["Дистанційно", "4 год / тиждень", "Базові знання", "Порада для заявки", "Додайте посилання на портфоліо або навчальний кейс."],
    },
  ];
}
let demoOtherMod = false;
const offerTypes = [...new Set(publicOffers.map((o) => o.type))];
let selectedTags = new Set(data.tagSelection || []),
  onlyAvailable = !!data.onlyAvailable,
  paymentFilter = data.paymentFilter || "";
function facetFields(edit = false) {
  return facets
    .map(
      ([name, labels], g) =>
        "<fieldset><legend>" +
        name +
        "</legend>" +
        labels
          .map((label, i) => {
            const id = "" + g + i;
            return (
              '<label class="ot-option ot' +
              g +
              '"><input type="checkbox" name="tags" value="' +
              id +
              '" ' +
              (edit
                ? ""
                : (selectedTags.has(id) ? "checked " : "") +
                  'onchange="toggleFacet(this.value)"') +
              "><span>" +
              label +
              "</span></label>"
            );
          })
          .join("") +
        "</fieldset>",
    )
    .join("");
}
function facetButton(id, remove = false) {
  return btn(
    (remove ? "toggleFacet" : "browseFacet") + "('" + id + "')",
    facetLabel(id) + (remove ? " ×" : ""),
    "ot-chip ot" + id[0],
    (remove ? "Зняти фільтр · " : "Фільтрувати · ") + facetLabel(id),
  );
}
function browseFacet(id) {
  if (page !== 3 || detail || opp !== 0) {
    selectedTags = new Set([id]);
    onlyAvailable = false;
    persistTags();
    go(3);
    return;
  }
  toggleFacet(id);
}
function persistTags() {
  data.tagSelection = [...selectedTags];
  data.onlyAvailable = onlyAvailable;
  data.paymentFilter = paymentFilter;
  save();
}
function toggleFacet(id) {
  if (!facetIds.includes(id)) return;
  if (selectedTags.has(id)) selectedTags.delete(id);
  else selectedTags.add(id);
  persistTags();
  filterOpportunities();
}
function resetFacets() {
  selectedTags.clear();
  filter = offerFilter = paymentFilter = "";
  onlyAvailable = false;
  persistTags();
  $(".ot-tools input").value = "";
  $(".ot-tools select").value = "";
  if ($(".ot-payment")) $(".ot-payment").value = "";
  filterOpportunities();
}
function filterOpportunities() {
  if (!$(".ot-tools")) return;
  const words = offerFilter.toLowerCase().split(/\s+/).filter(Boolean);
  const groups = facets
    .map((_, i) => [...selectedTags].filter((id) => +id[0] === i))
    .filter((g) => g.length);
  let count = 0;
  const list = all();
  const cards = document.querySelectorAll("[data-opp]");
  cards.forEach((el) => {
    const o = list[+el.dataset.opp],
      tags = o.tags || [];
    const paid = isPaidOffer(o);
    const terms = portalLanguage.search([
      o.t,
      o.org,
      o.type,
      o.info,
      o.pay,
      paymentLabel(o),
      phaseLabel(o.phase),
      o.ownerName,
      o.ownerEmail,
      o.contact,
      ...tags.flatMap((id) => [facetLabel(id), facets[id[0]][2][id[1]]]),
    ]
      .join(" "));
    el.hidden = !!(
      (filter && o.type !== filter) ||
      (paymentFilter === "paid" && !paid) ||
      (paymentFilter === "unpaid" && paid) ||
      (onlyAvailable && !canAcceptApps(o)) ||
      !groups.every((group) => group.some((id) => tags.includes(id))) ||
      !words.every((w) => terms.includes(w))
    );
    if (!el.hidden) count++;
  });
  document
    .querySelectorAll(".ot-filters input[name=tags]")
    .forEach((el) => (el.checked = selectedTags.has(el.value)));
  document
    .querySelectorAll(".ot-card .ot-chip")
    .forEach((el) =>
      el.setAttribute("aria-pressed", selectedTags.has(el.dataset.id)),
    );
  document.querySelectorAll(".ot-tags[data-limit]").forEach(row=>foldTagRow(row,!!row.querySelector('[aria-expanded="true"]')));
  $(".ot-available").checked = onlyAvailable;
  if ($(".ot-payment")) $(".ot-payment").value = paymentFilter;
  $(".ot-picked").innerHTML =
    [...selectedTags].map((id) => facetButton(id, true)).join("") +
    (paymentFilter
      ? btn(
          "paymentFilter='';persistTags();filterOpportunities()",
          (paymentFilter === "paid" ? "Оплачувана" : "Неоплачувана") + " ×",
          "ot-chip ot0",
        )
      : "") +
    (onlyAvailable
      ? btn(
          "onlyAvailable=false;persistTags();filterOpportunities()",
          "Лише відкритий набір ×",
          "ot-chip ot1",
        )
      : "");
  $(".ot-total").textContent = "Знайдено · " + count;
  $(".ot-reset").hidden = !(
    filter ||
    offerFilter ||
    paymentFilter ||
    onlyAvailable ||
    selectedTags.size
  );
  $(".ot-num").textContent =
    selectedTags.size + Number(onlyAvailable) + Number(!!paymentFilter) || "";
  if ($("#none-found")) {
    $("#none-found").hidden = !cards.length || !!count;
  }
}
// Wire illustrations share one animated layer per card.
// Patterns have no subject matter. Only the palette follows the category.
const coverPalette = {
  Обмін: 0,
  Стажування: 1,
  Волонтерство: 2,
  Вакансія: 3,
  Практика: 4,
  Конкурс: 5,
};
const weaveNames = ["Контури", "Хвилі", "Призма", "Орбіти", "Потік", "Спіраль"];
function weaveSeed(o) {
  if (Number.isInteger(o.artSeed)) return o.artSeed;
  let hash = 2166136261;
  for (const char of o.org + "|" + o.t)
    hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return hash >>> 0;
}
function ribbonArt(o) {
  const seed = weaveSeed(o),
    mode = o.pattern == null ? seed % 6 : o.pattern;
  const n = seed % 19,
    tilt = (seed % 37) - 18,
    phase = seed % 23;
  const loop = (count, draw) =>
    Array.from({ length: count }, (_, i) => draw(i)).join("");
  const group = (cls, inside, d = 0) =>
    `<g class="sc-${cls}" style="animation-delay:-${d.toFixed(2)}s">${inside}</g>`;
  const move = (angle, inside) =>
    `<g transform="rotate(${angle})">${inside}</g>`;
  const path = (d, opacity = 0.6) => `<path d="${d}" opacity="${opacity}"/>`;
  const dot = (x, y, r) =>
    `<circle cx="${x}" cy="${y}" r="${r}" stroke="none" fill="currentColor"/>`;
  let art = "";
  switch (mode) {
    case 0:
      art = group(
        "turn",
        loop(23, (i) =>
          move(
            i * (2 + n / 8),
            `<g transform="scale(${1.32 - i * 0.046})">${path("M-67 -8C-53 -65 -15 -37 13 -56S89 -18 57 20S22 31 -10 55S-81 38 -67 -8Z", 0.3 + i * 0.027)}</g>`,
          ),
        ),
        phase,
      );
      break;
    case 1:
      art = loop(22, (i) =>
        group(
          "wave",
          path(
            `M-170 ${22 + i}C-71 ${-142 + i * 6} -43 ${115 - i * 7} 9 ${15 - i * 2}S93 ${-88 + n + i * 8} 158 ${-34 + i}`,
            0.32 + i * 0.026,
          ),
          i * 0.19 + phase,
        ),
      );
      break;
    case 2:
      art = loop(14, (i) =>
        move(
          i * (2 + n / 5),
          group(
            "rise",
            `<rect x="${-82 + i * 5}" y="${-53 + i * 2}" width="105" height="82" rx="${9 + n / 2}" stroke-opacity=".52" fill="currentColor" fill-opacity=".045"/>`,
            i * 0.27 + phase,
          ),
        ),
      );
      break;
    case 3:
      art =
        group(
          "turn",
          loop(8, (i) =>
            move(
              i * (13 + n / 2),
              `<ellipse rx="${98 - i * 7}" ry="${27 + i * 2}" opacity=".52"/>${dot(98 - i * 7, 0, 2 + (i % 3))}`,
            ),
          ),
          phase,
        ) + group("breathe", dot(0, 0, 9));
      break;
    case 4:
      art = loop(26, (i) =>
        group(
          "wave",
          loop(10, (j) =>
            dot(
              -127 + i * 10,
              Math.round(-42 + j * 9 + Math.sin(i * 0.35 + j * 0.23 + n) * 23),
              0.6 + (1.68 * (1 + Math.cos(j * 0.63 + i * 0.18))) / 2,
            ),
          ),
          i * 0.29 + phase,
        ),
      );
      break;
    case 5:
      art = group(
        "turn",
        loop(28, (i) =>
          move(
            i * (6 + n * 0.27),
            `<ellipse cx="${15 + n}" rx="${59 + i * 0.53}" ry="${21 + n * 0.8}" opacity="${0.34 + i * 0.018}"/>`,
          ),
        ),
        phase,
      );
  }
  return `<svg class="ribbon-art" data-scene="${seed}-${mode}" data-pattern="${mode}" aria-hidden="true" viewBox="0 0 220 160" fill="none" stroke="currentColor" stroke-width="1.1"><g transform="translate(125 67) rotate(${tilt})">${art}</g></svg>`;
}
function bannerSource(o) {
  return o.surface === "campus"
    ? campusPhotos.home
    : o.surface === "photo" &&
        /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(o.photo || "")
      ? o.photo
      : "";
}
function weaveCover(o, full = false) {
  const photo = bannerSource(o);
  const gradient =
    o.surface === "gradient"
      ? "background:linear-gradient(120deg," +
        esc(o.fromColor) +
        "," +
        esc(o.toColor) +
        ");--silk:white;"
      : "";
  const style =
    gradient +
    "--shade:" +
    (o.shade ?? 34) / 100 +
    ";text-align:" +
    (o.center ? "center" : "left") +
    ";";
  const image = photo
    ? '<img alt="" class="banner-photo" style="object-position:' +
      Number(o.fx) +
      "% " +
      Number(o.fy) +
      '%" src="' +
      photo +
      '">'
    : o.pattern === -1
      ? ""
      : '<span class="ribbon-layer">' + ribbonArt(o) + "</span>";
  return (
    '<span style="' +
    style +
    '" class="ribbon-banner rb' +
    (coverPalette[o.type] ?? 0) +
    (o.center ? " centered" : "") +
    (o.frozen ? " is-frozen" : "") +
    (o.surface ? " customized" : "") +
    '">' +
    image +
    '<span class="ribbon-label">' +
    esc(o.type) +
    "</span>" +
    (full
      ? '<h1 tabindex="-1">' +
        esc(o.t) +
        "</h1><small>" +
        esc(o.org) +
        "</small>"
      : "<h3>" + esc(o.t) + "</h3>") +
    "</span>"
  );
}
function artSelection(form) {
  const el = form.elements;
  return {
    artSeed: Number(form.dataset.seed),
    pattern: el.pattern.value === "" ? null : Number(el.pattern.value),
    surface: el.surface.value,
    photo: el.surface.value === "photo" ? form.photoData : "",
    fromColor: el.fromColor.value,
    toColor: el.toColor.value,
    fx: +el.fx.value,
    fy: +el.fy.value,
    shade: +el.shade.value,
    frozen: el.frozen.checked,
    center: el.center.checked,
  };
}
function previewCover(form) {
  const el = form.elements,
    style = artSelection(form),
    isPhoto = ["photo", "campus"].includes(style.surface);
  for (const row of form.querySelectorAll("[data-surface]"))
    row.hidden = !row.dataset.surface.split(" ").includes(style.surface);
  el.frozen.disabled = !isPhoto && style.pattern === -1;
  form.querySelector(".weave-preview").innerHTML = weaveCover({
    ...style,
    type: el.kind.value,
    t: el.head.value.trim() || "Назва можливості",
  });
  form.querySelector(".banner-save").disabled =
    !!form.loading || (style.surface === "photo" && !form.photoData);
  for (const slider of form.querySelectorAll("[type=range]"))
    slider.nextElementSibling.textContent = slider.value + "%";
}
async function localBannerPhoto(file) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 12582912
  )
    throw Error();
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#252140";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    bitmap.close();
  }
}
async function readBanner(input) {
  const f = input.form,
    file = input.files[0],
    msg = f.querySelector(".upload-msg");
  if (!file) return;
  const request = ++f.serial;
  f.loading = true;
  msg.textContent = "Підготовка фото…";
  previewCover(f);
  try {
    const result = await localBannerPhoto(file);
    if (request !== f.serial) return;
    f.photoData = result;
    msg.textContent = "Фото готове";
  } catch {
    if (request === f.serial) {
      msg.textContent =
        "Не вдалося відкрити фото. Виберіть JPG, PNG або WebP до 12 МБ.";
      input.value = "";
    }
  } finally {
    if (request === f.serial) {
      f.loading = false;
      previewCover(f);
    }
  }
}
function syncPhaseControl(form) {
  const phase = form.elements.phase?.value || "start";
  const box = form.elements.acceptsApplications;
  if (!box) return;
  const allowed = phase === "start" || phase === "active";
  box.disabled = !allowed;
  if (!allowed) box.checked = false;
}
function syncPaymentControl(form) {
  const type = form.elements.paymentType?.value || "unpaid";
  const wrap = form.querySelector(".pay-details-wrap");
  if (wrap) wrap.hidden = type !== "paid";
}
function commitBanner(form) {
  const el = form.elements,
    style = artSelection(form);
  if (form.loading || (style.surface === "photo" && !style.photo)) return;
  const i = Number(form.dataset.edit);
  const bannerOnly = form.dataset.bannerOnly === "1";
  const errEl = form.querySelector(".banner-error");
  if (errEl) errEl.textContent = "";
  const before = data.own;
  const stamp = nowStamp();
  if (bannerOnly) {
    const existing = before[i];
    if (!existing || existing.status === "Відхилено" || existing.status === "На розгляді") return;
    if (existing.status === "Опубліковано" && !form.dataset.confirmed) {
      form.dataset.confirmed = "1";
      if (errEl)
        errEl.textContent =
          "Увага: зміна оформлення опублікованої можливості надішле її на повторну модерацію і тимчасово прибере з каталогу. Натисніть «Зберегти банер» ще раз для підтвердження.";
      return;
    }
    const nextStatus = existing.status === "Опубліковано" ? "На розгляді" : existing.status;
    data.own = before.map((o, n) =>
      n === i
        ? {
            ...o,
            ...style,
            status: nextStatus,
            editedAfterChanges: existing.status === "Потребує правок" ? true : o.editedAfterChanges,
            updatedAt: stamp,
          }
        : o,
    );
    if (!save()) {
      data.own = before;
      if (errEl) errEl.textContent = "Не вдалося зберегти. Перевірте доступ до сховища.";
      return;
    }
    if (nextStatus === "На розгляді") {
      pushNotification("Можливість на повторній модерації", existing.t, publicOffers.length + i);
    }
    closeBox();
    render();
    toast(nextStatus === "На розгляді" ? "Надіслано на повторну модерацію" : "Оформлення збережено");
    return;
  }
  const head = el.head.value.trim();
  const org = (el.org?.value || "").trim() || currentUser.name;
  const info = el.info.value.trim();
  const phase = el.phase?.value || "start";
  const acceptsApplications = (phase === "start" || phase === "active") && !!el.acceptsApplications?.checked;
  const paymentType = el.paymentType?.value || "unpaid";
  const pay = paymentType === "paid" ? (el.pay?.value || "").trim() : "";
  const rawContact = (el.contact?.value || "").trim();
  const tags = new FormData(form)
    .getAll("tags")
    .filter((id) => facetIds.includes(id));
  const missing = [];
  if (!head) missing.push("Назва");
  if (!info) missing.push("Опис");
  if (!tags.length) missing.push("Теги можливості");
  if (missing.length) {
    const msg = "Заповніть обов’язкові поля: " + missing.join(", ");
    if (errEl) errEl.textContent = msg;
    toast(msg);
    return;
  }
  if (!isValidContact(rawContact)) {
    const msg = "Невірний формат контактних даних (введіть @telegram, +380... або email)";
    if (errEl) errEl.textContent = msg;
    toast(msg);
    return;
  }
  const contact = rawContact || currentUser.email;
  if (i < 0) {
    data.own = [
      ...before,
      {
        ...style,
        t: head,
        org,
        type: el.kind.value,
        info,
        tags,
        phase,
        acceptsApplications,
        closed: !acceptsApplications,
        paymentType,
        pay,
        contact,
        ownerName: currentUser.name,
        ownerEmail: currentUser.email,
        createdAt: stamp,
        updatedAt: stamp,
        status: "Чернетка",
        reason: "",
        hidden: false,
        editedAfterChanges: false,
        applicants: [],
      },
    ];
    if (!save()) {
      try {
        localStorage.getItem("universe-canvas-1");
      } catch {
        go(3, 3);
        toast("Оголошення доступне лише до перезавантаження");
        return;
      }
      data.own = before;
      if (errEl)
        errEl.textContent =
          "Не вдалося зберегти. Перевірте доступ до сховища або виберіть менше зображення.";
      return;
    }
    go(3, 3);
    toast("Чернетку створено");
    return;
  }
  const existing = before[i];
  if (!existing || !["Чернетка", "Потребує правок", "Опубліковано"].includes(existing.status)) return;
  const contentChanged =
    existing.t !== head ||
    existing.org !== org ||
    existing.type !== el.kind.value ||
    existing.info !== info ||
    existing.contact !== contact ||
    existing.paymentType !== paymentType ||
    (existing.pay || "") !== pay;
  const byCode = (a, b) => a.localeCompare(b);
  const metaChanged =
    existing.phase !== phase ||
    !!existing.acceptsApplications !== acceptsApplications ||
    (existing.tags || []).slice().sort(byCode).join() !== tags.slice().sort(byCode).join();
  if (existing.status === "Опубліковано" && contentChanged && !form.dataset.confirmed) {
    form.dataset.confirmed = "1";
    if (errEl)
      errEl.textContent =
        "Увага: редагування опублікованої можливості надішле її на повторну модерацію. Вона буде тимчасово недоступна для перегляду й редагування. Натисніть «Зберегти зміни» ще раз для підтвердження.";
    return;
  }
  const nextStatus =
    existing.status === "Опубліковано" && contentChanged
      ? "На розгляді"
      : existing.status;
  const oppIndex = publicOffers.length + i;
  data.own = before.map((o, n) =>
    n === i
      ? {
          ...o,
          ...style,
          t: head,
          org,
          type: el.kind.value,
          info,
          tags,
          phase,
          acceptsApplications,
          closed: !acceptsApplications,
          paymentType,
          pay,
          contact,
          updatedAt: stamp,
          status: nextStatus,
          submittedAt: nextStatus === "На розгляді" ? stamp : o.submittedAt,
          editedAfterChanges:
            existing.status === "Потребує правок" && (contentChanged || metaChanged)
              ? true
              : o.editedAfterChanges,
        }
      : o,
  );
  if (!save()) {
    data.own = before;
    if (errEl) errEl.textContent = "Не вдалося зберегти зміни.";
    return;
  }
  if (nextStatus === "На розгляді" && existing.status === "Опубліковано") {
    pushNotification("Можливість надіслано на повторну модерацію", head, oppIndex);
  } else if (
    nextStatus === "Опубліковано" &&
    data.fav.includes(oppIndex) &&
    (existing.phase !== phase || !!existing.acceptsApplications !== acceptsApplications)
  ) {
    pushNotification("Оновлено обрану можливість", head, oppIndex);
  }
  closeBox();
  render();
  toast(
    nextStatus === "На розгляді"
      ? "Зміни збережено · надіслано на повторну модерацію"
      : "Зміни збережено",
  );
}
function bannerFields() {
  return `<div class="banner-fields"><div class="weave-preview"></div>
 <label>Фон банера<select name="surface"><option value="auto">За категорією</option><option value="gradient">Власний градієнт</option><option value="campus">Кампус Каразіна</option><option value="photo">Власне фото</option></select></label>
 <div class="row" data-surface="gradient"><label>Початок<input type="color" name="fromColor" value="#292153"></label><label>Кінець<input type="color" name="toColor" value="#8156ee"></label></div>
 <div data-surface="photo"><label>Зображення<input type="file" accept="image/jpeg,image/png,image/webp" onchange="readBanner(this)"></label><small class="upload-msg" role="status">JPG, PNG або WebP до 12 МБ · локально</small></div>
 <label data-surface="auto gradient">Візерунок<select name="pattern"><option value="">Автоматично</option><option value="-1">Без візерунка</option>${weaveNames.map((t, i) => '<option value="' + i + '">' + t + "</option>").join("")}</select></label>
 ${[
   ["fx", "По горизонталі", 50],
   ["fy", "По вертикалі", 50],
   ["shade", "Затемнення", 30],
 ]
   .map(
     ([k, label, value]) =>
       '<label class="banner-slider" data-surface="' +
       (k === "shade" ? "auto gradient " : "") +
       'photo campus">' +
       label +
       '<input type="range" min="0" max="' +
       (k === "shade" ? 85 : 100) +
       '" name="' +
       k +
       '" value="' +
       value +
       '"><output></output></label>',
   )
   .join("")}
 <label class="tile-check" data-surface="auto gradient"><input type="checkbox" name="frozen">Без анімації</label>
 <label class="tile-check"><input type="checkbox" name="center">Текст по центру</label></div>`;
}
function setupBanner(i = -1) {
  const f = dialog.querySelector("form"),
    o = data.own[i];
  f.dataset.edit = i;
  f.photoData = o?.photo || "";
  f.serial = 0;
  if (o) {
    f.dataset.seed = o.artSeed;
    for (const k of [
      "head",
      "kind",
      "pattern",
      "surface",
      "fx",
      "fy",
      "shade",
      "fromColor",
      "toColor",
    ]) {
      const v = k === "head" ? o.t : k === "kind" ? o.type : o[k];
      if (v != null) f.elements[k].value = v;
    }
    for (const k of ["center", "frozen"]) f.elements[k].checked = !!o[k];
    if (o.photo)
      f.querySelector(".upload-msg").textContent =
        "Поточне фото збережено. Можна замінити.";
  }
  f.addEventListener("input", (e) => {
    if (e.target.type !== "file" && e.target.closest(".banner-fields"))
      previewCover(f);
  });
  f.addEventListener("change", (e) => {
    if (e.target.tagName === "SELECT") previewCover(f);
  });
  previewCover(f);
}
function editBanner(i) {
  modal(
    "Банер можливості",
    `<form class="stack" data-banner-only="1" onsubmit="event.preventDefault();commitBanner(this)"><input type="hidden" name="head"><input type="hidden" name="kind">${bannerFields()}<small>Зміна оформлення опублікованої можливості передається на повторну модерацію.</small><small role="alert" class="banner-error"></small><button class="primary banner-save">Зберегти банер</button></form>`,
  );
  setupBanner(i - publicOffers.length);
}
function opportunityFormHtml(o) {
  const phase = o?.phase || "start";
  const paymentType = o?.paymentType || (o && isPaidOffer(o) ? "paid" : "unpaid");
  const accepts = o ? !!o.acceptsApplications : false;
  const canRecruit = phase === "start" || phase === "active";
  return `<form class="stack" novalidate data-seed="${o?.artSeed ?? Math.floor(Math.random() * 4294967296)}" onsubmit="event.preventDefault();commitBanner(this)">
  <label>Назва можливості<input oninput="this.form.querySelector('.weave-preview h3').textContent=this.value.trim()||'Назва можливості'" required name="head" maxlength="80" value="${esc(o?.t || "")}"></label>
  <label>Організація<input name="org" maxlength="60" placeholder="${esc(currentUser.name)}" value="${esc(o?.org || "")}"></label>
  <label>Категорія<select name="kind" onchange="previewCover(this.form)">${["Стажування","Обмін","Волонтерство","Вакансія","Практика","Конкурс"].map(k=>`<option${o?.type===k?" selected":""}>${k}</option>`).join("")}</select></label>
  <label>Опис, завдання та вимоги<textarea name="info" required maxlength="1600">${esc(o?.info || "")}</textarea></label>
  <label>Фаза проєкту<select name="phase" onchange="syncPhaseControl(this.form)">${oppPhases.map(([k,l])=>`<option value="${k}"${phase===k?" selected":""}>${l}</option>`).join("")}</select></label>
  <label class="tile-check"><input type="checkbox" name="acceptsApplications" ${accepts&&canRecruit?"checked ":""}${canRecruit?"":"disabled"}>Набір відкрито (приймаються заявки)</label>
  <label>Тип винагороди<select name="paymentType" onchange="syncPaymentControl(this.form)"><option value="unpaid"${paymentType==="unpaid"?" selected":""}>Неоплачувана</option><option value="paid"${paymentType==="paid"?" selected":""}>Оплачувана</option></select></label>
  <label class="pay-details-wrap"${paymentType==="paid"?"":" hidden"}>Деталі винагороди<input name="pay" maxlength="60" placeholder="Наприклад, 12 000 ₴ / міс." value="${esc(o?.pay || "")}"></label>
  <label>Контактні дані організатора<input name="contact" maxlength="80" placeholder="${esc(currentUser.email)}" value="${esc(o?.contact || "")}"><small>Якщо залишити порожнім, буде використано ${esc(currentUser.email)}</small></label>
  <details class="ot-publish" open><summary>Теги можливості · обов’язково</summary><div class="ot-fields">${facetFields(true)}</div></details>
  <details class="ot-publish opt-cover"><summary>Додаткове оформлення</summary>${bannerFields()}</details>
  <small>${o ? (o.status === "Опубліковано" ? "Зміна лише тегів, фази або набору зберігає статус «Опубліковано»." : "Після збереження змін ви зможете надіслати можливість на модерацію.") : "Можливість буде збережено як чернетку. Потім її можна надіслати на модерацію."}</small>
  <small role="alert" class="banner-error"></small>
  <button class="primary banner-save">${o ? "Зберегти зміни" : "Створити чернетку"}</button></form>`;
}
function editOpportunity(i) {
  const idx = i - publicOffers.length;
  const o = data.own[idx];
  if (!o || !["Чернетка", "Потребує правок", "Опубліковано"].includes(o.status)) return;
  modal("Редагувати можливість", opportunityFormHtml(o));
  const f = dialog.querySelector("form");
  for (const id of o.tags || []) {
    const cb = f.querySelector('input[name="tags"][value="' + id + '"]');
    if (cb) cb.checked = true;
  }
  setupBanner(idx);
  syncPhaseControl(f);
  syncPaymentControl(f);
}
function submitForReview(i) {
  const idx = i - publicOffers.length;
  const o = data.own[idx];
  if (!o) return;
  if (o.status === "Потребує правок" && !o.editedAfterChanges) {
    toast("Внесіть зміни перед повторним надсиланням на модерацію");
    return;
  }
  if (o.status !== "Чернетка" && o.status !== "Потребує правок") return;
  o.status = "На розгляді";
  o.submittedAt = nowStamp();
  o.updatedAt = o.submittedAt;
  o.editedAfterChanges = false;
  save();
  pushNotification("Можливість надіслано на модерацію", o.t, i);
  toast("Можливість надіслано на модерацію!");
  render();
}
function deleteDraft(i) {
  const idx = i - publicOffers.length;
  const o = data.own[idx];
  if (!o || o.status !== "Чернетка") return;
  modal(
    "Видалити чернетку?",
    `<p>Чернетку «${esc(o.t)}» буде видалено без можливості відновлення.</p>` +
      `<div class="row">${btn("confirmDeleteDraft(" + idx + ")", "Видалити", "primary")}${btn("closeBox()", "Скасувати", "pad")}</div>`,
  );
}
function confirmDeleteDraft(idx) {
  data.own.splice(idx, 1);
  save();
  closeBox();
  detail = null;
  go(3, 3);
  toast("Чернетку видалено");
}
function toggleHiddenOffer(i) {
  const o = data.own[i - publicOffers.length];
  if (!o || o.status !== "Опубліковано") return;
  o.hidden = !o.hidden;
  o.updatedAt = nowStamp();
  save();
  render();
  toast(o.hidden ? "Можливість приховано з каталогу" : "Можливість знову видно в каталозі");
}

function oppStatusTone(s) {
  if (s === "Опубліковано" || s === "Прийнято") return "ot-status-ok";
  if (s === "Потребує правок" || s === "На розгляді") return "ot-status-warn";
  if (s === "Відхилено" || s === "Більше недоступно") return "ot-status-bad";
  if (s === "Чернетка" || s === "Відкликано" || s === "Тимчасово недоступно") return "ot-status-draft";
  return "";
}
function otCard(o, i, j) {
  const tone =
    {
      Вакансія: 1,
      Стажування: 0,
      Практика: 0,
      Волонтерство: 2,
      Обмін: 3,
      Конкурс: 2,
    }[o.type] ?? 0;
  const own = isOwnOffer(i);
  const unavail = opp === 1 && !own ? oppUnavailableReason(o) : "";
  const app = opp === 2 ? normalizeApp(data.apps[i]) : null;
  const cover = weaveCover(o);
  const org = esc(o.ownerName || o.org),
    showStatus = opp !== 0 && (opp !== 1 || !!unavail),
    badge =
      opp === 2 && app
        ? appStatuses[app.status] || "Надіслано"
        : unavail
          ? unavail
          : showStatus
            ? o.status || ""
            : "";
  const badgeTone = oppStatusTone(badge);
  const recruiting = isRecruitingFlag(o);
  const paid = isPaidOffer(o);
  const phaseText = "Фаза: " + phaseLabel(o.phase);
  const metaExtra =
    opp === 2 && app
      ? '<div class="ot-card-note"><small>Надіслано · ' +
        esc(fmtStamp(app.sentAt)) +
        "</small>" +
        (app.ownerComment
          ? '<small class="ot-card-comment">Коментар: ' + esc(app.ownerComment) + "</small>"
          : "") +
        (["sent", "under_review"].includes(app.status)
          ? '<div class="ot-card-actions">' + btn("confirmWithdrawApp(" + i + ")", "Відкликати", "link") + "</div>"
          : "") +
        "</div>"
      : opp === 3 && own
        ? '<div class="ot-card-note"><small>Створено · ' +
          esc(fmtStamp(o.createdAt)) +
          (o.hidden ? " · Приховано" : "") +
          "</small>" +
          (o.reason && (o.status === "Потребує правок" || o.status === "Відхилено")
            ? '<small class="ot-card-comment">Коментар модератора: ' + esc(o.reason) + "</small>"
            : "") +
          '<div class="ot-card-actions">' +
          btn("offer(" + i + ")", "Управління", "link") +
          btn(
            "people(" + i + ")",
            "Відгуки · " + (o.applicants || []).filter((a) => a.status !== "withdrawn").length,
            "link",
          ) +
          "</div></div>"
        : "";
  return (
    '<article class="panel poster-card ot-card ot' +
    tone +
    (unavail ? " is-unavailable" : "") +
    '" data-opp="' +
    i +
    '" style="--delay:' +
    Math.min(6, j) * 40 +
    'ms">' +
    btn(
      "offer(" + i + ")",
      cover +
        "<p>" +
        esc(unavail ? unavail : o.info) +
        "</p>",
      "course",
    ) +
    '<div class="ot-meta">' +
    (!unavail ? '<em class="' + (paid ? "is-paid" : "is-unpaid") + '">' + esc(paymentLabel(o, true)) + "</em>" : "") +
    (badge ? '<span class="ot-state ' + badgeTone + '">' + esc(badge) + "</span>" : "") +
    (!unavail ? '<b class="ot-phase" title="Фаза проєкту">' + esc(phaseText) + "</b>" : "") +
    (!unavail && !recruiting ? '<b class="ot-closed">Набір закрито</b>' : "") +
    "</div>" +
    (unavail ? "" : opportunityTags(o.tags)) +
    metaExtra +
    '<div class="ot-by"><span>' +
    esc((o.ownerName || o.org).trim().slice(0, 1)) +
    "</span><div>" +
    org +
    "<small>" +
    (own ? "Моє оголошення" : "Організатор") +
    "</small></div>" +
    (!own && opp !== 4 ? markBtn(i, data.fav.includes(i)) : "") +
    "</div></article>"
  );
}
function catalog() {
  const list = all();
  const modQueueCount = list.filter(
    (o, i) => o.status === "На розгляді" && (demoOtherMod || !isOwnOffer(i)),
  ).length;
  let items = list
    .map((o, i) => [o, i])
    .filter(
      ([o, i]) =>
        [
          (!o.status || o.status === "Опубліковано") && !o.hidden,
          data.fav.includes(i),
          !!data.apps[i],
          isOwnOffer(i),
          o.status === "На розгляді" && (demoOtherMod || !isOwnOffer(i)),
        ][opp],
    );
  if (opp === 3) {
    items.sort(([a], [b]) =>
      String(b.updatedAt || b.createdAt || "").localeCompare(
        String(a.updatedAt || a.createdAt || ""),
      ),
    );
  }
  const tools =
    '<div class="ot-tools">' +
    searchField(false) +
    '<select aria-label="Тип можливості" onchange="filter=this.value;filterOpportunities()"><option value="">Усі типи</option>' +
    offerTypes
      .map(
        (t) =>
          "<option " + (filter === t ? "selected" : "") + ">" + t + "</option>",
      )
      .join("") +
    "</select>" +
    '<button class="pad ot-toggle" aria-expanded="false" aria-controls="op-filters" onclick="const box=document.getElementById(\'op-filters\');box.hidden=!box.hidden;this.setAttribute(\'aria-expanded\',!box.hidden)">' +
    I("sliders", 17) +
    'Фільтри <b class="ot-num"></b></button>' +
    btn(
      "catalogWeather()",
      I("sun", 17) + "Погода · демо",
      "pad weather-open",
    ) +
    "</div>" +
    '<div class="panel ot-filters" id="op-filters" hidden><div class="ot-fields">' +
    facetFields() +
    '</div><div class="bar wrapline"><label class="ot-option"><input type="checkbox" class="ot-available" onchange="onlyAvailable=this.checked;persistTags();filterOpportunities()">Лише відкритий набір</label><select class="ot-payment" aria-label="Тип винагороди" onchange="paymentFilter=this.value;persistTags();filterOpportunities()"><option value="">Усі типи оплати</option><option value="paid"' +
    (paymentFilter === "paid" ? " selected" : "") +
    '>Оплачувана</option><option value="unpaid"' +
    (paymentFilter === "unpaid" ? " selected" : "") +
    ">Неоплачувана</option></select><small>У межах групи достатньо одного збігу. Між групами враховуються всі умови.</small></div></div>" +
    '<div class="ot-results"><strong class="ot-total" role="status"></strong><div class="ot-picked"></div>' +
    btn("resetFacets()", "Скинути все", "link ot-reset") +
    "</div>";
  const modSwitch =
    opp === 4
      ? '<div class="ot-mod-bar"><small>Власні оголошення виключено з вашої черги модерації.</small><label class="tile-check"><input type="checkbox" class="mod-demo-switch" ' +
        (demoOtherMod ? "checked " : "") +
        'onchange="demoOtherMod=this.checked;render()">Демо: інший модератор</label></div>'
      : "";
  return (
    '<div class="catalog-nav">' +
    tabs(
      [
        "Каталог",
        "Обране · " + data.fav.length,
        "Мої заявки",
        "Мої оголошення",
        "Модерація" + (modQueueCount ? " · " + modQueueCount : ""),
      ],
      opp,
      "opp",
    ) +
    btn(
      "hubGo('jobs')",
      I("spaces") + "Відкриті посади в Project Spaces " + arrow,
      "link",
    ) +
    "</div>" +
    (opp === 0 ? tools : modSwitch) +
    '<div class="ot-grid">' +
    items.map(([o, i], j) => otCard(o, i, j)).join("") +
    "</div>" +
    (opp === 0
      ? items.length
        ? '<div class="panel" id="none-found" hidden>Збігів немає. Змініть фільтри або пошуковий запит.</div>'
        : '<div class="panel" id="catalog-empty">У каталозі поки немає опублікованих можливостей.</div>'
      : items.length
        ? ""
        : '<div class="panel">' +
          [
            "",
            "Зберігайте цікаві можливості з каталогу.",
            "Ви ще не подали жодної заявки.",
            "Створіть перше оголошення.",
            "Нових оголошень на модерації немає.",
          ][opp] +
          "</div>")
  );
}
function all() {
  return publicOffers.concat(data.own, data.modPending || []);
}
function publish() {
  modal("Нова можливість", opportunityFormHtml(null));
  const f = dialog.querySelector("form");
  setupBanner();
  syncPhaseControl(f);
  syncPaymentControl(f);
}
function requestChanges(i) {
  modal(
    "Повернути на доопрацювання",
    `<form class="stack" onsubmit="event.preventDefault();review(${i},'changes',this.elements.reason.value)"><label>Коментар модератора (обов’язково)<textarea name="reason" required aria-label="Коментар модератора"></textarea></label><button class="primary">Повернути на доопрацювання</button></form>`,
  );
}
function reject(i) {
  modal(
    "Відхилити можливість",
    `<form class="stack" onsubmit="event.preventDefault();review(${i},'reject',this.elements.reason.value)"><label>Причина відхилення (обов’язково)<textarea name="reason" required aria-label="Причина"></textarea></label><small>Відхилення є остаточним: можливість не можна буде редагувати чи надіслати повторно.</small><button class="primary">Відхилити остаточно</button></form>`,
  );
}
function review(i, decision, reason = "") {
  const o = all()[i];
  if (!o || o.status !== "На розгляді") return;
  if (isOwnOffer(i) && !demoOtherMod) {
    toast("Модератор не може модерувати власне оголошення");
    return;
  }
  const mode = decision === true ? "approve" : decision === false ? "reject" : decision;
  if ((mode === "changes" || mode === "reject") && !reason.trim()) {
    toast("Вкажіть коментар модератора");
    return;
  }
  if (mode === "approve") {
    Object.assign(o, {
      status: "Опубліковано",
      reason: "",
      updatedAt: nowStamp(),
    });
    if (isOwnOffer(i) && (!o.applicants || !o.applicants.length)) {
      o.applicants = [
        {
          id: nextUID(),
          name: "Олена Бондар",
          email: "o.bondar@student.karazin.ua",
          contact: "@olena_bondar",
          brief: "Студентка 3 курсу, КС-32. Працюю з React та Figma.",
          motivation: "Маю досвід командної розробки та хочу долучитися до проєкту.",
          sentAt: "2026-12-14",
          status: "sent",
          ownerComment: "",
        },
      ];
    }
    pushNotification("Можливість схвалено та опубліковано", o.t, i);
  } else if (mode === "changes") {
    Object.assign(o, {
      status: "Потребує правок",
      reason: reason.trim(),
      editedAfterChanges: false,
      updatedAt: nowStamp(),
    });
    pushNotification("Потребує правок: " + reason.trim(), o.t, i);
  } else {
    Object.assign(o, {
      status: "Відхилено",
      reason: reason.trim(),
      updatedAt: nowStamp(),
    });
    pushNotification("Можливість відхилено: " + reason.trim(), o.t, i);
  }
  save();
  closeBox();
  go(3, 4);
  toast(
    mode === "approve"
      ? "Опубліковано в каталозі"
      : mode === "changes"
        ? "Повернуто на доопрацювання"
        : "Можливість відхилено",
  );
}
function confirmWithdrawApp(i) {
  const o = all()[i];
  const app = normalizeApp(data.apps[i]);
  if (!app || !["sent", "under_review"].includes(app.status)) return;
  modal(
    "Відкликати заявку?",
    `<p>Ви впевнені, що хочете відкликати заявку на «${esc(o?.t || "")}»?</p>` +
      `<small>Відкликати заявку на одну можливість можна не більше 3 разів (використано: ${app.withdrawCount || 0} з 3).</small>` +
      `<div class="row">${btn("withdrawApp(" + i + ")", "Відкликати заявку", "primary")}${btn("closeBox()", "Скасувати", "pad")}</div>`,
  );
}
function withdrawApp(i) {
  const app = normalizeApp(data.apps[i]);
  if (!app || !["sent", "under_review"].includes(app.status)) return;
  if ((app.withdrawCount || 0) >= 3) {
    toast("Досягнуто ліміту відкликань (3 рази)");
    closeBox();
    return;
  }
  app.status = "withdrawn";
  app.withdrawCount = (app.withdrawCount || 0) + 1;
  data.apps[i] = app;
  save();
  closeBox();
  render();
  toast("Заявку відкликано");
}
function people(i) {
  if (!isOwnOffer(i)) return;
  const o = data.own[i - publicOffers.length];
  const list = (o.applicants || [])
    .map((a, idx) => ({ a, idx }))
    .filter(({ a }) => a.status !== "withdrawn")
    .sort((x, y) => String(x.a.sentAt || "").localeCompare(String(y.a.sentAt || "")));
  modal(
    "Кандидати · " + list.length,
    list.length
      ? list
          .map(
            ({ a, idx }) =>
              `<div class="ot-applicant">` +
              `<div class="bar wrapline"><h3>${esc(a.name)}</h3><span class="tag ${a.status === "accepted" ? "good" : a.status === "rejected" ? "urgent" : ""}">${esc(appStatuses[a.status] || "Надіслано")}</span></div>` +
              `<small>${esc(a.email)} · Контакт: ${esc(a.contact)} · ${esc(fmtStamp(a.sentAt))}</small>` +
              (a.brief ? `<p><b>Про кандидата:</b> ${esc(a.brief)}</p>` : "") +
              `<p><b>Мотивація:</b> ${esc(a.motivation)}</p>` +
              (a.ownerComment ? `<div class="ot-callout"><small>Ваш коментар</small>${esc(a.ownerComment)}</div>` : "") +
              `<label>Коментар кандидату (необов’язково)<input id="app-comment-${idx}" value="${esc(a.ownerComment || "")}" placeholder="Додайте коментар або контакти"></label>` +
              `<div class="row">` +
              btn(`decide(${i},${idx},'under_review')`, "На розгляді", a.status === "under_review" ? "primary" : "pad") +
              btn(`decide(${i},${idx},'accepted')`, "Прийняти", a.status === "accepted" ? "primary" : "pad") +
              btn(`decide(${i},${idx},'rejected')`, "Відхилити", a.status === "rejected" ? "primary" : "pad") +
              `</div></div>`,
          )
          .join("")
      : "<p>Заявок ще немає.</p>",
  );
}
function decide(i, appIdx, status) {
  const o = data.own[i - publicOffers.length];
  const a = o?.applicants?.[appIdx];
  if (!a || a.status === "withdrawn") return;
  const commentEl = $("#app-comment-" + appIdx);
  const comment = commentEl ? commentEl.value.trim() : a.ownerComment || "";
  a.status = status;
  a.ownerComment = comment;
  save();
  pushNotification(
    `Статус заявки (${a.name}): ${appStatuses[status]}` + (comment ? " · " + comment : ""),
    o.t,
    i,
  );
  toast("Статус кандидата оновлено: " + appStatuses[status]);
  people(i);
}
function openNotification(id, oppId) {
  const n = (data.notifications || []).find((x) => x.id === id);
  if (n) n.read = true;
  save();
  closeBox();
  if (oppId != null && all()[oppId]) offer(oppId);
  else render();
}
function markAllNotificationsRead() {
  data.read = true;
  for (const n of data.notifications || []) n.read = true;
  save();
  render();
  notifications();
}
function notifications() {
  const list = data.notifications || [];
  const dynamicHtml = list
    .map((n) =>
      line(
        `openNotification('${n.id}',${n.oppId ?? "null"})`,
        tile(n.read ? 3 : 0, "compass"),
        (n.read ? "" : '<i class="ot-unread-dot" aria-hidden="true"></i>') + esc(n.text),
        esc(n.sub) + " · " + esc(n.createdAt || ""),
      ),
    )
    .join("");
  modal(
    "Сповіщення",
    (hasUnreadNotifications()
      ? '<div class="ot-notif-bar">' + btn("markAllNotificationsRead()", "Позначити всі як прочитані", "link") + "</div>"
      : "") +
      "<div>" +
      dynamicHtml +
      line(
        "data.read=true;save();gradeInfo(1)",
        tile(1, "star"),
        "Нова оцінка · 20 / 20",
        courses[1],
      ) +
      taskRow(0) +
      line("data.read=true;save();offer(0)", tile(2, "cap"), "Відкрито набір", offers[0].t) +
      "</div>",
  );
}
function profile() {
  go(4);
}
const avatarFaces = ["", "star", "moon", "globe", "cap", "code", "sun", "book"];
const avatarName = [
  "Ініціали",
  "Зірка",
  "Місяць",
  "Планета",
  "Академічна шапка",
  "Код",
  "Сонце",
  "Книга",
];
function avatarCSS(id) {
  let [background, color] = colors[id].split(" ");
  return { background, color };
}
function signOut() {
  login = true;
  clockState.active = false;
  clockState.end = 0;
  clockState.remaining = clockState.duration;
  navigate(0, 0, true);
}
function moodle() {
  modal(
    "Moodle",
    data.linked
      ? "<p>Навчальний профіль підключено. Курси, оцінки та завдання показані на прикладі демоданих.</p>" +
          btn("data.linked=false;save();go(1)", "Від’єднати в демо", "pad")
      : "<p>Підключіть демопрофіль, щоб переглянути навчальні матеріали, завдання та оцінки.</p>" +
          btn(
            "data.linked=true;save();go(1)",
            "Підключити демопрофіль",
            "primary",
          ),
  );
}
function chooseTheme(n) {
  data.themeId = n;
  data.dark = themeList[n].night;
  if (!save()) toast("Тема діятиме до перезавантаження");
  document.body.classList.toggle("dark", data.dark);
  document.body.classList.toggle("notion", n === 2);
  appearance();
  if (login || page === 4) setTimeout(render, 0);
}
function theme() {
  openThemePanel();
}
function render() {
  releasePage();
  if (detail?.kind === "assignment" && !data.openTasks.includes(detail.i)) {
    data.openTasks.push(detail.i);
    save();
  }
  document.body.classList.toggle("dark", data.dark);
  document.body.classList.toggle("notion", data.themeId === 2);
  document.title =
    (detail
      ? detail.kind === "course"
        ? courses[detail.i]
        : detail.kind === "assignment"
          ? tasks[detail.i]
          : all()[detail.i].t
      : login
        ? "Вхід"
        : page === 1 && study === 2
          ? "Оцінки"
          : page === 1 && study === 1
            ? "Планер завдань"
            : page === 5
              ? "Project Spaces"
              : nav[page] || "Профіль") + " · UniVerse";
  $("header").hidden = login;
  $("header").innerHTML =
    '<div class="wrap">' +
    btn("go(0)", logo, "brand") +
    '<nav aria-label="Основна навігація">' +
    nav
      .map((t, i) =>
        btn(
          "go(" + i + ")",
          I(navIcons[i]) + t,
          i === page ? "active" : "",
        ),
      )
      .join("") +
    btn("go(5)", I("spaces") + "Project Spaces", page === 5 ? "active" : "") +
    '</nav><div class="tools">' +
    btn("palette()", I("search") + '<span>Пошук</span><kbd>Ctrl K</kbd>', "round portal-search", "Пошук · Ctrl K") +
    '<div class="language-switch" role="group">'+portalLanguage.controls+'</div>' +
    btn("theme()", I("sun"), "round mode-button", "Теми оформлення") +
    btn(
      "notifications()",
      I("bell"),
      "round " + (hasUnreadNotifications() ? "dot" : ""),
      "Сповіщення",
    ) +
    btn(
      "profile()",
      avatarFaces[data.avatarId] ? I(avatarFaces[data.avatarId]) : "ЄБ",
      "avatar" + (page === 4 ? " selected" : " "),
      "Мій профіль",
    ) +
    "</div></div>";
  $("header nav .active, header .tools .selected")?.setAttribute("aria-current","page");
  Object.assign($(".tools .avatar").style, avatarCSS(data.paletteId));
  document.body.classList.toggle("welcome", login);
  $("main").innerHTML = login
    ? '<div id="sign-in"></div>'
    : detail
      ? '<div id="detail-view"></div>'
      : page === 5
        ? '<div id="uni-hub"></div>'
        : page === 4
          ? '<div id="account"></div>'
          : page === 0
            ? data.linked
              ? home()
              : panel(
                  "Привіт, Єгоре!",
                  "Підключіть Moodle, щоб побачити огляд навчання.",
                  btn("moodle()", "Підключити", "pad"),
                )
            : page === 2 ? '<section id="productivity" aria-label="Продуктивність"></section>'
            : '<div class="page"><div class="bar wrapline">' + sectionHeading() +
              (page === 3 && opp === 3
                ? btn("publish()", "＋ Створити", "primary")
                  : "") +
              "</div>" +
              [home, studyPage, null, catalog][page]() +
              "</div>";
  $("footer").innerHTML =
    btn("customize()", I("sliders", 17) + "Вигляд і рух", "link") +
    "Демо · 14 грудня 2026 · Локальні дані " +
    btn("resetDemo()", "Скинути демо", "link");
  countdown();
  document.querySelectorAll(".ot-tags[data-limit]").forEach(row=>foldTagRow(row));
  mountPage();
}
function resetDemo() {
  modal(
    "Скинути демо?",
    "Усі локальні дані, зокрема розкладки, проєкти та профілі Project Spaces, буде видалено." +
      btn(
        "try{localStorage.removeItem('universe-canvas-1');indexedDB.deleteDatabase('universe-canvas-media')}catch{}location.reload()",
        "Скинути",
        "primary",
      ),
  );
}
let chartCourse = -1,
  chartPeriod = 15;
function courseGrades(i) {
  chartCourse = i;
  go(1, 2);
}
