// Local Project Spaces demo. One position per term. Never mutate a closed term.
const hubTags = (s) => [
  ...new Set(
    (s || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
  ),
];
const hubStatuses = [
  "Відкритий до пропозицій",
  "У пошуку",
  "Набираю команду",
  "Не шукаю",
];
const hubDate = () => new Date().toLocaleDateString("sv-SE");
const hubInitials = (p) =>
  p.name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");
function hubSeed() {
  const people = [
    [
      "Єгор Бондаренко",
      "y.bondarenko",
      "Frontend developer",
      "React, Git, JavaScript",
      "Освіта, Візуалізація",
      "Створюю інтерфейси, які спрощують навчання. Шукаю команду для роботи над продуктом.",
      1,
      "",
      "yehor-b",
    ],
    [
      "Софія Мельник",
      "s.melnyk",
      "Дослідниця даних",
      "Python, SQL, GIS",
      "Екологія, Візуалізація",
      "Досліджую міські теплові острови за супутниковими знімками.",
      2,
      "Геоінформатика · Лабораторія просторових даних",
      "sofia-geo",
    ],
    [
      "Данило Бондар",
      "d.bondar",
      "Backend developer",
      "Node.js, Git, SQL",
      "Освіта, API",
      "Проєктую сервіси для університетських спільнот.",
      2,
      "",
      "db-dev",
    ],
    [
      "Марта Лісова",
      "m.lisova",
      "UX дизайнерка",
      "Figma, UX, Інтерв’ю",
      "Освіта, Доступність",
      "Проводжу дослідження та тестую доступність цифрових продуктів.",
      1,
      "",
      "ml-design",
    ],
    [
      "Андрій Ткач",
      "a.tkach",
      "Науковець · NLP",
      "Python, NLP, Git",
      "Мова, Освіта",
      "Вивчаю українські діалекти та розробляю мовні моделі.",
      0,
      "Комп’ютерна лінгвістика · Центр цифрової гуманітаристики",
      "tkach-nlp",
    ],
    [
      "Олена Кравець",
      "o.kravets",
      "Mobile developer",
      "Kotlin, Git, API",
      "Спорт, Здоров’я",
      "Працюю над мобільними застосунками для спорту.",
      1,
      "",
      "ol-mobile",
    ],
  ].map(
    (
      [name, email, title, skills, interests, bio, status, science, git],
      id,
    ) => ({
      id,
      name,
      email: email + "@karazin.ua",
      title,
      skills,
      interests,
      bio,
      status,
      science,
      git,
      scientist: !!science,
      publications: science
        ? id === 1
          ? "Температурні карти Харкова · 2025"
          : "Говірки Слобожанщини · 2026"
        : "",
      format: id === 1 ? "Гібридно" : "Онлайн",
      experience: [],
      passed: id === 0 ? [0, 1, 2] : [],
      orcid: "",
    }),
  );
  const projects = [
    [
      "Atlas Lab",
      "Інтерактивна мапа зелених зон Харкова. Поєднуємо відкриті дані, міські дослідження та історії мешканців.",
      "Візуалізація, Екологія, GIS",
      1,
      "Frontend developer",
      "React, JavaScript, Git",
    ],
    [
      "Study Loop",
      "Платформа взаємного навчання. Допомагаємо студентам знаходити менторів і створювати навчальні групи.",
      "Освіта, UX, API",
      2,
      "UX дизайнер",
      "Figma, UX, Інтерв’ю",
    ],
    [
      "Голос міста",
      "Збираємо корпус українського мовлення та створюємо пошук за говірками для дослідників.",
      "Мова, NLP, Освіта",
      4,
      "Аналітик даних",
      "Python, SQL, Git",
    ],
    [
      "Campus Run",
      "Трекер студентських забігів із календарем, маршрутами та персональною статистикою.",
      "Спорт, Здоров’я",
      0,
      "Mobile developer",
      "Kotlin, API, Git",
    ],
  ].map(([name, about, tags, owner, title, skills], i) => ({
    id: String(i),
    name,
    about,
    tags,
    owner,
    format: i === 2 ? "Гібридно" : "Онлайн",
    reviews: [],
    roles: [
      {
        id: "lead" + i,
        title: "Керівник проєкту",
        member: owner,
        start: "2026-09-01",
        skills: tags,
      },
      {
        id: "job" + i,
        title,
        skills,
        open: true,
        description: "До 8 годин на тиждень · спільна робота над прототипом",
        requests: [],
      },
    ],
  }));
  projects[3].roles[1].requests.push({
    who: 5,
    state: "Заявка",
    message: "Розробляю на Kotlin. Можу почати цього тижня.",
  });
  projects[1].roles.push({
    id: "past",
    member: 0,
    title: "Розробник інтерфейсів",
    skills: "React, Git",
    start: "2026-03-01",
    end: "2026-08-31",
    description: "Створив пошук менторів і адаптивний каталог.",
  });
  projects[1].reviews.push({
    by: 0,
    rating: 5,
    text: "Отримав корисний зворотний зв’язок від ментора.",
  });
  return { people, projects, actor: 0, pending: {}, cv: {}, feedback: {} };
}
const hub = (data.hub ??= hubSeed());
const studyInfo = "Факультет комп’ютерних наук · КС-31";
const primaryStudent = hub.people[0];
if (primaryStudent.name === "Єгор Коваленко") {
  primaryStudent.name = "Єгор Бондаренко";
  if (primaryStudent.email === "y.kovalenko@karazin.ua")
    primaryStudent.email = "y.bondarenko@karazin.ua";
  if (primaryStudent.git === "yehor-k") primaryStudent.git = "yehor-b";
}
const hubMe = () => hub.people[hub.actor];
const hubTerms = (id) =>
  hub.projects.flatMap((p) =>
    p.roles.filter((r) => r.member === id).map((r) => ({ ...r, project: p })),
  );
const hubSkills = (p) => [
  ...new Set([
    ...hubTags(p.skills),
    ...p.passed.map((i) => courses[i]),
    ...hubTerms(p.id).flatMap((r) => hubTags(r.skills)),
  ]),
];
const hubOpen = (r) => r.open && r.member == null;
function hubMatch(person, p, r) {
  const pool = [
    ...hubSkills(person),
    ...hubTags(person.interests),
    person.format,
  ].map((t) => t.toLowerCase());
  return [
    ...new Set([...hubTags(p.tags), ...hubTags(r?.skills), p.format]),
  ].filter((t) => pool.includes(t.toLowerCase()));
}
function hubGo(path = "") {
  remember();
  page = 5;
  detail = null;
  visit("hub" + (path ? "/" + path : ""));
}
function hubCommit(path, message) {
  const stored = save();
  setTimeout(() => {
    closeBox();
    if (path != null) hubGo(path);
    else render();
    if (!stored || message)
      toast(stored ? message : "Лише до перезавантаження");
  }, 0);
}
function HLink({ to, children, cls = "link", ...props }) {
  return (
    <button
      type="button"
      className={cls}
      onClick={later(() => hubGo(to))}
      {...props}
    >
      {children}
    </button>
  );
}
function HFace({ p }) {
  return (
    <span className="h-face" style={avatarCSS(p.id)}>
      {hubInitials(p)}
    </span>
  );
}
const tagKey = value => value.trim().toLocaleLowerCase("uk");
function HChips({items, filterTag, matches = [], limit = 7}) {
  const [expanded, expand] = useState(false);
  const names = [...new Map(items.filter(Boolean).map(t=>[tagKey(t),t])).values()];
  const selected = filterTag?.selected || "";
  const marked = new Set(matches.map(tagKey));
  const score = t => tagKey(t)===tagKey(selected) ? 2 : Number(marked.has(tagKey(t)));
  names.sort((a,b)=>score(b)-score(a));
  if (!names.length) return null;
  return (
    <div className="h-chips" onClick={e=>e.stopPropagation()}>
      {names.slice(0,expanded ? names.length : limit).map(name=>{
        const active = score(name)===2;
        const shared = marked.has(tagKey(name));
        const props = {className:"space-tag"+(shared?" shared":""), title:shared?name+" · Збіг з профілем":name};
        return filterTag ? (
          <button type="button" key={name} {...props} aria-pressed={active}
            onClick={()=>filterTag.select(active?"":name)}>{name}</button>
        ) : <span key={name} {...props}>{name}</span>;
      })}
      {names.length>limit && <button type="button" className="tags-more" aria-expanded={expanded}
        aria-label={expanded?"Згорнути теги":"Показати решту тегів · "+(names.length-limit)}
        onClick={()=>expand(!expanded)}>{expanded?"Згорнути":"+"+(names.length-limit)}</button>}
    </div>
  );
}
function SpaceCard({to,cls,children}) {
  return <article className={"panel space-card "+cls} onClick={later(()=>hubGo(to))}>
    {children}
  </article>;
}
function HField({
  obj,
  set,
  k,
  label,
  options,
  area,
  required = false,
  ...rest
}) {
  const Tag = area ? "textarea" : options ? "select" : "input";
  return (
    <label>
      {label}
      <Tag
        name={k}
        value={obj[k] ?? ""}
        required={required}
        onChange={(e) => set({ ...obj, [k]: e.target.value })}
        {...rest}
      >
        {options?.map((o, i) => (
          <option key={i} value={Array.isArray(o) ? o[0] : o}>
            {Array.isArray(o) ? o[1] : o}
          </option>
        ))}
      </Tag>
    </label>
  );
}
function HEmpty({ children = "Немає збігів. Спробуйте інші фільтри." }) {
  return <p className="h-empty">{children}</p>;
}
const hubColors = [
  "#7454e8",
  "#158878",
  "#d25277",
  "#3973eb",
  "#b36820",
  "#953cc6",
  "#297585",
  "#454553",
];
function projectPaint(p) {
  // Stable seed keeps existing project covers unchanged after the rename.
  const seed = weaveSeed({ org: "UniHub", t: p.id });
  const color =
    p.coverColor ||
    hubColors[Number(p.id) % hubColors.length] ||
    hubColors[seed % hubColors.length];
  return {
    color,
    artSeed: p.artSeed ?? seed,
    pattern: p.autoPattern
      ? null
      : (p.pattern ?? (Number(p.id) < 4 ? [5, 1, 0, 4][Number(p.id)] : null)),
  };
}
function ProjectCover({ p }) {
  const { color, artSeed, pattern } = projectPaint(p);
  const art = React.useMemo(
    () => ribbonArt({ artSeed, pattern }),
    [artSeed, pattern],
  );
  return (
    <span
      className={"project-cover" + (p.frozen ? " frozen" : "")}
      style={{ "--project-hue": color }}
    >
      <span
        className="ribbon-layer"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: art }}
      />
      <b>{p.name.trim() || "Назва проєкту"}</b>
    </span>
  );
}
function ProjectDesign({ v, set }) {
  const { color, pattern } = projectPaint(v);
  return (
    <div className="project-design">
      <ProjectCover p={v} />
      <div className="project-palette">
        {hubColors.map((c) => (
          <button
            key={c}
            type="button"
            title={c}
            aria-label={"Колір " + c}
            aria-pressed={c === color}
            style={{ background: c }}
            onClick={() => set({ ...v, coverColor: c })}
          />
        ))}
        <input
          type="color"
          aria-label="Власний колір"
          value={color}
          onChange={(e) => set({ ...v, coverColor: e.target.value })}
        />
      </div>
      <div className="h-fields">
        <label>
          Візерунок
          <select
            name="pattern"
            value={pattern ?? ""}
            onChange={(e) =>
              set({
                ...v,
                pattern: e.target.value === "" ? null : Number(e.target.value),
                autoPattern: e.target.value === "",
              })
            }
          >
            <option value="">Автоматично</option>
            {weaveNames.map((name, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Рух
          <select
            name="motion"
            value={v.frozen ? "off" : "on"}
            onChange={(e) => set({ ...v, frozen: e.target.value === "off" })}
          >
            <option value="on">Анімація</option>
            <option value="off">Без руху</option>
          </select>
        </label>
      </div>
      {!data.motion && !v.frozen && (
        <small>Анімації вимкнено в налаштуваннях вигляду.</small>
      )}
    </div>
  );
}
Object.assign(icons,{
  spaces:"M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5",
  talentGroup:"M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M8.5 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM16 4a4 4 0 0 1 0 7M17 14q5 1 5 7",
  spaceRole:"M3 7h18v13H3zM8 7V4h8v3M3 11q9 5 18 0M12 12v3",
  spaceUser:"M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21a8 7 0 0 1 16 0",
  spaceInbox:"M3 5h18v14H3zM3 6l9 7 9-7",
  spaceShield:"M12 2 4 5v6q0 7 8 11 8-4 8-11V5L12 2Zm-4 9 3 3 5-6"
});
function HTalent({ p, filterTag }) {
  return (
    <SpaceCard cls="h-talent" to={"person/" + p.id}>
      <div className="row">
        <HFace p={p} />
        <div>
          <h3>{p.name}</h3>
          <small>{p.title}</small>
        </div>
      </div>
      <span className="h-status" data-status={p.status}>
        {hubStatuses[p.status]}<span>{p.format}</span>
      </span>
      <p>{p.bio}</p>
      <HChips items={hubSkills(p)} limit={4} filterTag={filterTag} />
      <button className="space-contact" aria-label={"Профіль · "+p.name}><Icon k="spaceInbox" size={15}/><span>{p.email}</span><Icon k="arrow" size={16}/></button>
    </SpaceCard>
  );
}
function HProjectCard({ p, r, match, filterTag }) {
  const count = p.roles.filter(hubOpen).length;
  const team=[...new Set(p.roles.filter(role=>role.member!=null&&!role.end).map(role=>role.member))].map(id=>hub.people[id]).filter(Boolean);
  return (
    <SpaceCard cls="h-project" to={"project/" + p.id + (r ? "/" + r.id : "")}>
      <ProjectCover p={p} />
      <div className="h-copy">
        <div className="space-meta">
          <span className="space-open" data-open={!!count}>
            {r?"Відкрита посада":count?"Вакансії · "+count:"Набір закрито"}
          </span>
          <small>{p.format}</small>
        </div>
        {r && <h3>{r.title}</h3>}
        <p>{r?.description || p.about}</p>
        <HChips items={hubTags(r?.skills || p.tags)} limit={4} filterTag={filterTag} matches={match} />
        {!!match.length && (
          <span className="h-reason"><Icon k="focus" size={14}/> Збіг · {match.join(" · ")}</span>
        )}
        <button className="space-team" aria-label={"Відкрити · "+(r?.title || p.name)}>
          <span className="team-pile" title={team.map(person=>person.name).join(", ")}>
            {team.slice(0,3).map(person=><HFace key={person.id} p={person}/>)}
          </span>
          <span>{team.length===1?team[0].name:"У команді · "+team.length}</span>
          <Icon k="arrow" size={17}/>
        </button>
      </div>
    </SpaceCard>
  );
}
function HDirectory({ tab }) {
  const [q, search] = useState(""),
    [filter, choose] = useState(""),
    [selected, select] = useState(""),
    filterTag = {selected,select},
    hasTag = tags => !selected || tags.some(t=>tagKey(t)===tagKey(selected)),
    people = tab === "people",
    jobs = tab === "jobs",
    me = hubMe();
  const includes = (arr) =>
    q
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .every((w) => portalLanguage.search(arr.join(" ")).includes(w));
  const persons = hub.people.filter(
    (p) =>
      hasTag(hubSkills(p)) && includes([
        p.name,
        p.title,
        p.email,
        p.id === 0 ? studyInfo : "",
        p.science,
        p.git,
        p.interests,
        ...profileTraining(p).flatMap((b) => ["AWS Trained", b.name, b.role]),
        ...hubSkills(p),
      ]) &&
      (!filter ||
        (filter === "Науковці"
          ? p.scientist
          : hubStatuses[p.status] === filter)),
  );
  const cards = hub.projects
    .flatMap((p) =>
      (jobs ? p.roles.filter(hubOpen) : [null]).map((r) => ({
        p,
        r,
        match: hubMatch(
          me,
          p,
          r || {
            skills: p.roles
              .filter(hubOpen)
              .map((v) => v.skills)
              .join(","),
          },
        ),
      })),
    )
    .filter(
      ({ p, r, match }) =>
        hasTag(hubTags(r?.skills || p.tags)) && includes([
          p.name,
          p.tags,
          p.about,
          r?.title,
          r?.skills,
          ...p.roles.map((v) => v.title),
        ]) &&
        (!filter ||
          (filter === "Мої"
            ? p.roles.some((v) => v.member === me.id)
            : filter === "З набором"
              ? p.roles.some(hubOpen)
              : p.owner !== me.id && match.some((t) => t !== p.format))),
    )
    .sort((a, b) => b.match.length - a.match.length);
  return (
    <>
      <div className="h-tools">
        <div className="space-search"><Icon k="search" size={18}/>
        <input
          type="search"
          aria-label="Пошук в Project Spaces"
          placeholder={
            people
              ? "Ім’я, корпоративна пошта, Git або навички"
              : "Назва, посада чи технологія"
          }
          value={q}
          onChange={(e) => search(e.target.value)}
        /></div>
        <select
          aria-label="Фільтр каталогу"
          value={filter}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">Усі</option>
          {(people
            ? ["Науковці", ...hubStatuses]
            : jobs
              ? ["Для мене"]
              : ["Для мене", "Мої", "З набором"]
          ).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="space-summary">
        <span role="status">Знайдено · <b>{(people?persons:cards).length}</b></span>
        {selected && <button className="selected-tag" onClick={()=>select("")} aria-label={"Прибрати фільтр · "+selected}>{selected}<Icon k="close" size={13}/></button>}
        {(filter||q||selected) ? <button className="link" onClick={()=>{search("");choose("");select("")}}>Скинути <Icon k="close" size={13}/></button>
        : !people && <span>Спочатку збіги за навичками, інтересами й форматом</span>}
      </div>
      <div className="h-grid">
        {people
          ? persons.map((p) => <HTalent key={p.id} p={p} filterTag={filterTag} />)
          : cards.map((c) => <HProjectCard key={c.r?.id || c.p.id} {...c} filterTag={filterTag} />)}
      </div>
      {!(people ? persons : cards).length && <HEmpty />}
    </>
  );
}

function HEdit() {
  const me = hubMe(),
    [v, set] = useState(hub.pending[me.id] || me);
  const [term, pick] = useState(""),
    roles = hubTerms(me.id);
  const field = (k, label, opts = {}) => (
    <HField {...{ obj: v, set, k, label }} {...opts} />
  );
  function job(idx, patch) {
    set({
      ...v,
      experience: v.experience.map((x, i) => (i === idx ? patch : x)),
    });
  }
  return (
    <form
      className="panel h-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!v.title.trim() || !v.bio.trim())
          return toast("Заповніть спеціалізацію та опис");
        hub.pending[me.id] = { ...v, status: +v.status };
        delete hub.feedback[me.id];
        hubCommit("person/" + me.id, "Зміни надіслано на модерацію");
      }}
    >
      <h2>Редагувати профіль</h2>
      <small>
        {me.name} · {me.email} · Дані університету
      </small>
      {field("title", "Спеціалізація", { required: true })}
      {field("bio", "Про мене", { area: true, required: true })}
      <div className="h-fields">
        {field("status", "Статус", {
          options: hubStatuses.map((s, i) => [i, s]),
        })}
        {field("format", "Формат роботи", {
          options: ["Онлайн", "Гібридно", "Офлайн"],
        })}
      </div>
      {field("skills", "Навички через кому")}
      {field("interests", "Інтереси через кому")}
      {field("git", "GitHub / GitLab · ім’я або адреса")}
      <label className="h-tick">
        <input
          type="checkbox"
          checked={v.scientist}
          onChange={() => set({ ...v, scientist: !v.scientist })}
        />
        Профіль науковця
      </label>
      {v.scientist && (
        <>
          {field("science", "Напрям досліджень і лабораторія", {
            required: true,
          })}
          {field("orcid", "ORCID")}
          {field("publications", "Публікації та посилання", { area: true })}
        </>
      )}
      <h2>Досвід</h2>
      <small>
        Участь в Project Spaces додається автоматично. Зовнішній досвід можна вписати
        вручну.
      </small>
      {!!roles.length && (
        <>
          <label>
            Посада в Project Spaces
            <select value={term} onChange={(e) => pick(e.target.value)}>
              <option value="">Виберіть посаду, щоб описати внесок</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} · {r.project.name}
                </option>
              ))}
            </select>
          </label>
          {term && (
            <label>
              Мій внесок
              <textarea
                value={
                  v.contributions?.[term] ??
                  roles.find((r) => r.id === term).description ??
                  ""
                }
                onChange={(e) =>
                  set({
                    ...v,
                    contributions: {
                      ...v.contributions,
                      [term]: e.target.value,
                    },
                  })
                }
              />
            </label>
          )}
        </>
      )}
      {v.experience.map((x, i) => (
        <div className="h-form h-sub" key={i}>
          {[
            ["title", "Посада"],
            ["org", "Організація"],
            ["start", "Початок"],
            ["end", "Завершення, якщо є"],
            ["description", "Що ви робили"],
          ].map(([k, label], j) => (
            <HField
              key={k}
              obj={x}
              set={(o) => job(i, o)}
              k={k}
              label={label}
              required={j < 3}
              type={j === 2 || j === 3 ? "date" : "text"}
              min={j === 3 ? x.start : undefined}
              max={j === 2 ? hubDate() : undefined}
            />
          ))}
          <button
            type="button"
            className="link"
            onClick={() =>
              set({ ...v, experience: v.experience.filter((_, j) => j !== i) })
            }
          >
            Прибрати
          </button>
        </div>
      ))}
      <button
        type="button"
        className="pad"
        onClick={() => set({ ...v, experience: [...v.experience, {}] })}
      >
        ＋ Зовнішній досвід
      </button>
      <button className="primary">Надіслати на модерацію</button>
    </form>
  );
}
function HExperience({ p, cv = false }) {
  const list = [...hubTerms(p.id), ...p.experience].sort((a, b) =>
    b.start.localeCompare(a.start),
  );
  return list.length ? (
    list.map((r, i) => (
      <div key={i} className="h-entry">
        <b>
          {r.title} ·{" "}
          {r.project && !cv ? (
            <HLink to={"project/" + r.project.id}>{r.project.name} ↗</HLink>
          ) : (
            r.project?.name || r.org
          )}
        </b>
        <small>
          {r.start} — {r.end || "дотепер"}{" "}
          {r.project ? " · Підтверджено участю" : ""}
        </small>
        <p>{p.contributions?.[r.id] || r.description}</p>
      </div>
    ))
  ) : (
    <HEmpty>Досвіду ще немає</HEmpty>
  );
}
function HScience({ p }) {
  return (
    <div>
      <h3>Науковий профіль</h3>
      <p>{p.science}</p>
      {p.orcid && <small>ORCID · {p.orcid}</small>}
      <p>{p.publications}</p>
    </div>
  );
}
function hBadges(p) {
  const terms = hubTerms(p.id);
  return [
    ["Командний гравець", "Участь у проєкті", terms.length > 0],
    [
      "Наставник",
      "Керівництво проєктом",
      hub.projects.some((x) => x.owner === p.id),
    ],
    ["Фінішер", "Завершена посада", terms.some((x) => x.end)],
    ["Ерудит", "Три пройдені дисципліни", p.passed.length >= 3],
    [
      "Дослідник",
      "Публікація в науковому профілі",
      p.scientist && p.publications?.trim(),
    ],
  ];
}
function hRecommendations(p) {
  return hub.projects
    .filter(
      (x) =>
        x.owner !== p.id && !x.roles.some((r) => r.member === p.id && !r.end),
    )
    .flatMap((x) =>
      x.roles
        .filter(hubOpen)
        .map((r) => ({ p: x, r, match: hubMatch(p, x, r) })),
    )
    .filter((c) => c.match.some((s) => s !== c.p.format))
    .sort((a, b) => b.match.length - a.match.length);
}
// Self-reported training, rendered locally. No credential IDs or network verification.
const cloudTraining = [
  {
    id: "architect",
    name: "Cloud Architecting",
    role: "Architect",
    color: "#9473ff",
    light: "#d6ceff",
    skills: ["AWS", "Amazon VPC", "Elastic Load Balancing", "Auto Scaling"],
    about:
      "Проєктування хмарної інфраструктури, мереж і відмовостійких застосунків.",
  },
  {
    id: "foundation",
    name: "Cloud Foundations",
    role: "Foundations",
    color: "#139dc2",
    light: "#a5ecff",
    skills: ["AWS", "Amazon EC2", "Amazon S3", "AWS IAM"],
    about:
      "Основи хмарних обчислень, зберігання даних, керування доступом і витратами.",
  },
  {
    id: "developer",
    name: "Cloud Developing",
    role: "Developer",
    color: "#dd732c",
    light: "#ffd18b",
    skills: ["AWS", "AWS Lambda", "Amazon DynamoDB", "Amazon API Gateway"],
    about:
      "Розробка хмарних застосунків, робота з API та безсерверними сервісами.",
  },
];
function profileTraining(p) {
  if (p.id !== 0) return [];
  return cloudTraining
    .filter((b) => !hub.badgePrefs?.hidden?.includes(b.id))
    .sort(
      (a, b) =>
        Number(b.id === hub.badgePrefs?.pin) -
        Number(a.id === hub.badgePrefs?.pin),
    );
}
function CloudEmblem({ badge: b }) {
  const edges = "60,3 109,31 109,89 60,117 11,89 11,31";
  return (
    <svg viewBox="0 0 120 120" className="cloud-emblem" aria-hidden="true">
      <polygon points={edges} fill={b.color} />
      <polygon
        points={edges}
        fill="#162237"
        stroke={b.light}
        strokeWidth="1.8"
        transform="translate(6 6) scale(.9)"
      />
      <path d="M60 11L102 35V64L60 91L18 64V35Z" fill={b.color} opacity=".18" />
      <text
        x="60"
        y="36"
        textAnchor="middle"
        fontSize="20"
        fontWeight="650"
        fill="#fff"
        letterSpacing="-1"
      >
        aws
      </text>
      <path
        d="M44 39Q60 48 76 39M72 38H77L76 42"
        stroke="#ffad36"
        fill="none"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <g
        stroke={b.light}
        strokeWidth="2.3"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      >
        {b.id === "architect" ? (
          <>
            <path d="M60 59V66M44 71V66H76V71" />
            {[
              [60, 54],
              [44, 75],
              [76, 75],
            ].map(([x, y]) => (
              <rect key={x} x={x - 6} y={y - 4} width="12" height="8" rx="2" />
            ))}
          </>
        ) : b.id === "foundation" ? (
          <path d="M40 59L60 50L80 59L60 68ZM40 66L60 75L80 66M40 73L60 82L80 73" />
        ) : (
          <path d="M51 55L40 65L51 75M69 55L80 65L69 75M64 51L56 79" />
        )}
      </g>
      <path d="M19 83H101L91 96H29Z" fill={b.light} />
      <text
        x="60"
        y="92.5"
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="800"
        letterSpacing="1.4"
        fill="#142139"
      >
        TRAINED
      </text>
    </svg>
  );
}
function BadgeManager({ refresh }) {
  const [hidden, update] = useState(hub.badgePrefs?.hidden || []);
  return (
    <div className="stack">
      <p>
        Виберіть бейджі AWS для профілю та резюме. Демоімпорт працює локально
        без підключення до Credly.
      </p>
      {cloudTraining.map((b) => (
        <label className="badge-choice" key={b.id}>
          <CloudEmblem badge={b} />
          <span className="grow">
            {b.name}
            <small>AWS Trained</small>
          </span>
          <input
            type="checkbox"
            checked={!hidden.includes(b.id)}
            onChange={() =>
              update(
                hidden.includes(b.id)
                  ? hidden.filter((k) => k !== b.id)
                  : [...hidden, b.id],
              )
            }
          />
        </label>
      ))}
      <button
        className="primary save-badges"
        onClick={later(() =>
          refresh({
            hidden,
            pin: hidden.includes(hub.badgePrefs?.pin)
              ? null
              : hub.badgePrefs?.pin,
          }),
        )}
      >
        Застосувати · {3 - hidden.length}
      </button>
    </div>
  );
}
function BadgeDetails({ badge: b, own, refresh }) {
  const pinned = hub.badgePrefs?.pin === b.id;
  return (
    <div className="stack">
      <div className="badge-focus" style={{ "--gem": b.color }}>
        <CloudEmblem badge={b} />
        <h2>{b.name}</h2>
        <small>Amazon Web Services · AWS Trained</small>
      </div>
      <p>{b.about}</p>
      <HChips items={b.skills} />
      <small>
        Демоімпорт Credly · Значок за навчання. Перевірку в Credly не виконано.
        Це не сертифікація AWS Certified.
      </small>
      {own && (
        <button
          className="pad pin-cloud"
          onClick={later(() => refresh({ pin: pinned ? null : b.id }))}
        >
          <Icon k="star" />
          {pinned ? "Відкріпити" : "Показувати першим"}
        </button>
      )}
    </div>
  );
}
function CloudShowcase({ p, own }) {
  const [revision, redraw] = useState(0);
  const list = profileTraining(p);
  if (p.id !== 0 || (!own && !list.length)) return null;
  function refresh(patch) {
    hub.badgePrefs = { ...hub.badgePrefs, ...patch };
    redraw((v) => v + 1);
    toast(save() ? "Бейджі оновлено" : "Зміни діють до перезавантаження");
  }
  return (
    <section className="panel badge-showcase">
      <div className="bar wrapline">
        <div className="badge-head">
          <h2>Цифрові бейджі</h2>
          <small>
            <b>Credly</b> · Демоімпорт · {list.length}
          </small>
        </div>
        {own && (
          <button
            className="link manage-cloud"
            onClick={() =>
              box("Бейджі Credly", <BadgeManager refresh={refresh} />)
            }
          >
            <Icon k="sliders" size={16} />
            Керувати
          </button>
        )}
      </div>
      {list.length ? (
        <div className="cloud-badges" key={revision}>
          {list.map((b, i) => (
            <button
              type="button"
              key={b.id}
              data-training={b.id}
              style={{ "--gem": b.color, "--delay": i * 85 + "ms" }}
              onClick={() =>
                box(
                  "Бейдж за навчання",
                  <BadgeDetails badge={b} own={own} refresh={refresh} />,
                )
              }
            >
              <CloudEmblem badge={b} />
              <span>
                <small>AWS Trained</small>
                <strong>{b.name}</strong>
                <small>{b.role}</small>
              </span>
              {hub.badgePrefs?.pin === b.id && (
                <span className="badge-pin" aria-label="Закріплено">
                  <Icon k="star" size={16} fill />
                </span>
              )}
            </button>
          ))}
        </div>
      ) : (
        <small>
          Усі бейджі приховано. Відкрийте «Керувати», щоб повернути їх у
          профіль.
        </small>
      )}
    </section>
  );
}

function HPerson({ p, preview = false }) {
  const own = p.id === hub.actor && !preview,
    terms = hubTerms(p.id);
  const rec = hRecommendations(p);
  return (
    <>
      <div
        className={
          "panel h-identity person-talent" +
          (data.personCovers?.[p.id] ? " dressed" : "")
        }
      >
        {data.personCovers?.[p.id] && (
          <PersonBackdrop cover={data.personCovers[p.id]} />
        )}
        <HFace p={p} />
        <div className="grow">
          <small>
            {p.scientist ? "Науковець · " : ""}
            {hubStatuses[p.status]} · {p.format}
          </small>
          <h2>{p.name}</h2>
          {p.id === 0 && <p>{studyInfo}</p>}
          <b>{p.title}</b>
          <p>
            {p.email}
            {p.git ? " · Git · " + p.git : ""}
          </p>
        </div>
        {own && (
          <div className="h-actions">
            <button
              className="pad talent-cover"
              onClick={() => changePersonCover(p.id)}
            >
              Змінити банер
            </button>
            <HLink cls="pad" to="edit">
              Редагувати
            </HLink>
            <HLink cls="primary" to="cv">
              Резюме ↗
            </HLink>
          </div>
        )}
      </div>
      <CloudShowcase p={p} own={own} />
      {own && hub.pending[p.id] && (
        <HLink to="moderation">
          Зміни на перевірці · Переглянути як модератор →
        </HLink>
      )}
      {own && hub.feedback[p.id] && <p>{hub.feedback[p.id]}</p>}
      <div className="h-pair">
        <div className="panel h-col">
          <h3>Про мене</h3>
          <p>{p.bio}</p>
          <HChips items={hubTags(p.interests)} />
          {p.scientist && <HScience p={p} />}
          <h3>Досвід</h3>
          <HExperience p={p} />
        </div>
        <div className="panel h-col">
          <h3>Навички</h3>
          <HChips items={hubTags(p.skills)} />
          {!!p.passed.length && (
            <>
              <small>✓ Підтверджено дисциплінами</small>
              <HChips items={p.passed.map((i) => courses[i])} />
            </>
          )}
          {!!terms.length && (
            <>
              <small>З проєктів</small>
              <HChips
                items={[...new Set(terms.flatMap((t) => hubTags(t.skills)))]}
              />
            </>
          )}
          <h3>Досягнення</h3>
          {hBadges(p).map(([name, why, ok]) => (
            <div key={name} className={"row h-badge " + (ok ? "earned" : "")}>
              <Icon k={ok ? "star" : "clock"} />
              <div>
                {name}
                <small>
                  {why} · {ok ? "Отримано" : "Ще не отримано"}
                </small>
              </div>
            </div>
          ))}
        </div>
      </div>
      {own && (
        <>
          <h2>Посади для вас</h2>
          {rec.length ? (
            <div className="h-grid">
              {rec.map((c) => (
                <HProjectCard key={c.r.id} {...c} />
              ))}
            </div>
          ) : (
            <HEmpty>Поки немає відповідних посад</HEmpty>
          )}
        </>
      )}
    </>
  );
}
function HCV() {
  const p = hubMe(),
    [v, set] = useState(
      hub.cv[p.id] || {
        headline: p.title,
        style: "Індиго",
        hide: [],
        omit: [],
      },
    );
  function patch(obj) {
    const next = { ...v, ...obj };
    hub.cv[p.id] = next;
    set(next);
    save();
  }
  const toggle = (key, s) => (
    <label className="h-tick" key={s}>
      <input
        type="checkbox"
        checked={!v[key].includes(s)}
        onChange={(e) =>
          patch({
            [key]: e.target.checked
              ? v[key].filter((t) => t !== s)
              : [...v[key], s],
          })
        }
      />
      {s}
    </label>
  );
  const sections = {
    "Про мене": p.bio,
    Навички: hubSkills(p)
      .filter((s) => !v.omit.includes(s))
      .join("  ·  "),
    Досвід: <HExperience p={p} cv />,
    Досягнення: hBadges(p)
      .filter((b) => b[2])
      .map((b) => b[0])
      .join(" · "),
    "Навчання AWS · Trained": profileTraining(p)
      .map((b) => b.name)
      .join(" · "),
    Git: p.git,
  };
  return (
    <div className="h-cv">
      <div className="panel h-form">
        <h2>Конструктор резюме</h2>
        <HField obj={v} set={patch} k="headline" label="Бажана посада" />
        <HField
          obj={v}
          set={patch}
          k="style"
          label="Оформлення"
          options={["Індиго", "Графіт", "Смарагд"]}
        />
        {Object.keys(sections)
          .filter((k) => sections[k])
          .map((k) => toggle("hide", k))}
        {p.scientist && toggle("hide", "Наука")}
        <details>
          <summary>Вибрати навички</summary>
          {hubSkills(p).map((s) => toggle("omit", s))}
        </details>
        <button className="primary" onClick={() => window.print()}>
          Друк / Зберегти PDF
        </button>
        <small>
          У вікні друку виберіть «Зберегти як PDF». Документ залишається у вас.
        </small>
      </div>
      <div
        id="hub-paper"
        style={{
          "--cv": { Індиго: "#5342bb", Графіт: "#252732", Смарагд: "#096856" }[
            v.style
          ],
        }}
      >
        <h1>{p.name}</h1>
        <h2>{v.headline}</h2>
        {p.id === 0 && <p>{studyInfo}</p>}
        <p>
          {p.email} · {p.format}
        </p>
        {Object.entries(sections).map(
          ([name, content]) =>
            content &&
            !v.hide.includes(name) && (
              <section key={name}>
                <h3>{name}</h3>
                {content}
              </section>
            ),
        )}
        {p.scientist && !v.hide.includes("Наука") && <HScience p={p} />}
      </div>
    </div>
  );
}

function HProjectForm({ project }) {
  const [v, set] = useState(
    () =>
      project || {
        name: "",
        about: "",
        format: "Онлайн",
        tags: "",
        artSeed: Math.floor(Math.random() * 4294967296),
        coverColor: hubColors[0],
      },
  );
  return (
    <form
      className="h-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!v.name.trim() || !v.about.trim()) return;
        const id = project?.id || nextUID();
        if (project) Object.assign(project, v);
        else
          hub.projects.unshift({
            ...v,
            id,
            owner: hub.actor,
            reviews: [],
            roles: [
              {
                id: nextUID(),
                title: "Керівник проєкту",
                start: hubDate(),
                member: hub.actor,
                skills: v.tags,
              },
            ],
          });
        hubCommit("project/" + id);
      }}
    >
      <HField obj={v} set={set} k="name" label="Назва" required />
      <ProjectDesign v={v} set={set} />
      {[
        ["about", "Мета та опис"],
        ["tags", "Напрями через кому"],
        ["format", "Формат"],
      ].map(([k, label]) => (
        <HField
          key={k}
          {...{ k, label, obj: v, set }}
          required={k !== "tags"}
          area={k === "about"}
          options={
            k === "format" ? ["Онлайн", "Гібридно", "Офлайн"] : undefined
          }
        />
      ))}
      <button className="primary">
        {project ? "Зберегти" : "Створити проєкт"}
      </button>
    </form>
  );
}
function HRoleForm({ p }) {
  const [v, set] = useState({
    title: "",
    description: "",
    skills: "",
    open: false,
  });
  return (
    <form
      className="h-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!v.title.trim()) return;
        p.roles.push({ ...v, id: nextUID(), requests: [] });
        hubCommit("project/" + p.id + "/team");
      }}
    >
      <HField
        obj={v}
        set={set}
        k="title"
        label="Посада"
        list="h-roles"
        required
      />
      <datalist id="h-roles">
        {[
          "Координатор",
          "Frontend developer",
          "UX дизайнер",
          "Дослідник",
          "Аналітик даних",
          "Ментор",
        ].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </datalist>
      <HField
        obj={v}
        set={set}
        k="description"
        label="Обов’язки та умови"
        required
        area
      />
      <HField
        obj={v}
        set={set}
        k="skills"
        label="Навички через кому"
        required
      />
      <label className="h-tick">
        <input
          type="checkbox"
          checked={v.open}
          onChange={() => set({ ...v, open: !v.open })}
        />
        Одразу опублікувати можливість
      </label>
      <button className="primary">Додати посаду</button>
    </form>
  );
}
const hWaiting = (a) => ["Запрошення", "Заявка"].includes(a.state);
function hResolve(r, a, ok) {
  if (r.member != null || !hWaiting(a)) return;
  if (ok) {
    r.member = a.who;
    r.start = hubDate();
    r.open = false;
    r.requests
      .filter(hWaiting)
      .forEach((b) => (b.state = b === a ? "Прийнято" : "Посаду закрито"));
  } else a.state = "Відхилено";
  hubCommit(null, ok ? "Участь підтверджено · Досвід оновлено" : "Відхилено");
}
function HRequest({ p, r, a }) {
  const u = hub.people[a.who],
    can =
      hWaiting(a) &&
      (a.state === "Запрошення" ? a.who === hub.actor : p.owner === hub.actor);
  return (
    <div className="h-sub h-col">
      <HLink to={"project/" + p.id + "/" + r.id}>
        {p.name} · {r.title} ↗
      </HLink>
      <div className="h-actions">
        <HFace p={u} />
        <HLink to={"person/" + u.id}>{u.name} · Talent Profile</HLink>
        <small>{a.state}</small>
      </div>
      {a.message && <p>{a.message}</p>}
      {can && (
        <div className="h-actions">
          <button className="primary" onClick={() => hResolve(r, a, true)}>
            Прийняти
          </button>
          <button className="pad" onClick={() => hResolve(r, a, false)}>
            Відхилити
          </button>
        </div>
      )}
    </div>
  );
}
function HApply({ p, r, invite }) {
  const [message, edit] = useState(""),
    [q, search] = useState("");
  const choices = hub.people
    .filter(
      (u) =>
        u.id !== hub.actor &&
        !r.requests.some((a) => a.who === u.id && hWaiting(a)) &&
        portalLanguage.search([u.name, u.email, u.title, ...hubSkills(u)].join(" "))
          .includes(q.toLowerCase()),
    )
    .sort((a, b) => hubMatch(b, p, r).length - hubMatch(a, p, r).length);
  function send(who) {
    r.requests.push({ who, message, state: invite ? "Запрошення" : "Заявка" });
    hubCommit(
      null,
      invite ? "Запрошення очікує згоди" : "Заявку передано керівнику",
    );
  }
  return (
    <div className="h-form">
      <b>
        {p.name} · {r.title}
      </b>
      <textarea
        aria-label="Повідомлення"
        placeholder="Коротке повідомлення"
        value={message}
        onChange={(e) => edit(e.target.value)}
      />
      {invite ? (
        <>
          <input
            placeholder="Пошук за ім’ям, поштою чи навичкою"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          {choices.map((u) => (
            <button key={u.id} className="line" onClick={() => send(u.id)}>
              <HFace p={u} />
              <span className="grow">
                {u.name}
                <small>
                  {u.title} · {hubStatuses[u.status]}
                </small>
              </span>
              Запросити
            </button>
          ))}
          {!choices.length && <HEmpty />}
        </>
      ) : (
        <>
          <small>
            Керівник побачить ваш Talent Profile. Після схвалення ви
            приєднаєтесь до команди.
          </small>
          <button className="primary" onClick={() => send(hub.actor)}>
            Подати заявку
          </button>
        </>
      )}
    </div>
  );
}
function HRole({ p, r, owner }) {
  const requests = (r.requests || []).filter(
    (a) => owner || a.who === hub.actor,
  );
  return (
    <div className="panel h-col">
      <div className="bar wrapline">
        <h3>{r.title}</h3>
        <small>
          {r.end
            ? "Завершено"
            : r.member != null
              ? "У команді"
              : r.open
                ? "Набір відкрито"
                : "Без публікації"}
        </small>
      </div>
      <p>{r.description}</p>
      <HChips items={hubTags(r.skills)} matches={hubMatch(hubMe(),p,r)} />
      {r.member != null ? (
        <>
          <HLink to={"person/" + r.member}>{hub.people[r.member].name} ↗</HLink>
          <small>
            {r.start} — {r.end || "дотепер"}
          </small>
          {!r.end &&
            p.owner !== r.member &&
            (owner || r.member === hub.actor) && (
              <button
                className="link"
                onClick={() =>
                  box(
                    "Завершити участь?",
                    <button
                      className="primary"
                      onClick={() => {
                        r.end = hubDate();
                        hubCommit(null, "Участь збережено в історії");
                      }}
                    >
                      Завершити та зберегти досвід
                    </button>,
                  )
                }
              >
                Завершити участь
              </button>
            )}
        </>
      ) : owner ? (
        <div className="h-actions">
          <button
            className="pad"
            onClick={() =>
              box("Запросити на посаду", <HApply p={p} r={r} invite />)
            }
          >
            Запросити
          </button>
          <button
            className="primary"
            onClick={() => {
              r.open = !r.open;
              hubCommit(null);
            }}
          >
            {r.open ? "Закрити набір" : "Опублікувати можливість"}
          </button>
        </div>
      ) : (
        r.open &&
        !requests.some(hWaiting) && (
          <button
            className="primary"
            onClick={() => box("Заявка на посаду", <HApply p={p} r={r} />)}
          >
            Відгукнутися
          </button>
        )
      )}
      {requests.map((a, i) => (
        <HRequest key={i} {...{ p, r, a }} />
      ))}
    </div>
  );
}
function HProject({ p, view }) {
  const owner = p.owner === hub.actor,
    [review, set] = useState({ rating: 5, text: "" });
  const role = p.roles.find((r) => r.id === view),
    base = "project/" + p.id;
  const visible = p.roles.filter(
    (r) =>
      owner ||
      r.member != null ||
      r.open ||
      r.requests?.some((a) => a.who === hub.actor),
  );
  const roles = role
    ? visible.filter((r) => r === role)
    : view === "jobs"
      ? visible.filter(hubOpen)
      : visible;
  const rating = p.reviews.length
    ? (
        p.reviews.reduce((n, r) => n + Number(r.rating), 0) / p.reviews.length
      ).toFixed(1)
    : "—";
  return (
    <>
      <div className="project-hero">
        <ProjectCover p={p} />
      </div>
      <div className="h-identity panel project-meta">
        <div className="grow">
          <small>
            {p.format} · ★ {rating} · У команді{" "}
            {
              new Set(
                p.roles
                  .filter((r) => !r.end && r.member != null)
                  .map((r) => r.member),
              ).size
            }
          </small>
          <HChips items={hubTags(p.tags)} matches={hubMatch(hubMe(),p)} />
        </div>
        {owner && (
          <div className="h-actions">
            <button
              className="pad"
              onClick={() =>
                box("Редагувати проєкт", <HProjectForm project={p} />)
              }
            >
              Редагувати
            </button>
            <button
              className="primary"
              onClick={() => box("Нова посада", <HRoleForm p={p} />)}
            >
              ＋ Посада
            </button>
          </div>
        )}
      </div>
      <div className="h-actions">
        {[
          ["", "Огляд"],
          ["team", "Команда й посади"],
          ["jobs", "Можливості"],
        ].map(([id, t]) => (
          <HLink
            key={id}
            cls={(view || "") === id ? "primary" : "pad"}
            to={base + (id ? "/" + id : "")}
          >
            {t}
          </HLink>
        ))}
      </div>
      {!view ? (
        <div className="h-pair">
          <div className="panel h-col">
            <h3>Про проєкт</h3>
            <p>{p.about}</p>
            <h3>Команда</h3>
            {visible
              .filter((r) => !r.end && r.member != null)
              .map((r) => (
                <HLink key={r.id} to={"person/" + r.member}>
                  {hub.people[r.member].name} · {r.title} ↗
                </HLink>
              ))}
            <HLink to={base + "/jobs"}>
              Відкриті посади · {p.roles.filter(hubOpen).length} →
            </HLink>
          </div>
          <div className="panel h-col">
            <h3>Відгуки · {p.reviews.length}</h3>
            {p.reviews.map((a) => (
              <div key={a.by}>
                <b>
                  {hub.people[a.by].name} · ★ {a.rating}
                </b>
                <p>{a.text}</p>
              </div>
            ))}
            {!owner &&
            visible.some((r) => r.member === hub.actor) &&
            !p.reviews.some((a) => a.by === hub.actor) ? (
              <form
                className="h-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (review.text.trim()) {
                    p.reviews.push({ ...review, by: hub.actor });
                    hubCommit(null);
                  }
                }}
              >
                <HField
                  obj={review}
                  set={set}
                  k="rating"
                  label="Оцінка"
                  options={[5, 4, 3, 2, 1]}
                />
                <HField
                  obj={review}
                  set={set}
                  k="text"
                  label="Ваш відгук"
                  area
                  required
                />
                <button className="pad">Опублікувати</button>
              </form>
            ) : (
              <small>Відгук можуть залишити учасники проєкту.</small>
            )}
          </div>
        </div>
      ) : (
        <div className="h-pair">
          {roles.map((r) => (
            <HRole key={r.id} {...{ p, r, owner }} />
          ))}
          {!roles.length && <HEmpty>Немає відкритих посад</HEmpty>}
        </div>
      )}
    </>
  );
}

function ProjectSpaces() {
  const [, tab = "projects", id, view] = location.hash.split("/");
  const me = hubMe(),
    person = hub.people[id],
    project = hub.projects.find((p) => p.id === id);
  const requests = hub.projects.flatMap((p) =>
    p.roles.flatMap((r) =>
      (r.requests || [])
        .filter((a) => p.owner === hub.actor || a.who === hub.actor)
        .map((a) => ({ p, r, a })),
    ),
  );
  const pending = Object.values(hub.pending);
  const links = [
    ["projects", "Проєкти"],
    ["people", "Таланти"],
    ["jobs", "Посади"],
    ["person/" + me.id, "Мій профіль"],
    ["inbox", "Заявки · " + requests.filter((x) => hWaiting(x.a)).length],
    ["moderation", "Модерація · " + pending.length],
  ];
  const active =
    tab === "project"
      ? "projects"
      : tab === "person" && person !== me
        ? "people"
        : ["person", "edit", "cv"].includes(tab)
          ? "person/" + me.id
          : tab;
  return (
    <div className={"hub h-col " + (tab === "cv" ? "printing" : "")}>
      <div className="h-top">
        <div className="space-brand">
          <span className="space-logo"><Icon k="spaces" size={29}/></span>
          <div><h1>Project Spaces</h1>
          <small>Проєкти · {hub.projects.length}　Таланти · {hub.people.length}　Посади · {hub.projects.reduce((n,p)=>n+p.roles.filter(hubOpen).length,0)}</small></div>
        </div>
        <div className="h-actions">
          <label>
            Демо-учасник
            <select
              aria-label="Демо-учасник"
              value={hub.actor}
              onChange={(e) => {
                hub.actor = +e.target.value;
                hubCommit(
                  tab === "project" || tab === "inbox" || tab === "jobs"
                    ? null
                    : "person/" + hub.actor,
                );
              }}
            >
              {hub.people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <button
            className="primary h-create"
            onClick={() => box("Новий проєкт", <HProjectForm />)}
          >
            ＋ Проєкт
          </button>
        </div>
      </div>
      <div className="h-nav" role="navigation" aria-label="Project Spaces">
        {links.map(([to, t],index) => (
          <HLink key={to} to={to} cls={active === to ? "on" : ""} aria-current={active===to?"page":undefined}>
            <Icon k={["spaces","talentGroup","spaceRole","spaceUser","spaceInbox","spaceShield"][index]} size={16}/>
            {t}
          </HLink>
        ))}
      </div>
      {["projects", "people", "jobs"].includes(tab) ? (
        <HDirectory key={tab} tab={tab} />
      ) : tab === "person" && person ? (
        <HPerson p={person} />
      ) : tab === "project" && project ? (
        <HProject p={project} view={view} />
      ) : tab === "edit" ? (
        <HEdit />
      ) : tab === "cv" ? (
        <HCV />
      ) : tab === "inbox" ? (
        <>
          <h2>Заявки та запрошення</h2>
          <div className="h-pair">
            {requests.map((item, i) => (
              <HRequest key={i} {...item} />
            ))}
          </div>
          {!requests.length && <HEmpty>Заявок ще немає</HEmpty>}
        </>
      ) : tab === "moderation" ? (
        <>
          <h2>Перевірка профілів · демо модератора</h2>
          <small>
            Цей режим імітує перевірку в університеті. До схвалення в каталозі
            доступна попередня версія.
          </small>
          {!pending.length && <HEmpty>Немає змін на перевірці</HEmpty>}
          {pending.map((p) => (
            <div className="h-col" key={p.id}>
              <HPerson p={p} preview />
              <div className="h-actions">
                <button
                  className="primary"
                  onClick={() => {
                    hub.people[p.id] = p;
                    delete hub.pending[p.id];
                    hubCommit("person/" + p.id, "Профіль оновлено");
                  }}
                >
                  Схвалити
                </button>
                <button
                  className="pad"
                  onClick={() => {
                    delete hub.pending[p.id];
                    hub.feedback[p.id] =
                      "Зміни відхилено. Перевірте дані та надішліть їх повторно.";
                    hubCommit(null);
                  }}
                >
                  Відхилити
                </button>
              </div>
            </div>
          ))}
        </>
      ) : (
        <HEmpty>Сторінку не знайдено</HEmpty>
      )}
    </div>
  );
}
