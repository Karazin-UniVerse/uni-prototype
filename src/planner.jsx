// Shared planning state for the three assignment layouts. Course due dates are immutable.
Object.assign(icons, {
  list: "M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1",
  split: "M3 4h18v16H3zM12 4v16",
  kanban: "M3 4h4v16H3zM10 4h4v10h-4zM17 4h4v13h-4z",
  check: "M4 12l5 5L20 6",
  more: "M5 12h.4m6.4 0h.4m6.4 0h.4",
  undo: "M3 10h12a6 6 0 0 1 0 12h-3M9 4l-6 6 6 6",
  grip: "M9 5h.3M15 5h.3M9 12h.3M15 12h.3M9 19h.3M15 19h.3",
  down: "M6 9l6 6 6-6",
});
const lanes = ["Заплановано", "У роботі", "Готово"],
  layouts = [
    ["list", "Список", "list"],
    ["board", "Канбан", "kanban"],
    ["month", "Календар", "cal"],
  ];
const planUI = {
  q: "",
  subject: -1,
  state: -1,
  order: "manual",
  hidden: false,
  from: "",
  to: "",
  day: 0,
  showFilters: false,
};
const planStatus = (i) => (done(i) ? 2 : data.planning.status[i]);
const shortDay = (d) =>
  fmt(d, { day: "numeric", month: "short" }).replace(/\.$/, "");
function offsetISO(v) {
  return Math.round(
    (Date.parse(v + "T12:00:00Z") - Date.UTC(2026, 11, 14, 12)) / 86400000,
  );
}
function StateMark({ index }) {
  return (
    <span className={"state-mark s" + index}>
      {index === 2 && <Icon k="check" size={12} />}
    </span>
  );
}
function PlanEditor({ i, commit }) {
  const [state, change] = useState(planStatus(i)),
    [dayValue, setDay] = useState(iso(data.planning.days[i]));
  const d = offsetISO(dayValue);
  return (
    <form
      className="stack plan-editor"
      onSubmit={(e) => {
        e.preventDefault();
        if (!Number.isFinite(d)) return;
        commit(i, { status: state, day: d });
        closeBox();
      }}
    >
      <h3>{tasks[i]}</h3>
      <label>
        Статус
        <select
          value={state}
          disabled={done(i)}
          onChange={(e) => change(+e.target.value)}
        >
          {lanes.map((l, j) => (
            <option key={l} value={j}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <label>
        Дата роботи
        <input
          type="date"
          required
          value={dayValue}
          min="2025-01-01"
          max="2030-12-31"
          onChange={(e) => setDay(e.target.value)}
        />
      </label>
      <small className={d > due[i] ? "late" : ""}>
        {d > due[i] ? "План пізніше за дедлайн. " : ""}Здати до {fmt(due[i])},
        23:59.
      </small>
      <small>
        {done(i)
          ? "Роботу вже здано."
          : "Статус «Готово» не надсилає роботу. Щоб здати її, відкрийте завдання."}
      </small>
      <button className="primary" type="submit">
        Зберегти план
      </button>
      <button
        type="button"
        className="link"
        onClick={later(() => assignment(i))}
      >
        Відкрити завдання <Icon k="arrow" />
      </button>
    </form>
  );
}
function PlanStamp({ i }) {
  const late = data.planning.days[i] > due[i] && !done(i);
  return (
    <span
      className={
        "plan-stamp " +
        (done(i) ? "good" : late || due[i] === 0 ? "urgent" : "")
      }
      title={"Здати до " + fmt(due[i]) + ", 23:59"}
    >
      <Icon k={done(i) ? "check" : "clock"} size={14} />
      {done(i) ? "Здано" : deadline(i)}
    </span>
  );
}
function WorkItem({ i, ctx }) {
  const {
    layout,
    edit,
    dragProps,
    handleProps,
    expanded,
    setExpanded,
    toggleCheck,
    shift,
    changeStatus,
  } = ctx;
  const state = planStatus(i),
    checks = data.checks[i] || [],
    isOpen = expanded === i;
  return (
    <article
      className={"work-item s" + state + (isOpen ? " unfolded" : "")}
      {...dragProps(i)}
      data-index={i}
      aria-label={tasks[i]}
    >
      <div className="work-course">
        <span className="subject-badge" style={avatarCSS(subjectOf(i))}>
          <Icon k={symbols[subjectOf(i)]} size={17} />
        </span>
        <span>{courses[subjectOf(i)]}</span>
      </div>
      <div className="item-tools">
        <button {...handleProps(i)}>
          <Icon k="grip" size={18} />
        </button>
        <button
          title="Змінити план"
          aria-label={"Змінити план · " + tasks[i]}
          onClick={() => edit(i)}
          className="plan-more"
        >
          <Icon k="more" size={21} />
        </button>
      </div>
      <button className="work-title" onClick={later(() => assignment(i))}>
        {tasks[i]}
      </button>
      {layout === "list" && (
        <button className="listing-state" onClick={() => edit(i)}>
          <StateMark index={state} />
          {lanes[state]}
        </button>
      )}
      <button
        className="plan-progress"
        onClick={() => setExpanded(isOpen ? null : i)}
        aria-expanded={isOpen}
        aria-label={"План роботи · " + tasks[i]}
      >
        <span className="mini-track">
          {[0, 1, 2].map((j) => (
            <i key={j} className={checks.includes(j) ? "filled" : ""} />
          ))}
        </span>
        <span>{checks.length}/3</span>
        <Icon k="down" size={15} />
      </button>
      <div className="work-foot">
        <button onClick={() => edit(i)} className="planned" title="Дата роботи">
          <Icon k="cal" size={14} />
          {shortDay(data.planning.days[i])}
        </button>
        <PlanStamp i={i} />
      </div>
      {isOpen && (
        <div className="work-details checklist">
          {prompts[i].map((p, j) => (
            <label key={j}>
              <input
                type="checkbox"
                className="check"
                checked={checks.includes(j)}
                onChange={() => toggleCheck(i, j)}
              />
              <span>{p}</span>
            </label>
          ))}
          <div className="bar">
            <button className="link" onClick={() => startFocus(i)}>
              <Icon k="focus" size={16} />
              Фокус
            </button>
            {!done(i) && (
              <button
                className="link"
                onClick={() => changeStatus(i, state === 2 ? 1 : state + 1)}
              >
                {state === 2
                  ? "Повернути в роботу"
                  : state === 1
                    ? "Готово"
                    : "Почати"}
                <Icon k="arrow" size={15} />
              </button>
            )}
          </div>
          {layout === "list" && (
            <div className="flex">
              <button className="pad" onClick={() => shift(i, -1)}>
                ↑ Вище
              </button>
              <button className="pad" onClick={() => shift(i, 1)}>
                ↓ Нижче
              </button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
function Monthly({ ctx }) {
  const { items, ui, patch, edit, dragProps, handleProps } = ctx,
    d = ui.day,
    t = date(d),
    first = d - t.getDate() + 1,
    baseDay = first - (((first % 7) + 7) % 7),
    total = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  const length = Math.ceil((first - baseDay + total) / 7) * 7;
  function pageBy(n) {
    patch({ day: n < 0 ? first - 1 : first + total });
  }
  const onDay = items.filter(
    (i) => data.planning.days[i] === d || due[i] === d,
  );
  return (
    <section className="planner-calendar panel">
      <div className="bar wrapline">
        <div className="row">
          <button
            className="round"
            aria-label="Попередній місяць"
            onClick={() => pageBy(-1)}
          >
            <Icon k="left" />
          </button>
          <h2>{cap(fmt(d, { month: "long", year: "numeric" }))}</h2>
          <button
            className="round"
            aria-label="Наступний місяць"
            onClick={() => pageBy(1)}
          >
            <Icon k="right" />
          </button>
        </div>
        <div className="row">
          <span className="muted">
            <i className="due-pip" /> Дедлайн
          </span>
          <button className="pad" onClick={() => patch({ day: 0 })}>
            Сьогодні
          </button>
        </div>
      </div>
      <div className="plan-month" key={first}>
        {week.map((w) => (
          <strong key={w}>{w}</strong>
        ))}
        {Array.from({ length }, (_, n) => {
          const x = baseDay + n,
            planned = items.filter((i) => data.planning.days[i] === x),
            deadlines = items.filter((i) => due[i] === x && !done(i));
          return (
            <div
              data-day={x}
              key={x}
              className={
                "plan-cell " +
                (x === d ? "picked " : "") +
                (x === 0 ? "today " : "") +
                (x < first || x >= first + total ? "outside" : "")
              }
            >
              <button
                className="day-pick"
                aria-label={
                  fmt(x) +
                  ", заплановано " +
                  planned.length +
                  ", дедлайнів " +
                  deadlines.length
                }
                aria-pressed={d === x}
                onClick={() => patch({ day: x })}
              >
                <span>{date(x).getDate()}</span>
                {deadlines.length > 0 && (
                  <i
                    className="due-pip"
                    title={deadlines.map((i) => tasks[i]).join(", ")}
                  />
                )}
              </button>
              {planned.map((i) => (
                <div
                  className={"date-card s" + planStatus(i)}
                  key={i}
                  data-index={i}
                  {...dragProps(i)}
                >
                  <button {...handleProps(i)}>
                    <Icon k="grip" size={14} />
                    <span className="compact-code">
                      {["АСД", "БД", "ІМ", "АК", "ПО", "ФВ"][subjectOf(i)]}
                    </span>
                  </button>
                  <button
                    className="date-title"
                    title={tasks[i]}
                    aria-label={tasks[i]}
                    onClick={later(() => assignment(i))}
                  >
                    {tasks[i]}
                  </button>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <div className="day-detail" key={d}>
        <h3>
          {cap(fmt(d, { weekday: "long", day: "numeric", month: "long" }))}
        </h3>
        {!onDay.length && (
          <small>Немає запланованих робіт або дедлайнів.</small>
        )}
        {onDay.map((i) => (
          <div className="row day-summary" key={i}>
            <StateMark index={planStatus(i)} />
            <button className="grow" onClick={later(() => assignment(i))}>
              {tasks[i]}
              <small>
                План · {shortDay(data.planning.days[i])} · Дедлайн ·{" "}
                {shortDay(due[i])}
              </small>
            </button>
            <button className="link" onClick={() => edit(i)}>
              Змінити
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
function Planner() {
  const [layout, view] = useState(data.layout),
    [ui, updateUI] = useState({ ...planUI }),
    [expanded, setExpanded] = useState(null),
    [undo, saveUndo] = useState(null),
    [notice, announce] = useState(""),
    [, refresh] = useState(0);
  const container = useRef(null),
    active = useRef(null),
    positions = useRef(null),
    blockUntil = useRef(0);
  function patch(diff) {
    Object.assign(planUI, diff);
    updateUI({ ...planUI });
  }
  const filtered = data.planning.order.filter(
    (i) =>
      (ui.subject < 0 || ui.subject === subjectOf(i)) &&
      (ui.state < 0 || ui.state === planStatus(i)) &&
      (!ui.hidden || !done(i)) &&
      (!ui.from || iso(due[i]) >= ui.from) &&
      (!ui.to || iso(due[i]) <= ui.to) &&
      portalLanguage.search(tasks[i] + " " + courses[subjectOf(i)])
        .includes(ui.q.trim().toLowerCase()),
  );
  const items = [...filtered];
  if (layout === "list" && ui.order !== "manual")
    items.sort((a, b) =>
      ui.order === "plan"
        ? data.planning.days[a] - data.planning.days[b]
        : ui.order === "latest"
          ? due[b] - due[a]
          : due[a] - due[b],
    );
  const countFilters =
    Number(ui.subject >= 0) +
    Number(ui.state >= 0) +
    Number(ui.hidden) +
    Number(!!ui.from || !!ui.to);
  function clearFilters() {
    patch({ subject: -1, state: -1, hidden: false, from: "", to: "", q: "" });
  }
  function rememberRects() {
    positions.current = new Map(
      [...container.current.querySelectorAll("[data-index]")].map((el) => [
        el.dataset.index,
        el.getBoundingClientRect(),
      ]),
    );
  }
  useLayoutEffect(() => {
    if (!positions.current) return;
    if (
      data.motion &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    )
      container.current.querySelectorAll("[data-index]").forEach((el) => {
        let old = positions.current.get(el.dataset.index),
          r = el.getBoundingClientRect();
        if (old && (old.left !== r.left || old.top !== r.top))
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
            { duration: 340, easing: "cubic-bezier(.2,.75,.2,1)" },
          );
      });
    positions.current = null;
  });
  function beforeChange() {
    rememberRects();
    saveUndo({
      planning: JSON.stringify(data.planning),
      checks: JSON.stringify(data.checks),
      order: ui.order,
      day: ui.day,
    });
  }
  function finish(msg) {
    save();
    refresh((n) => n + 1);
    announce(msg);
  }
  function revert() {
    if (!undo) return;
    rememberRects();
    data.planning = JSON.parse(undo.planning);
    data.checks = JSON.parse(undo.checks);
    patch({ order: undo.order, day: undo.day });
    saveUndo(null);
    finish("Зміну скасовано");
  }
  function commit(i, { status, day: targetDay, before, after, order }) {
    if (done(i) && status !== undefined && status !== 2) {
      announce("Роботу вже здано. Статус збережено.");
      return;
    }
    const p = data.planning;
    if (
      status !== undefined &&
      status !== planStatus(i) &&
      !order &&
      before === undefined &&
      after === undefined
    ) {
      const other = p.order.filter((j) => j !== i && planStatus(j) === status);
      after = other.at(-1);
    }
    const next = order || p.order.slice();
    if (before !== undefined || after !== undefined) {
      const sibling = before ?? after;
      if (sibling === i) return;
      next.splice(next.indexOf(i), 1);
      next.splice(next.indexOf(sibling) + (after !== undefined ? 1 : 0), 0, i);
    }
    if (
      order === undefined &&
      next.join() === p.order.join() &&
      (targetDay === undefined || targetDay === p.days[i]) &&
      (status === undefined || status === planStatus(i))
    )
      return;
    beforeChange();
    p.order = next;
    if (status !== undefined) p.status[i] = status;
    if (targetDay !== undefined) {
      p.days[i] = targetDay;
      if (layout === "month") patch({ day: targetDay });
    }
    if (layout === "list" && order) patch({ order: "manual" });
    let msg = order
      ? "Порядок змінено"
      : targetDay !== undefined
        ? "План · " +
          shortDay(targetDay) +
          (targetDay > due[i] ? " · Після дедлайну!" : "")
        : lanes[planStatus(i)];
    finish(msg);
  }
  function toggleCheck(i, j) {
    beforeChange();
    let a = data.checks[i] || [];
    data.checks[i] = a.includes(j) ? a.filter((x) => x !== j) : [...a, j];
    finish("План роботи оновлено");
  }
  function edit(i) {
    box("Запланувати роботу", <PlanEditor i={i} commit={commit} />);
  }
  function reorder(i, j, after) {
    if (i === j) return;
    const a = items.filter((v) => v !== i);
    a.splice(a.indexOf(j) + (after ? 1 : 0), 0, i);
    let k = 0;
    commit(i, {
      order: data.planning.order.map((v) => (items.includes(v) ? a[k++] : v)),
    });
  }
  function shift(i, n) {
    const group = items.filter(
        (j) => layout === "list" || planStatus(j) === planStatus(i),
      ),
      j = group[group.indexOf(i) + n];
    if (j === undefined) return;
    if (layout === "list") reorder(i, j, n > 0);
    else commit(i, n > 0 ? { after: j } : { before: j });
  }
  function keyMove(i, e) {
    let n = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
    if (!["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"].includes(e.key))
      return;
    e.preventDefault();
    if (layout === "month")
      commit(i, {
        day:
          data.planning.days[i] +
          n * (e.key === "ArrowDown" || e.key === "ArrowUp" ? 7 : 1),
      });
    else if (layout === "board" && ["ArrowLeft", "ArrowRight"].includes(e.key))
      commit(i, { status: Math.min(2, Math.max(0, planStatus(i) + n)) });
    else shift(i, n);
    requestAnimationFrame(() =>
      container.current
        ?.querySelector('[data-index="' + i + '"] .grab')
        ?.focus(),
    );
  }
  function cleanTargets() {
    container.current
      ?.querySelectorAll(".drop-on,.drop-top,.drop-bottom")
      .forEach((el) =>
        el.classList.remove("drop-on", "drop-top", "drop-bottom"),
      );
  }
  function cleanup() {
    let a = active.current;
    if (!a) return;
    if (a.moved) blockUntil.current = Date.now() + 250;
    a.source?.classList.remove("lifting");
    a.ghost?.remove();
    if (a.frame) cancelAnimationFrame(a.frame);
    document.body.classList.remove("moving-item");
    cleanTargets();
    active.current = null;
  }
  useEffect(() => {
    let cancel = (e) => {
      if (e.key === "Escape") cleanup();
    };
    document.addEventListener("keydown", cancel);
    window.addEventListener("blur", cleanup);
    return () => {
      document.removeEventListener("keydown", cancel);
      window.removeEventListener("blur", cleanup);
      cleanup();
    };
  }, []);
  function targetAt(el, y) {
    const a = active.current;
    if (!a || !el) return null;
    cleanTargets();
    const item = el.closest("[data-index]"),
      lane = el.closest("[data-lane]"),
      cell = el.closest("[data-day]");
    if (!container.current?.contains(el)) return null;
    if (layout === "month") {
      if (!cell) return null;
      cell.classList.add("drop-on");
      return { day: +cell.dataset.day };
    }
    if (layout === "board" && !lane) return null;
    if (lane) lane.classList.add("drop-on");
    if (item) {
      let r = item.getBoundingClientRect(),
        after = y > r.top + r.height / 2;
      const j = +item.dataset.index;
      if (j === a.i) return null;
      item.classList.add(after ? "drop-bottom" : "drop-top");
      return layout === "list"
        ? { j, after }
        : {
            status: +lane.dataset.lane,
            ...(after ? { after: j } : { before: j }),
          };
    }
    if (lane) {
      let last = items
        .filter((i) => i !== a.i && planStatus(i) === +lane.dataset.lane)
        .at(-1);
      return { status: +lane.dataset.lane, after: last };
    }
    if (layout === "list" && el.closest(".work-list"))
      return { j: items.at(-1), after: true };
    return null;
  }
  function place(dest) {
    let a = active.current;
    if (!a) return;
    const i = a.i;
    cleanup();
    if (!dest) return;
    if (layout === "list") reorder(i, dest.j, dest.after);
    else commit(i, dest);
  }
  function touchStart(e, i) {
    if (e.pointerType === "mouse" || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    active.current = {
      touch: true,
      i,
      source: e.currentTarget.closest("[data-index]"),
      x: e.clientX,
      y: e.clientY,
    };
  }
  function touchMove(e) {
    let a = active.current;
    if (!a?.touch) return;
    if (!a.moved && Math.hypot(a.x - e.clientX, a.y - e.clientY) < 7) return;
    if (!a.moved) {
      a.moved = true;
      a.source.classList.add("lifting");
      document.body.classList.add("moving-item");
      a.ghost = document.createElement("div");
      a.ghost.className = "task-ghost";
      a.ghost.textContent = tasks[a.i];
      document.body.append(a.ghost);
      const scroll = () => {
        if (!active.current) return;
        let s = a.y < 78 ? -10 : a.y > innerHeight - 105 ? 10 : 0;
        if (s) {
          window.scrollBy(0, s);
          targetAt(document.elementFromPoint(a.x, a.y), a.y);
        }
        a.frame = requestAnimationFrame(scroll);
      };
      a.frame = requestAnimationFrame(scroll);
    }
    a.x = e.clientX;
    a.y = e.clientY;
    a.ghost.style.transform =
      "translate(" +
      Math.max(6, Math.min(innerWidth - 190, a.x - 90)) +
      "px," +
      (a.y - 64) +
      "px) rotate(-3deg)";
    targetAt(document.elementFromPoint(a.x, a.y), a.y);
  }
  function handleProps(i) {
    return {
      className: "grab",
      title: "Перетягніть або використайте стрілки",
      "aria-label": "Перемістити · " + tasks[i],
      onKeyDown: (e) => keyMove(i, e),
      onClick: () => edit(i),
      onPointerDown: (e) => touchStart(e, i),
      onPointerMove: touchMove,
      onPointerCancel: cleanup,
      onPointerUp: (e) => {
        if (active.current?.touch) {
          if (active.current.moved)
            place(
              targetAt(
                document.elementFromPoint(e.clientX, e.clientY),
                e.clientY,
              ),
            );
          else cleanup();
        }
      },
    };
  }
  function dragProps(i) {
    return {
      draggable: true,
      onDragStart: (e) => {
        if (active.current?.touch) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", tasks[i]);
        active.current = { i, source: e.currentTarget, moved: true };
        requestAnimationFrame(() => {
          if (active.current) {
            active.current.source.classList.add("lifting");
            document.body.classList.add("moving-item");
          }
        });
      },
      onDragEnd: cleanup,
    };
  }
  const ctx = {
    layout,
    ui,
    patch,
    items,
    edit,
    handleProps,
    dragProps,
    expanded,
    setExpanded,
    toggleCheck,
    shift,
    changeStatus: (i, status) => commit(i, { status }),
  };
  useEffect(() => {
    if (!notice) return;
    let timer = setTimeout(() => announce(""), 5200);
    return () => clearTimeout(timer);
  }, [notice, undo]);
  const activeTotal = items.filter((i) => !done(i)),
    submitted = items.length - activeTotal.length;
  function switchView(k) {
    cleanup();
    setExpanded(null);
    data.layout = k;
    save();
    view(k);
  }
  return (
    <div
      ref={container}
      className={"planner planner-" + layout}
      onClickCapture={(e) => {
        if (
          Date.now() < blockUntil.current &&
          e.target.closest("[data-index]")
        ) {
          e.stopPropagation();
          e.preventDefault();
        }
      }}
      onDragOver={(e) => {
        if (!active.current) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        targetAt(e.target, e.clientY);
      }}
      onDragLeave={(e) => {
        if (
          !e.relatedTarget?.nodeType ||
          !e.currentTarget.contains(e.relatedTarget)
        )
          cleanTargets();
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (active.current) place(targetAt(e.target, e.clientY));
      }}
    >
      <OpenWork />
      <div className="plan-toolbar">
        <div className="view-switch" role="group" aria-label="Вигляд завдань">
          {layouts.map(([k, s, icon]) => (
            <button
              key={k}
              aria-pressed={layout === k}
              onClick={() => switchView(k)}
            >
              <Icon k={icon} size={17} />
              {s}
            </button>
          ))}
        </div>
        <label className="searchbox">
          <Icon k="search" size={17} />
          <input
            type="search"
            aria-label="Пошук завдань"
            value={ui.q}
            placeholder="Знайти завдання…"
            onChange={(e) => patch({ q: e.target.value })}
          />
        </label>
        <button
          className="filter-tasks"
          aria-expanded={ui.showFilters}
          onClick={() => patch({ showFilters: !ui.showFilters })}
        >
          <Icon k="sliders" size={18} />
          Фільтри{countFilters > 0 && " · " + countFilters}
        </button>
      </div>
      {!ui.showFilters && countFilters > 0 && <div className="filter-strip">
        {ui.subject>=0 && <button className="selected-tag" onClick={()=>patch({subject:-1})}>{courses[ui.subject]} ×</button>}
        {ui.state>=0 && <button className="selected-tag" onClick={()=>patch({state:-1})}>{lanes[ui.state]} ×</button>}
        {ui.hidden && <button className="selected-tag" onClick={()=>patch({hidden:false})}>Без зданих ×</button>}
        {(ui.from||ui.to) && <button className="selected-tag" onClick={()=>patch({from:"",to:""})}>{ui.from||"…"} — {ui.to||"…"} ×</button>}
      </div>}
      {ui.showFilters && (
        <div className="planner-filters panel">
          <label>
            Предмет
            <select
              value={ui.subject}
              onChange={(e) => patch({ subject: +e.target.value })}
            >
              <option value={-1}>Усі предмети</option>
              {courses.map((t, i) => (
                <option key={t} value={i}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label>
            Статус
            <select
              value={ui.state}
              onChange={(e) => patch({ state: +e.target.value })}
            >
              <option value={-1}>Усі статуси</option>
              {lanes.map((l, i) => (
                <option value={i} key={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            Дедлайн від
            <input
              type="date"
              value={ui.from}
              max={ui.to}
              onChange={(e) => patch({ from: e.target.value })}
            />
          </label>
          <label>
            Дедлайн до
            <input
              type="date"
              value={ui.to}
              min={ui.from}
              onChange={(e) => patch({ to: e.target.value })}
            />
          </label>
          <label className="hide-sent">
            <input
              type="checkbox"
              className="check"
              checked={ui.hidden}
              onChange={(e) => patch({ hidden: e.target.checked })}
            />
            Сховати здані
          </label>
          <button className="link" onClick={clearFilters}>
            Скинути
          </button>
        </div>
      )}
      <div className="board-note bar wrapline">
        <div className="row">
          <span className="note-count">
            {submitted} / {items.length} здано
          </span>
          <span className="muted">
            {layout === "board"
              ? "Перетягуйте картки між колонками. «Готово» не здає роботу."
              : layout === "list"
                ? "Перетягніть рядки, щоб змінити порядок."
                : "Перетягуйте план роботи. Дедлайн залишається незмінним."}
          </span>
        </div>
        {undo && !notice && (
          <button className="link last-move" onClick={revert}>
            <Icon k="undo" size={15} />
            Скасувати останню зміну
          </button>
        )}
        {layout === "list" && (
          <select
            aria-label="Сортування завдань"
            value={ui.order}
            onChange={(e) => patch({ order: e.target.value })}
          >
            <option value="manual">Мій порядок</option>
            <option value="soon">Найближчі дедлайни</option>
            <option value="latest">Найпізніші дедлайни</option>
            <option value="plan">За датою роботи</option>
          </select>
        )}
      </div>
      {notice && (
        <div className="plan-alert" role="status">
          <span>{notice}</span>
          {undo && (
            <button onClick={revert} className="undo">
              <Icon k="undo" size={15} />
              Скасувати
            </button>
          )}
          <button aria-label="Закрити підказку" onClick={() => announce("")}>
            <Icon k="close" size={15} />
          </button>
        </div>
      )}
      {!items.length ? (
        <div className="panel stack empty-plan">
          <h3>Немає завдань за цими умовами</h3>
          <button className="pad" onClick={clearFilters}>
            Скинути фільтри
          </button>
        </div>
      ) : (
        <div className="plan-stage" key={layout}>
          {layout === "board" ? (
            <div className="lanes">
              {lanes.map((l, j) => {
                const list = items.filter((i) => planStatus(i) === j);
                return (
                  <section className={"lane s" + j} data-lane={j} key={l}>
                    <div className="lane-name">
                      <StateMark index={j} />
                      <h3>{l}</h3>
                      <span>{list.length}</span>
                    </div>
                    {list.map((i) => (
                      <WorkItem key={i} i={i} ctx={ctx} />
                    ))}
                    {!list.length && (
                      <div className="lane-empty">
                        Перетягніть завдання сюди
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          ) : layout === "list" ? (
            <section className="work-list panel">
              {items.map((i) => (
                <WorkItem key={i} i={i} ctx={ctx} />
              ))}
            </section>
          ) : (
            <Monthly ctx={ctx} />
          )}
        </div>
      )}
    </div>
  );
}
