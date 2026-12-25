import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ChartNoAxesCombined,
  SlidersHorizontal,
  Plus,
  Download,
  Upload,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Trash2,
  Copy,
  Wallet,
  Landmark,
  Layers,
  TrendingUp,
} from "lucide-react";
import {
  schema,
  simulate,
  make,
  demo,
  names,
  fmt,
  type Action,
} from "./engine.ts";
import "./style.css";
const key = "money-test-v1";
function initial() {
  try {
    return schema.parse(JSON.parse(localStorage.getItem(key) || "null"));
  } catch {
    return demo;
  }
}
const fields = {
  start: "Inicio",
  months: "Horizonte · meses (6, 12, 24 u otro)",
  first: "Primer día de pago",
  last: "Segundo día (31 = fin de mes)",
  fx: "DOP por USD",
  salary: "Salario quincenal USD",
  dop: "Efectivo inicial DOP",
  usd: "Efectivo inicial USD",
  btc: "Garantía BTC inicial en USD",
  shares: "Acciones iniciales DOP",
  living: "Gastos quincenales DOP",
  existing: "Cuotas existentes al mes DOP",
  cap: "Tope mensual de pagos DOP",
  fee: "Comisión de cambio %",
  limit: "LTV máximo inicial %",
  warning: "Alerta LTV %",
  stress: "Caída BTC en Q2 %",
  stressFx: "Estrés · DOP por USD",
};
const short = (d: string) =>
  new Date(d + "T12:00Z").toLocaleDateString("es", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
type Rows = ReturnType<typeof simulate>;
function Chart({
  rows,
  free,
  stress,
  index,
}: {
  rows: Rows;
  free: Rows;
  stress: Rows;
  index: number;
}) {
  const [compare, set] = useState(false);
  const series = compare
    ? [rows.map((r) => r.net), free.map((r) => r.net), stress.map((r) => r.net)]
    : [rows.map((r) => r.cash), rows.map((r) => r.debt)];
  const colors = ["#087960", "#7761da", "#db7028"],
    max = Math.max(100, ...series.flat()),
    min = Math.min(0, ...series.flat()),
    x = (i: number) => (i * 600) / (rows.length - 1),
    y = (v: number) => (185 * (max - v)) / (max - min);
  return (
    <section>
      <div className="flex">
        <h2>Evolución</h2>
        <select
          aria-label="Gráfico"
          value={+compare}
          onChange={(e) => set(!!+e.target.value)}
        >
          <option value="0">Liquidez y deuda</option>
          <option value="1">Patrimonio comparado</option>
        </select>
      </div>
      <p>
        {series.map((v, i) => (
          <span key={i} style={{ color: colors[i], marginRight: 16 }}>
            ●{" "}
            {
              (compare
                ? ["Estrategia", "Sin préstamos", "Estrés"]
                : ["Disponible", "Deuda"])[i]
            }
          </span>
        ))}
      </p>
      <div className="plot">
        {[0, 1, 2, 3, 4].map((i) => (
          <small key={i} style={{ top: i * 25 + "%" }}>
            {Intl.NumberFormat("en", { notation: "compact" }).format(
              (max - (i * (max - min)) / 4) / 100,
            )}
          </small>
        ))}
        <svg
          viewBox="0 0 600 185"
          preserveAspectRatio="none"
          width="100%"
          height="185"
          aria-label="Valores en DOP por quincena"
        >
          <defs>
            <linearGradient id="fill" x2="0" y2="1">
              <stop stopColor="#10b981" stopOpacity=".23" />
              <stop offset="1" stopColor="#10b981" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {series.map((vs, j) => {
            const points = vs.map((v, i) => x(i) + "," + y(v)).join(" ");
            return (
              <g key={j}>
                {!j && (
                  <polygon
                    points={"0,185 " + points + " 600,185"}
                    fill="url(#fill)"
                  />
                )}
                <polyline
                  points={points}
                  stroke={colors[j]}
                  strokeWidth="3"
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
                <circle
                  cx={x(index)}
                  cy={y(vs[index])}
                  r="5"
                  fill={colors[j]}
                  stroke="white"
                />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="flex axis">
        {rows
          .filter(
            (_, i) =>
              i % Math.ceil(rows.length / 5) === 0 || i === rows.length - 1,
          )
          .map((r) => (
            <small key={r.i}>{short(r.date)}</small>
          ))}
      </div>
      <p>
        Q{index + 1} · {series.map((v) => fmt(v[index])).join(" / ")} DOP
      </p>
    </section>
  );
}
function App() {
  const [s, set] = useState(initial),
    [index, select] = useState(0),
    [tab, go] = useState(0),
    [error, msg] = useState(""),
    [target, to] = useState(2);
  const rows = simulate(s),
    free = simulate(s, "free"),
    stress = simulate(s, "stress"),
    end = rows.at(-1)!,
    r = rows[index],
    gap = rows.find((v) => v.gaps.length),
    warning = rows.find((v) => v.warnings.length);
  function save(value: unknown) {
    const result = schema.safeParse(value);
    if (!result.success) {
      msg("Datos inválidos. Revisa fechas, importes, porcentajes y plazos.");
      return false;
    }
    set(result.data);
    select(Math.min(index, result.data.months * 2 - 1));
    msg("");
    try {
      localStorage.setItem(key, JSON.stringify(result.data));
    } catch {
      msg("No se pudo guardar en este navegador. Exporta una copia.");
    }
    return true;
  }
  const actions = (a: Action[]) => save({ ...s, actions: a });
  const options = rows.map((v) => (
    <option key={v.i} value={v.i}>
      Q{v.i} · {v.date}
    </option>
  ));
  return (
    <>
      <header>
        <div className="flex wrap">
          <strong>
            <ChartNoAxesCombined /> Money Test
          </strong>
          <nav>
            {["Resumen", "Acciones", "Supuestos"].map((v, i) => (
              <button
                key={v}
                className={tab === i ? "active" : ""}
                onClick={() => go(i)}
              >
                {v}
              </button>
            ))}
          </nav>
          <small>● Solo en este navegador</small>
        </div>
      </header>
      <main className="wrap">
        <div className="flex">
          <div>
            <small>SIMULADOR / ESCENARIO LOCAL</small>
            <h1>{["Mi estrategia", "Plan de acciones", "Supuestos"][tab]}</h1>
            {rows[0].date} — {end.date} · {rows.length} quincenas · DOP
          </div>
          <div>
            {tab !== 2 && (
              <button aria-label="Configurar" onClick={() => go(2)}>
                <SlidersHorizontal />
              </button>
            )}{" "}
            {tab === 0 && (
              <button className="primary" onClick={() => go(1)}>
                <Plus /> Acción
              </button>
            )}
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        {tab === 0 ? (
          <>
            <div className="cards">
              {(
                [
                  ["Patrimonio final", end.net, TrendingUp],
                  ["Disponible", end.cash, Wallet],
                  ["Activos brutos", end.assets, Layers],
                  ["Deuda total", end.debt, Landmark],
                ] as const
              ).map(([name, v, Icon]) => (
                <section key={String(name)}>
                  <Icon /> {String(name)}
                  <b>{fmt(Number(v))}</b>
                </section>
              ))}
            </div>
            <div className="columns">
              <Chart {...{ rows, free, stress, index }} />
              <section>
                <h2>Control de estrategia</h2>
                {warning ? (
                  <button
                    className="warn"
                    onClick={() => select((gap || warning).i - 1)}
                  >
                    {gap
                      ? "Primer déficit Q" + gap.i + " · " + gap.gaps[0]
                      : "Q" + warning.i + " · " + warning.warnings[0]}
                  </button>
                ) : (
                  <p className="ok">✓ Sin déficits ni alertas</p>
                )}
                <p>Pagos mensuales · máximo / tope</p>
                <strong>
                  {fmt(Math.max(...rows.map((v) => v.service)))} /{" "}
                  {fmt(Math.round(s.cap * 100))}
                </strong>
                <meter
                  max={s.cap || 1}
                  value={Math.max(...rows.map((v) => v.service)) / 100}
                />
                {[
                  ["Acciones pignoradas", end.pledge],
                  ["Certificados bloqueados", end.locked],
                  ["Patrimonio sin préstamos", free.at(-1)!.net],
                  ["Patrimonio bajo estrés", stress.at(-1)!.net],
                ].map(([k, v]) => (
                  <p className="flex" key={k}>
                    {k}
                    <strong>{fmt(+v)}</strong>
                  </p>
                ))}
                {[free, stress].map((list, i) => {
                  const bad = list.find((v) => v.gaps.length);
                  return (
                    bad && (
                      <p className="warn" key={i}>
                        {i ? "Estrés" : "Sin préstamos"} · Q{bad.i} ·{" "}
                        {bad.gaps[0]}
                      </p>
                    )
                  );
                })}
                <small>
                  Alertas · sin préstamos{" "}
                  {free.filter((v) => v.warnings.length).length} Q / estrés{" "}
                  {stress.filter((v) => v.warnings.length).length} Q
                </small>
              </section>
            </div>
            <div className="columns">
              <section>
                <h2>Quincenas</h2>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        {["Fecha", "Disponible", "Deuda", "Patrimonio"].map(
                          (v) => (
                            <th key={v}>{v}</th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((v, i) => (
                        <tr
                          key={i}
                          onClick={() => select(i)}
                          className={index === i ? "active" : ""}
                        >
                          <td>
                            <button>
                              Q{v.i} · {short(v.date)}{" "}
                              {v.warnings.length ? "⚠" : ""}
                            </button>
                          </td>
                          <td>{fmt(v.cash)}</td>
                          <td>{fmt(v.debt)}</td>
                          <td>{fmt(v.net)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <section>
                <div className="flex">
                  <h2>
                    Q{r.i} · {r.date}
                  </h2>
                  <button onClick={() => go(1)}>Editar</button>
                </div>
                {r.warnings.map((w, i) => (
                  <p key={i} className="warn">
                    {w}
                  </p>
                ))}
                <p>Pagos del mes · {fmt(r.service)} DOP</p>
                {(
                  [
                    "dop",
                    "usd",
                    "btc",
                    "shares",
                    "loan",
                    "margin",
                    "locked",
                    "net",
                  ] as const
                ).map((k, i) => (
                  <p key={k} className="flex">
                    {
                      [
                        "DOP",
                        "USD",
                        "BTC en USD",
                        "Acciones",
                        "Préstamo",
                        "Margen USD",
                        "Certificados",
                        "Patrimonio",
                      ][i]
                    }
                    <strong>
                      {fmt(r.opening[k])} → {fmt(r[k])}
                    </strong>
                  </p>
                ))}
                <h3>Movimientos</h3>
                {r.logs.map((l, i) => (
                  <p key={i}>{l}</p>
                ))}
                <h3>Vencimientos pendientes</h3>
                {r.plan.map((p) => (
                  <p key={p.due}>
                    Q{p.due} · Cuota {fmt(p.principal)} + {fmt(p.interest)}{" "}
                    interés
                  </p>
                ))}
                {r.cds.map((c, i) => (
                  <p key={i}>
                    Q{c.due} · Certificado {fmt(c.principal)} +{" "}
                    {fmt(c.interest)} interés
                  </p>
                ))}
              </section>
            </div>
          </>
        ) : tab === 2 ? (
          <section>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                if (
                  save({
                    ...s,
                    ...Object.fromEntries(
                      [...f].map(([k, v]) => [
                        k,
                        k === "start" ? v : Number(v),
                      ]),
                    ),
                  })
                )
                  go(0);
              }}
            >
              <div className="inputs" key={JSON.stringify(s)}>
                {Object.entries(fields).map(([k, v]) => (
                  <label key={k}>
                    {v}
                    <input
                      name={k}
                      required
                      type={k === "start" ? "date" : "number"}
                      min={k === "start" ? undefined : 0}
                      step={k === "start" ? 1 : 0.01}
                      defaultValue={s[k as keyof typeof fields]}
                    />
                  </label>
                ))}
              </div>
              <button className="primary">Aplicar supuestos</button>
            </form>
            <hr />
            <a
              href={
                "data:application/json;charset=utf-8," +
                encodeURIComponent(JSON.stringify(s))
              }
              download="money-test.json"
            >
              <Download /> Exportar JSON
            </a>
            <label>
              <Upload /> Importar JSON
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  try {
                    save(JSON.parse(await e.target.files![0].text()));
                  } catch {
                    msg("Archivo inválido");
                  }
                }}
              />
            </label>
            <button
              onClick={() => {
                if (
                  confirm("¿Borrar el escenario local y volver al ejemplo?")
                ) {
                  localStorage.removeItem(key);
                  location.reload();
                }
              }}
            >
              <RotateCcw /> Borrar y reiniciar
            </button>
          </section>
        ) : (
          <section>
            <label>
              Quincena seleccionada
              <select value={r.i} onChange={(e) => select(+e.target.value - 1)}>
                {options}
              </select>
            </label>
            <p>
              Se ejecutan de arriba abajo, después del salario y antes de gastos
              básicos y cuotas. Aplica cada fila antes de moverla. Los préstamos
              se amortizan automáticamente cada dos quincenas. El pago de margen
              se limita al saldo adeudado.
            </p>
            <button
              className="primary"
              onClick={() => actions([...s.actions, make("cost", 100, r.i)])}
            >
              <Plus /> Añadir acción en Q{r.i}
            </button>
            {s.actions.map((a, i) => (
              <form
                className="row"
                key={i + JSON.stringify(a)}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  actions(
                    s.actions.map((v, j) =>
                      j === i
                        ? {
                            ...a,
                            ...Object.fromEntries(
                              [...f].map(([k, v]) => [
                                k,
                                k === "kind" ? v : +v,
                              ]),
                            ),
                          }
                        : v,
                    ),
                  );
                }}
              >
                <label>
                  Inicio {a.group ? "· ciclo copiado" : ""}
                  <select name="at" defaultValue={a.at}>
                    {a.at > rows.length && (
                      <option value={a.at}>Fuera · Q{a.at}</option>
                    )}
                    {options}
                  </select>
                </label>
                <Kind a={a} />
                <label>
                  Repetición
                  <select name="every" defaultValue={a.every}>
                    <option value="0">Una vez</option>
                    <option value="1">Quincenal</option>
                    <option value="2">Mensual</option>
                  </select>
                </label>
                <div>
                  <button>Aplicar</button>
                  {[ArrowUp, ArrowDown, Trash2].map((Icon, k) => (
                    <button
                      key={k}
                      aria-label={["Subir", "Bajar", "Eliminar"][k]}
                      type="button"
                      onClick={() => {
                        const list = s.actions.slice();
                        list.splice(i, 1);
                        if (k !== 2)
                          list.splice(Math.max(0, i + 2 * k - 1), 0, a);
                        actions(list);
                      }}
                    >
                      <Icon />
                    </button>
                  ))}
                </div>
              </form>
            ))}
            <h3>Reiniciar ciclo</h3>
            <p>
              Copia las acciones únicas que empiezan en Q{r.i}. Se detiene ante
              deuda activa al iniciar o si falla un paso.
            </p>
            <select
              aria-label="Destino"
              value={target}
              onChange={(e) => to(+e.target.value)}
            >
              {options}
            </select>
            <button
              disabled={
                target <= r.i ||
                target > rows.length ||
                !s.actions.some((a) => a.at === r.i && !a.every)
              }
              onClick={() => {
                const group = Math.max(0, ...s.actions.map((a) => a.group)) + 1;
                actions([
                  ...s.actions,
                  ...s.actions
                    .filter((a) => a.at === r.i && !a.every)
                    .map((a) => ({ ...a, at: target, group })),
                ]);
                select(target - 1);
                go(0);
              }}
            >
              <Copy /> Copiar a Q{target}
            </button>
          </section>
        )}
        <footer>
          Ejemplo ficticio · Tasas hipotéticas. El LTV solo genera avisos
          simplificados, sin liquidación automática. Sin operaciones reales ni
          asesoramiento financiero. Los gastos sin fondos se omiten y quedan
          señalados.
        </footer>
      </main>
    </>
  );
}
function Kind({ a }: { a: Action }) {
  const [k, set] = useState(a.kind);
  return (
    <>
      <label>
        Acción
        <select
          name="kind"
          value={k}
          onChange={(e) => set(e.target.value as Action["kind"])}
        >
          {Object.entries(names).map(([k, n]) => (
            <option key={k} value={k}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label>
        {["margin", "percent", "shock"].includes(k)
          ? "Porcentaje %"
          : ["btc", "pay", "fx"].includes(k)
            ? k === "pay"
              ? "Máximo USD"
              : "USD"
            : "DOP"}
        <input
          required
          name="amount"
          type="number"
          step=".01"
          defaultValue={a.amount}
        />
      </label>
      {["loan", "percent", "cd", "margin"].includes(k) && (
        <>
          {k !== "margin" && (
            <label>
              Meses
              <input required name="term" type="number" defaultValue={a.term} />
            </label>
          )}
          <label>
            Tasa anual %
            <input
              required
              name="apr"
              type="number"
              step=".01"
              defaultValue={a.apr}
            />
          </label>
        </>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
