// One illustrative assessment per course per week, ending with the portal's current marks.
const series = [
  [12, 14, 13, 15, 16, 14, 17, 16, 15, 17, 19, 16, 17, 19],
  [14, 16, 15, 17, 15, 18, 16, 17, 18, 19, 17, 18, 19, 18],
  [15, 13, 16, 14, 14, 17, 16, 15, 16, 18, 16, 15, 18, 16],
  [13, 15, 14, 16, 18, 16, 17, 15, 17, 18, 16, 18, 17, 18],
  [11, 13, 14, 12, 14, 16, 14, 13, 15, 16, 17, 15, 14, 17],
  [17, 16, 18, 18, 17, 19, 18, 20, 18, 19, 20, 18, 20, 19],
].map((a, i) => a.concat(grades[i]));
const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const trendAll = series[0].map((_, w) => avg(series.map((row) => row[w])));
const digit = (n) => n.toFixed(1).replace(".", ",");
const scoreDate = (w) =>
  fmt((w - 14) * 7, { day: "numeric", month: "short" }).replace(/\.$/, "");
const scoreFull = (w) => fmt((w - 14) * 7);
const labels = [
  "Знайомство з курсом",
  "Базові поняття",
  "Індивідуальна робота",
  "Контроль знань",
  "Практичні завдання",
  "Самостійна робота",
  "Проміжний тест",
  "Робота в команді",
  "Аналіз прикладу",
  "Практикум",
  "Підсумок модуля",
  "Захист роботи",
  "Тематичний тест",
  "Підсумкова вправа",
];
const tracks = [
  "#7758ed",
  "#00a68a",
  "#ec8443",
  "#4489ec",
  "#d85f97",
  "#c4911f",
];
const bands = [
  [18, 20, "18–20"],
  [16, 17, "16–17"],
  [14, 15, "14–15"],
  [0, 13, "0–13"],
];
const swatchBand = ["#7661ec", "#21b098", "#edab4c", "#e67687"];
const studyRecords = series
  .flatMap((marks, i) =>
    marks.map((score, w) => ({
      i,
      w,
      score,
      title: w === 14 ? topics[i] : labels[w],
    })),
  )
  .sort((a, b) => b.w - a.w || a.i - b.i);
function Delta({ amount }) {
  let d = Math.round(amount * 10) / 10;
  return (
    <span className={"delta " + (d > 0 ? "up" : d < 0 ? "down" : "flat")}>
      {d > 0 ? "↗ +" : d < 0 ? "↘ −" : "→ "}
      {digit(Math.abs(d))}
    </span>
  );
}
// Cubic interpolation with level tangents at local extrema to avoid overshooting real grades.
function trace(values, width, height, lo, hi, margin = 0) {
  const step = (width - 2 * margin) / (values.length - 1);
  const p = values.map((v, i) => [
    margin + i * step,
    margin + ((height - 2 * margin) * (hi - v)) / (hi - lo),
  ]);
  const dif = p.slice(1).map((v, i) => v[1] - p[i][1]);
  const slopes = p.map((_, i) => {
    if (!i) return dif[0];
    if (i === dif.length) return dif[i - 1];
    const a = dif[i - 1],
      b = dif[i];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  let d = "M" + p[0].join(",");
  for (let i = 1; i < p.length; i++) {
    const [x, y] = p[i - 1],
      [x2, y2] = p[i];
    d +=
      " C" +
      [
        x + step / 3,
        y + slopes[i - 1] / 3,
        x2 - step / 3,
        y2 - slopes[i] / 3,
        x2,
        y2,
      ].join(" ");
  }
  return d;
}
function Spark({ values }) {
  return (
    <svg className="spark" viewBox="0 0 84 32" aria-hidden="true">
      <path
        d={trace(values, 84, 32, 10, 20, 3)}
        stroke="currentColor"
        strokeWidth="2.3"
        fill="none"
        pathLength="1"
        strokeLinecap="round"
      />
      <circle
        cx="81"
        cy={3 + (26 * (20 - values.at(-1))) / 10}
        r="2.9"
        fill="currentColor"
      />
    </svg>
  );
}
function Trend({
  courseId,
  period,
  weekIndex,
  selectWeek,
  compare,
  resetWeek,
}) {
  const start = 15 - period,
    values = (courseId < 0 ? trendAll : series[courseId]).slice(start),
    base = trendAll.slice(start);
  const [hover, point] = useState(null);
  const idx = hover ?? (weekIndex === null ? period - 1 : weekIndex - start);
  const x = (i) => (100 * i) / (period - 1),
    y = (v) => 10 * (20 - v);
  const path = trace(values, 700, 240, 10, 20);
  function inspect(e) {
    let rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    point(
      Math.min(
        period - 1,
        Math.max(
          0,
          Math.round(((e.clientX - rect.left) * (period - 1)) / rect.width),
        ),
      ),
    );
  }
  function jump(e, j) {
    const n = { ArrowRight: j + 1, ArrowLeft: j - 1, Home: 0, End: period - 1 }[
      e.key
    ];
    if (n === undefined) return;
    e.preventDefault();
    e.currentTarget.parentNode
      .querySelectorAll("button")
      [Math.max(0, Math.min(period - 1, n))].focus();
  }
  const tickCount =
    period === 15
      ? [0, 3, 6, 9, 12, 14]
      : period === 8
        ? [0, 2, 4, 6, 7]
        : [0, 1, 2, 3];
  return (
    <div className="plot-space">
      <div
        className="plot"
        onPointerMove={inspect}
        onClick={(e) => {
          if (e.target.closest("button")) return;
          const box = e.currentTarget.getBoundingClientRect();
          if (!box.width) return;
          point(null);
          selectWeek(
            start +
              Math.min(
                period - 1,
                Math.max(
                  0,
                  Math.round(
                    ((e.clientX - box.left) * (period - 1)) / box.width,
                  ),
                ),
              ),
          );
        }}
        onPointerLeave={() => point(null)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) point(null);
        }}
      >
        {[20, 18, 16, 14, 12, 10].map((v) => (
          <div key={v} className="grid-rule" style={{ top: y(v) + "%" }}>
            <span>{v}</span>
          </div>
        ))}
        <svg
          className="graph-path"
          viewBox="0 0 700 240"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="gradeWash" gradientTransform="rotate(90 .5 .5)">
              <stop stopColor="currentColor" stopOpacity=".26" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
            </linearGradient>
          </defs>
          <path
            d={path + " L700 240 L0 240Z"}
            fill="url(#gradeWash)"
            className="wash"
          />
          {compare && courseId >= 0 && (
            <path
              d={trace(base, 700, 240, 10, 20)}
              stroke="var(--sub)"
              fill="none"
              strokeWidth="2"
              strokeDasharray="5 6"
              vectorEffect="non-scaling-stroke"
            />
          )}
          <path
            className="graph-stroke"
            d={path}
            pathLength="1"
            stroke="currentColor"
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            strokeWidth="3.5"
          />
        </svg>
        <div
          aria-hidden="true"
          className="cursor-rule"
          style={{ left: x(idx) + "%", top: y(values[idx]) + "%" }}
        />
        {values.map((v, j) => (
          <button
            key={j}
            className={"grade-dot " + (idx === j ? "lit" : "")}
            style={{ left: x(j) + "%", top: y(v) + "%", "--d": j * 24 + "ms" }}
            onFocus={() => point(j)}
            onClick={() => {
              point(null);
              selectWeek(start + j);
            }}
            onKeyDown={(e) => jump(e, j)}
            aria-label={scoreFull(start + j) + ", " + digit(v) + " з 20"}
            aria-pressed={weekIndex === j + start}
          />
        ))}
        <div
          className={
            "marker " + (idx === 0 ? "first" : idx === period - 1 ? "last" : "")
          }
          style={{
            left: x(idx) + "%",
            top: y(values[idx]) + "%",
            "--align": x(idx) < 24 ? "0%" : x(idx) > 76 ? "-100%" : "-50%",
          }}
        >
          <strong>{digit(values[idx])}</strong>
          <span>{scoreDate(start + idx)}</span>
          {compare && courseId >= 0 && <span>Усі · {digit(base[idx])}</span>}
        </div>
        {tickCount.map((t) => (
          <span
            key={t}
            className={
              "graph-date " +
              (t === 0 ? "first" : t === period - 1 ? "last" : "")
            }
            style={{ left: x(t) + "%" }}
          >
            {scoreDate(start + t)}
          </span>
        ))}
      </div>
      <div className="chart-hint">
        {weekIndex !== null ? (
          <button className="link" onClick={resetWeek}>
            Журнал за {scoreFull(weekIndex)} <Icon k="close" size={14} />
          </button>
        ) : (
          <span>Виберіть точку, щоб побачити роботи за цей тиждень.</span>
        )}
      </div>
    </div>
  );
}
function Distribution({ records, band, setBand }) {
  const counts = bands.map(
    ([low, high]) =>
      records.filter((r) => r.score >= low && r.score <= high).length,
  );
  const [hot, highlight] = useState(null),
    index = hot ?? band;
  return (
    <section className="panel spread-panel">
      <h2>Розподіл оцінок</h2>
      <div className="wheel">
        <svg viewBox="0 0 140 140" aria-hidden="true">
          <circle
            cx="70"
            cy="70"
            r="57"
            fill="none"
            stroke="var(--line)"
            strokeWidth="15"
          />
          {counts.map((c, i) => {
            if (!c) return null;
            let length = (c / records.length) * 100,
              offset =
                (counts.slice(0, i).reduce((a, b) => a + b, 0) /
                  records.length) *
                100;
            return (
              <circle
                className="slice"
                key={i}
                cx="70"
                cy="70"
                r="57"
                fill="none"
                stroke={swatchBand[i]}
                strokeWidth={i === index ? 20 : 15}
                opacity={index < 0 || i === index ? 1 : 0.25}
                pathLength="100"
                strokeDasharray={
                  Math.max(0.2, length - (c === records.length ? 0 : 0.65)) +
                  " " +
                  (100 -
                    Math.max(0.2, length - (c === records.length ? 0 : 0.65)))
                }
                strokeDashoffset={-offset}
                transform="rotate(-90 70 70)"
                onPointerEnter={() => highlight(i)}
                onPointerLeave={() => highlight(null)}
                onClick={() => setBand(i === band ? -1 : i)}
              />
            );
          })}
        </svg>
        <div>
          <strong>
            {index < 0
              ? records.length
              : Math.round((100 * counts[index]) / records.length) + "%"}
          </strong>
          <small>
            {index < 0 ? "Усього робіт" : bands[index][2] + " балів"}
          </small>
        </div>
      </div>
      <div className="band-list">
        {bands.map(([lo, hi, name], i) => (
          <button
            key={name}
            disabled={!counts[i]}
            onPointerEnter={() => highlight(i)}
            onPointerLeave={() => highlight(null)}
            aria-pressed={band === i}
            onClick={() => setBand(band === i ? -1 : i)}
          >
            <i style={{ background: swatchBand[i] }} />
            <span>{name} балів</span>
            <strong>{counts[i]}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}
function ScoreJournal({
  records,
  band,
  setBand,
  weekIndex,
  resetWeek,
  courseId,
}) {
  const [order, sortBy] = useState("recent"),
    [limit, more] = useState(5),
    [open, expand] = useState(null);
  let filtered = records.filter(
    ({ score }) =>
      band === -1 || (score >= bands[band][0] && score <= bands[band][1]),
  );
  if (order !== "recent")
    filtered.sort((a, b) =>
      order === "best" ? b.score - a.score : a.score - b.score,
    );
  return (
    <section className="panel journal">
      <div className="bar wrapline">
        <h2>
          Журнал оцінок <small>{filtered.length}</small>
        </h2>
        <select
          aria-label="Порядок оцінок"
          value={order}
          onChange={(e) => sortBy(e.target.value)}
        >
          <option value="recent">Спочатку нові</option>
          <option value="best">Найвищі бали</option>
          <option value="low">Найнижчі бали</option>
        </select>
      </div>
      {(band !== -1 || weekIndex !== null) && (
        <div className="flex chips">
          {weekIndex !== null && (
            <button className="pad" onClick={resetWeek}>
              {scoreFull(weekIndex)}
              <Icon k="close" size={15} />
            </button>
          )}
          {band !== -1 && (
            <button className="pad" onClick={() => setBand(-1)}>
              {bands[band][2]} балів <Icon k="close" size={15} />
            </button>
          )}
        </div>
      )}
      {filtered.slice(0, limit).map((r) => {
        const key = r.i + "-" + r.w,
          isOpen = open === key;
        return (
          <div className={"assessment " + (isOpen ? "expanded" : "")} key={key}>
            <button
              className="line"
              aria-expanded={isOpen}
              onClick={() => expand(isOpen ? null : key)}
            >
              <span className="date-stamp">{scoreDate(r.w)}</span>
              <span className="grow">
                {r.title}
                <small>{courseId < 0 ? courses[r.i] : teacher[r.i]}</small>
              </span>
              <span className="grade-num">
                {r.score}
                <span> / 20</span>
              </span>
              <Icon k="right" size={16} />
            </button>
            {isOpen && (
              <div className="assessment-note">
                <div className="bar wrapline">
                  <b>{teacher[r.i]}</b>
                  <span className="muted">{r.score * 5}%</span>
                </div>
                <div className="completion">
                  <div style={{ width: r.score * 5 + "%" }} />
                </div>
                <p>
                  {r.score === 20
                    ? "Відмінно, усі вимоги виконано."
                    : r.score >= 16
                      ? "Добра робота. Додайте більше прикладів до висновків."
                      : "Повторіть ключові поняття й поясніть кожен крок розв’язання."}
                </p>
                <div className="bar wrapline">
                  <button className="link" onClick={later(() => course(r.i))}>
                    Відкрити курс <Icon k="arrow" size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      {limit < filtered.length && (
        <button className="pad show-more" onClick={() => more(limit + 8)}>
          Показати ще · {filtered.length - limit}
        </button>
      )}
    </section>
  );
}
function GradeLab() {
  const [courseId, select] = useState(chartCourse),
    [period, periodChange] = useState(chartPeriod),
    [selected, pin] = useState(null),
    [band, filterBy] = useState(-1),
    [compare, overlay] = useState(true);
  const start = 15 - period,
    values = (courseId < 0 ? trendAll : series[courseId]).slice(start);
  const records = studyRecords.filter(
      (r) => r.w >= start && (courseId < 0 || r.i === courseId),
    ),
    shown = records.filter((r) => selected === null || r.w === selected);
  const accent = courseId === -1 ? "var(--a)" : tracks[courseId];
  function weekAt(w) {
    pin(w === selected ? null : w);
    filterBy(-1);
  }
  function changeSubject(i) {
    chartCourse = i;
    select(i);
    weekAt(null);
  }
  function changePeriod(n) {
    chartPeriod = n;
    periodChange(n);
    weekAt(null);
  }
  const context = courseId + "-" + period;
  const name = courseId === -1 ? "Усі предмети" : courses[courseId];
  return (
    <div className="grades-hub" style={{ "--chart": accent }}>
      <div className="bar grade-toolbar wrapline">
        <div className="period-label">
          <Icon k="cal" size={18} />
          {scoreFull(start)} – {scoreFull(14)} 2026{" "}
          <span className="tag">Демодані</span>
        </div>
        <div className="tabs periods" aria-label="Період">
          {[
            [4, "4 тижні"],
            [8, "8 тижнів"],
            [15, "Семестр"],
          ].map(([n, s]) => (
            <button
              key={n}
              aria-pressed={period === n}
              className={period === n ? "active" : ""}
              onClick={() => changePeriod(n)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="grade-layout">
        <section className="panel trend-panel">
          <div className="bar wrapline">
            <h2>Динаміка успішності</h2>
            <select
              value={courseId}
              aria-label="Предмет для графіка"
              onChange={(e) => changeSubject(+e.target.value)}
            >
              <option value={-1}>Усі предмети</option>
              {courses.map((s, i) => (
                <option value={i} key={i}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="readout" key={"metric-" + context}>
            <div>
              <small>Середній бал за період</small>
              <strong>
                {digit(avg(values))}
                <em> / 20</em>
              </strong>
            </div>
            <div>
              <small>Останній тиждень</small>
              <strong>{digit(values.at(-1))}</strong>
            </div>
            <div>
              <small>Від першого тижня</small>
              <Delta amount={values.at(-1) - values[0]} />
            </div>
          </div>
          <div className="legend-row">
            <div>
              <i />
              {courseId < 0 ? "Середній бал за тиждень" : name}
            </div>
            {courseId >= 0 && (
              <button aria-pressed={compare} onClick={() => overlay(!compare)}>
                <i />
                Усі предмети
              </button>
            )}
          </div>
          <Trend
            key={context}
            courseId={courseId}
            period={period}
            compare={compare}
            weekIndex={selected}
            selectWeek={weekAt}
            resetWeek={() => weekAt(null)}
          />
        </section>
        <section className="panel subject-list">
          <div className="bar">
            <h2>Предмети</h2>
            <button
              onClick={() => changeSubject(-1)}
              className="link"
              disabled={courseId === -1}
            >
              Усі разом
            </button>
          </div>
          <small>За період · середній бал</small>
          <div className="spark-list">
            {courses.map((label, i) => {
              const line = series[i].slice(start);
              return (
                <button
                  key={i}
                  className="subject"
                  aria-pressed={courseId === i}
                  style={{ "--tone": tracks[i] }}
                  onClick={() => changeSubject(courseId === i ? -1 : i)}
                >
                  <span className="subject-name">{label}</span>
                  <Spark key={period} values={line} />
                  <strong>{digit(avg(line))}</strong>
                </button>
              );
            })}
          </div>
        </section>
      </div>
      <div className="journal-layout">
        <Distribution
          key={context + "-" + selected}
          records={shown}
          band={band}
          setBand={filterBy}
        />
        <ScoreJournal
          key={context + "-" + selected + "-" + band}
          records={shown}
          weekIndex={selected}
          resetWeek={() => weekAt(null)}
          band={band}
          setBand={filterBy}
          courseId={courseId}
        />
      </div>
      <details className="math-note">
        <summary>Як розраховано показники?</summary>
        <p>
          Демонстраційний семестр охоплює 15 тижнів. Щотижня є одна робота з
          кожного предмета, максимум — 20 балів. Останні оцінки збігаються з
          картками курсів. Попередні роботи — приклади для прототипу.
        </p>
        <p>
          Середній бал — сума оцінок за обраний період, поділена на кількість
          робіт. Зміна — різниця між останнім і першим тижнями цього періоду.
          Графік показує діапазон від 10 до 20. Значення округлено до десятих.
        </p>
        <p>
          Вибрана точка звужує розподіл і журнал до одного тижня. Сектор
          діаграми фільтрує лише журнал. Стрілки на клавіатурі переміщують фокус
          між точками, Enter вибирає тиждень.
        </p>
      </details>
    </div>
  );
}
