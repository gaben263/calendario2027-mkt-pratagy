/* Calendário de marketing Pratagy 2027 */
(() => {
  "use strict";

  const D = window.PRATAGY;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const STORE = "pratagy-cal-2027-v1";
  const EDIT_STORE = "pratagy-cal-2027-edicoes-v1";

  // ------------------------------------------------------------------ edições
  // Os dados gerados da planilha ficam intactos em ORIG; o que o time altera
  // fica em `edits` (salvo neste navegador) e é aplicado por cima.
  const ORIG = JSON.parse(JSON.stringify(D));
  const EMPTY_EDITS = () => ({ fields: {}, events: {}, added: [] });
  const cleanEdits = (e) => ({
    fields: e && typeof e.fields === "object" && e.fields ? e.fields : {},
    events: e && typeof e.events === "object" && e.events ? e.events : {},
    added: e && Array.isArray(e.added) ? e.added.filter((a) => a && a.id && a.date && a.title && a.cat) : [],
  });
  let edits = (() => { try { return cleanEdits(JSON.parse(localStorage.getItem(EDIT_STORE))); } catch { return EMPTY_EDITS(); } })();
  const saveEdits = () => { try { localStorage.setItem(EDIT_STORE, JSON.stringify(edits)); } catch { /* armazenamento indisponível */ } };
  const editCount = () => Object.keys(edits.fields).length + Object.keys(edits.events).length + edits.added.length;
  const getPath = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
  const setPath = (o, p, v) => {
    const ks = p.split("."); const last = ks.pop();
    const t = ks.reduce((a, k) => (a == null ? a : a[k]), o);
    if (t != null && typeof t === "object") t[last] = v;
  };
  const EDITABLE_ROOTS = ["months", "fiqueDeOlho", "continuo", "leitura", "mercados"];
  function applyFields() {
    EDITABLE_ROOTS.forEach((k) => { D[k] = JSON.parse(JSON.stringify(ORIG[k])); });
    Object.entries(edits.fields).forEach(([p, v]) => { if (getPath(ORIG, p) !== undefined) setPath(D, p, v); });
    Object.values(D.months).forEach((m) => { m.atingimento = m.orcado ? m.registrado / m.orcado : 0; m.gap = m.orcado - m.registrado; });
  }
  applyFields();

  // ------------------------------------------------------------------ util
  const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const MON3 = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const WEEK = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  const RANGE = ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05", "2027-06", "2027-07", "2027-08", "2027-09", "2027-10", "2027-11", "2027-12"];

  const pad = (n) => String(n).padStart(2, "0");
  const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return toISO(d); };
  const ddmm = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
  const ddmmyy = (s) => `${ddmm(s)}/${s.slice(0, 4)}`;
  const longDate = (s) => { const d = parse(s); return `${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`; };
  const monthLabel = (k) => { const [y, m] = k.split("-").map(Number); return `${MONTHS[m - 1][0].toUpperCase() + MONTHS[m - 1].slice(1)} de ${y}`; };
  const norm = (s) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const brl = (v) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
  const mi = (v) => `R$ ${(v / 1e6).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mi`;
  const pct = (v, d = 0) => `${(v * 100).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d })}%`;
  const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

  const TODAY = toISO(new Date());
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  // ------------------------------------------------------------------ camadas
  const LAYERS = [
    { id: "nacional", name: "Feriados nacionais", desc: "Inclui pontos facultativos" },
    { id: "regional", name: "Feriados do Nordeste", desc: "Estaduais e capitais dos mercados emissores" },
    { id: "sp", name: "Localidades de São Paulo", desc: "Datas municipais ainda a validar" },
    { id: "capital", name: "Aniversários de capitais" },
    { id: "comercial", name: "Datas comerciais e de conteúdo" },
    { id: "evento", name: "Eventos e temporadas", desc: "Copa Feminina, feiras, férias" },
    { id: "planejar", name: "Planejar campanha" },
    { id: "divulgar", name: "Divulgar campanha" },
    { id: "nota", name: "Anotações do time", desc: "Salvas neste navegador" },
  ];
  const CAT_NAME = Object.fromEntries(LAYERS.map((l) => [l.id, l.name]));
  const CAT_SHORT = { nacional: "Feriado nacional", regional: "Feriado regional", sp: "Localidade SP", capital: "Capital", comercial: "Data comercial", evento: "Evento", planejar: "Planejar", divulgar: "Divulgar", nota: "Anotação" };
  const ORDER = ["nacional", "divulgar", "planejar", "evento", "comercial", "regional", "capital", "sp", "nota"];
  const MARKETS = ["Todos", "AL", "PE", "BA", "SE", "PB", "RN", "CE", "SP", "RJ", "MG", "DF"];
  const MARKET_CATS = new Set(["regional", "sp", "capital"]);
  const colorVars = (cat) => `--bg:var(--c-${cat}-bg);--fg:var(--c-${cat}-ink);--sw:var(--c-${cat});`;
  const swatch = (cat) => cat === "planejar" ? "--sw:var(--surface);--sw-b:var(--accent-ink);" : `--sw:var(--c-${cat});`;
  // texto editável no modo de edição: atributos + conteúdo atual
  const ed = (path, label, single = false) => ` data-edit="${esc(path)}" data-label="${esc(label)}"${single ? " data-single" : ""}`;
  const edv = (path) => esc(getPath(D, path) ?? "");

  // ------------------------------------------------------------------ estado
  const saved = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } })();
  const inRange = RANGE.includes(TODAY.slice(0, 7));
  const state = {
    view: saved.view || "mes",
    month: saved.month && RANGE.includes(saved.month) ? saved.month : inRange ? TODAY.slice(0, 7) : "2027-01",
    layers: new Set(saved.layers || LAYERS.map((l) => l.id)),
    market: saved.market || "Todos",
    done: new Set(saved.done || []),
    notes: saved.notes || {},
    showPast: !!saved.showPast,
    q: "",
    selected: null,
    editing: false,       // modo de edição dos textos e números da página
    editingEvent: null,   // uid da data aberta para edição na gaveta, ou "novo"
    editingNote: null,    // id da anotação aberta para edição
  };
  const openMk = new Set(); // mercados abertos na visão Comercial, para sobreviver ao redesenho
  // link compartilhável: #/mes/2027-06, #/agenda, #/dia/2027-06-24
  const VIEWS = ["mes", "ano", "agenda", "comercial"];
  let pendingDay = null;
  const readHash = () => {
    const [v, arg] = decodeURIComponent(location.hash.replace(/^#\/?/, "")).split("/");
    if (v === "dia" && /^\d{4}-\d{2}-\d{2}$/.test(arg || "") && RANGE.includes(arg.slice(0, 7))) {
      state.view = "mes"; state.month = arg.slice(0, 7); pendingDay = arg; return true;
    }
    if (VIEWS.includes(v)) { state.view = v; if (arg && RANGE.includes(arg)) state.month = arg; return true; }
    return false;
  };
  readHash();
  const writeHash = () => {
    const h = state.selected ? `#/dia/${state.selected}` : state.view === "mes" ? `#/mes/${state.month}` : `#/${state.view}`;
    if (location.hash !== h) history.replaceState(null, "", h);
  };
  const persist = () => {
    writeHash();
    try {
      localStorage.setItem(STORE, JSON.stringify({
        view: state.view, month: state.month, layers: [...state.layers], market: state.market,
        done: [...state.done], notes: state.notes, showPast: state.showPast,
      }));
    } catch { /* armazenamento indisponível */ }
  };

  // ------------------------------------------------------------------ dados
  const key = (e) => `${e.cat}|${e.date}|${e.title}`;
  // campos de uma data que o time pode alterar
  const EV_FIELDS = ["title", "cat", "date", "end", "place", "uf", "note"];

  // datas originais (planilha + PDF), com uid estável para as edições
  const baseEvents = D.events.map((e) => ({ ...e, uid: e.id, key: key(e) }));
  // temporadas (faixas) a partir das campanhas com período
  const eventTitles = new Set(baseEvents.filter((e) => e.end).map((e) => norm(e.title)));
  D.campaigns.filter((c) => c.end && RANGE.includes(c.date.slice(0, 7)) && !eventTitles.has(norm(c.name))).forEach((c) => {
    const k = `temporada|${c.date}|${c.name}`;
    baseEvents.push({ date: c.date, end: c.end, cat: "evento", season: true, title: c.name, kind: "temporada", src: "Calendário de Marketing Hoteleiro 2027 (Reprotel)", key: k, uid: k });
  });
  const baseByUid = new Map(baseEvents.map((e) => [e.uid, e]));

  let events = [], ranged = [], LANES = 0, byDate = new Map();
  function buildEvents() {
    events = [];
    baseEvents.forEach((b) => {
      const ov = edits.events[b.uid];
      if (ov && ov.deleted) return;
      const e = { ...b };
      if (ov) {
        EV_FIELDS.forEach((f) => { if (f in ov) { if (ov[f] === "" || ov[f] == null) delete e[f]; else e[f] = ov[f]; } });
        e.edited = true;
      }
      if (!e.end || e.end <= e.date) delete e.end;
      events.push(e);
    });
    edits.added.forEach((a) => {
      const e = { ...a, uid: a.id, key: `custom|${a.id}`, custom: true, src: "Adicionada pelo time neste navegador" };
      EV_FIELDS.forEach((f) => { if (e[f] === "") delete e[f]; });
      if (!e.end || e.end <= e.date) delete e.end;
      events.push(e);
    });

    ranged = events.filter((e) => e.end).sort((a, b) => a.date.localeCompare(b.date) || b.end.localeCompare(a.end));
    // faixas: cada uma numa linha que não se sobrepõe
    const laneEnds = [];
    ranged.forEach((r) => {
      let lane = laneEnds.findIndex((end) => end < r.date);
      if (lane === -1) { lane = laneEnds.length; laneEnds.push(r.end); } else laneEnds[lane] = r.end;
      r.lane = lane;
    });
    LANES = laneEnds.length;

    byDate = new Map();
    events.filter((e) => !e.end).forEach((e) => { if (!byDate.has(e.date)) byDate.set(e.date, []); byDate.get(e.date).push(e); });
  }
  buildEvents();

  const noteEvents = (date) => (state.notes[date] || []).map((n) => ({ date, cat: "nota", title: n.text, id: n.id, key: `nota|${n.id}` }));

  const campaignById = Object.fromEntries(D.campaigns.map((c) => [c.id, c]));
  const campaignFor = (e) => {
    if (e.campaign) return campaignById[e.campaign];
    if (!["nacional", "comercial", "evento"].includes(e.cat)) return null;
    const t = norm(e.title);
    let best = null, bestD = Infinity;
    D.campaigns.forEach((c) => {
      const n = norm(c.name).replace(/\s*20\d\d$/, "");
      const named = t.includes(n) || n.includes(t);
      const sameDay = c.date === e.date && e.cat === "nacional";
      if (!named && !sameDay) return;
      const dist = Math.abs(daysBetween(c.date, e.date));
      if (dist < 60 && dist < bestD) { best = c; bestD = dist; }
    });
    return best;
  };

  // ------------------------------------------------------------------ filtros
  const matchesQ = (e) => {
    if (!state.q) return true;
    const hay = norm([e.title, e.place, e.uf, e.note, e.flag, CAT_NAME[e.cat]].join(" "));
    return state.q.split(/\s+/).every((w) => hay.includes(w));
  };
  const visible = (e) => {
    if (!state.layers.has(e.cat)) return false;
    if (state.market !== "Todos" && MARKET_CATS.has(e.cat) && e.uf !== state.market) return false;
    return true;
  };
  const dayEvents = (date, { all = false } = {}) => {
    const list = [...(byDate.get(date) || []), ...noteEvents(date)];
    return (all ? list : list.filter(visible)).sort((a, b) => ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat));
  };
  const dayRanges = (date, { all = false } = {}) => ranged.filter((r) => r.date <= date && r.end >= date && (all || visible(r)));
  const isHoliday = (date) => (byDate.get(date) || []).some((e) => e.cat === "nacional" && visible(e));

  // agrupa para os chips da grade
  const chipGroups = (list) => {
    const out = [];
    const sp = list.filter((e) => e.cat === "sp");
    const reg = {};
    list.forEach((e) => {
      if (e.cat === "sp") return;
      if (e.cat === "regional") { (reg[e.title] ||= []).push(e); return; }
      out.push({ cat: e.cat, label: e.title, done: state.done.has(e.key), items: [e] });
    });
    Object.entries(reg).forEach(([t, items]) => out.push({ cat: "regional", label: items.length > 1 ? `${t} (${items.length})` : `${t}, ${items[0].place || items[0].uf}`, items }));
    if (sp.length === 1) out.push({ cat: "sp", label: `${sp[0].place}: ${sp[0].title}`, items: sp });
    else if (sp.length > 1) out.push({ cat: "sp", label: `${sp.length} localidades de SP`, items: sp });
    return out.sort((a, b) => ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat));
  };

  // ------------------------------------------------------------------ maré
  function renderTide() {
    const W = 1300, H = 78;
    const max = 0.85;
    const pts = RANGE.map((k, i) => {
      const m = D.months[k];
      return m ? [((i + 0.5) / RANGE.length) * W, H - (m.ocupacao / max) * (H - 8)] : null;
    });
    const real = pts.map((p, i) => p && { p, i }).filter(Boolean);
    // curva suave (Catmull-Rom para Bézier)
    let d = `M ${real[0].p[0]} ${real[0].p[1]}`;
    for (let j = 0; j < real.length - 1; j++) {
      const p0 = real[Math.max(0, j - 1)].p, p1 = real[j].p, p2 = real[j + 1].p, p3 = real[Math.min(real.length - 1, j + 2)].p;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${p2[0]} ${p2[1]}`;
    }
    const first = real[0].p, last = real[real.length - 1].p;
    const area = `${d} L ${W} ${last[1]} L ${W} ${H} L ${first[0] - W / RANGE.length / 2} ${H} L ${first[0] - W / RANGE.length / 2} ${first[1]} Z`;
    const line = `M ${first[0] - W / RANGE.length / 2} ${first[1]} L ${first[0]} ${first[1]} ${d.slice(d.indexOf("C") - 1)} L ${W} ${last[1]}`;

    $("#tide").innerHTML = `
      <svg class="tide__svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
        <path class="tide__area" d="${area}"/>
        <path class="tide__line" d="${line}" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
        <line x1="0" x2="${W / RANGE.length}" y1="${H - 1}" y2="${H - 1}" class="tide__base" stroke-width="2" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
      </svg>
      <div class="tide__months">
        ${RANGE.map((k, i) => {
          const m = D.months[k];
          const [y, mm] = k.split("-").map(Number);
          const showYear = i === 0 || mm === 1;
          return `<button type="button" class="tide__m" data-month="${k}" aria-current="${k === state.month}" aria-label="${monthLabel(k)}${m ? `, ocupação registrada ${pct(m.ocupacao)}` : ", sem dados de ocupação"}">
            <span class="pct">${m ? pct(m.ocupacao) : "–"}</span>
            <span class="lbl">${MON3[mm - 1]}${showYear ? `<small>${String(y).slice(2)}</small>` : ""}</span>
          </button>`;
        }).join("")}
      </div>`;
    const box = $("#tide"), cur = $(".tide__m[aria-current=true]", box);
    if (cur && box.scrollWidth > box.clientWidth) box.scrollLeft = cur.offsetLeft - box.clientWidth / 2 + cur.offsetWidth / 2;
  }

  // ------------------------------------------------------------------ mês: lateral
  function renderSide() {
    const k = state.month;
    const m = D.months[k];
    const [y, mm] = k.split("-").map(Number);
    const plan = m && m.plano;
    const tasks = events.filter((e) => (e.cat === "planejar" || e.cat === "divulgar") && e.date.startsWith(k));

    $("#month-side").innerHTML = `
      <h2 class="ms-name" id="ms-name">${MONTHS[mm - 1][0].toUpperCase() + MONTHS[mm - 1].slice(1)}<small>${y}</small></h2>
      <div class="ms-focus">
        ${plan ? `<h3${ed(`months.${k}.plano.prioridade`, "Foco do mês", true)}>${edv(`months.${k}.plano.prioridade`)}</h3>` : `<h3>Entregar a alta temporada</h3>`}
        ${k in D.fiqueDeOlho ? `<p${ed(`fiqueDeOlho.${k}`, "Fique de olho")}>${edv(`fiqueDeOlho.${k}`)}</p>` : ""}
      </div>
      <div class="ms-stats">
        ${m && state.editing ? numForm(k, m) : m ? `
          <span class="ms-occ">${pct(m.ocupacao)}</span>
          <span class="ms-occ-l">das UHs ocupadas</span>
          <span class="ms-occ-l">${m.uhs.toLocaleString("pt-BR")} confirmadas, diária média ${brl(m.diaria)}</span>
          <div class="ms-bar">
            <div class="ms-bar__track" role="img" aria-label="Receita registrada ${pct(m.atingimento)} do orçado"><div class="ms-bar__fill" style="width:${Math.min(100, m.atingimento * 100)}%"></div></div>
            <div class="ms-bar__txt"><span><strong>${mi(m.registrado)}</strong> de ${mi(m.orcado)}</span><span>${pct(m.atingimento)} do orçado</span></div>
          </div>` : `<p class="ms-empty">A planilha cobre vendas de 2027. Dezembro de 2026 aparece aqui pelos prazos de campanha que já começam agora.</p>`}
      </div>
      ${plan ? `
      <details class="ms-plan" ${state.editing ? "open" : ""}>
        <summary>Plano de ação do mês</summary>
        <dl>
          ${[["resort", "Resort"], ["parque", "Acqua Park"], ["canal", "Canal e mercado"], ["indicador", "Indicador de controle"], ["responsavel", "Responsável sugerido"], ["prazo", "Prazo de preparação"]]
            .map(([f, label]) => `<div><dt>${label}</dt><dd${ed(`months.${k}.plano.${f}`, label)}>${edv(`months.${k}.plano.${f}`)}</dd></div>`).join("")}
        </dl>
      </details>` : ""}
      <div class="ms-tasks">
        <h3>Prazos de campanha no mês</h3>
        ${tasks.length ? `<ul class="task-list">${tasks.map(taskRow).join("")}</ul>` : `<p class="empty-note">Nenhum prazo de planejar ou divulgar neste mês.</p>`}
      </div>`;
  }

  // números do mês no modo de edição; a ocupação é digitada em %
  const NUMS = [
    { f: "ocupacao", label: "Ocupação", unit: "%", step: "0.01", toInput: (v) => +(v * 100).toFixed(2), fromInput: (v) => v / 100 },
    { f: "uhs", label: "UHs confirmadas", unit: "", step: "1" },
    { f: "diaria", label: "Diária média", unit: "R$", step: "0.01" },
    { f: "orcado", label: "Orçado", unit: "R$", step: "0.01" },
    { f: "registrado", label: "Registrado", unit: "R$", step: "0.01" },
  ];
  function numForm(k, m) {
    return `<div class="num-form">
      ${NUMS.map((n) => {
        const path = `months.${k}.${n.f}`;
        const changed = path in edits.fields;
        return `<label class="num-field ${changed ? "is-changed" : ""}">
          <span>${n.label}${n.unit ? ` <small>(${n.unit})</small>` : ""}</span>
          <input type="number" inputmode="decimal" min="0" step="${n.step}" data-num="${path}" value="${n.toInput ? n.toInput(m[n.f]) : m[n.f]}">
        </label>`;
      }).join("")}
      <p class="num-form__out">${pct(m.atingimento)} do orçado, faltam ${mi(Math.max(0, m.gap))}</p>
    </div>`;
  }

  function taskRow(e) {
    const done = state.done.has(e.key);
    const late = !done && e.date < TODAY;
    return `<li class="task ${done ? "is-done" : ""} ${late ? "is-late" : ""}">
      <input type="checkbox" data-done="${esc(e.key)}" ${done ? "checked" : ""} aria-label="Marcar como feito: ${esc(e.title)}">
      <span class="task__d">${ddmm(e.date)}</span>
      <button type="button" class="task__t" data-open="${e.date}"><span class="tag tag--${e.cat}">${e.cat === "planejar" ? "Planejar" : "Divulgar"}</span>${esc(e.title.replace(/^(Planejar|Divulgar)\s/, ""))}${late ? " <span class=\"sr-only\">(atrasado)</span>" : ""}</button>
    </li>`;
  }

  // ------------------------------------------------------------------ mês: grade
  function renderGrid() {
    const [y, m] = state.month.split("-").map(Number);
    $("#month-title").textContent = monthLabel(state.month);
    const first = new Date(y, m - 1, 1);
    const start = new Date(first); start.setDate(1 - first.getDay());
    const last = new Date(y, m, 0);
    const cells = Math.ceil((first.getDay() + last.getDate()) / 7) * 7;
    const narrow = matchMedia("(max-width: 760px)").matches;
    const MAX = narrow ? 6 : 3;
    let html = "";
    for (let i = 0; i < cells; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const iso = toISO(d);
      const out = d.getMonth() !== m - 1;
      if (out) { html += `<div class="day is-out" aria-hidden="true"><div class="day__top"><span class="day__n">${d.getDate()}</span></div></div>`; continue; }
      const list = dayEvents(iso);
      const groups = chipGroups(list);
      const ranges = dayRanges(iso);
      const lanes = Array.from({ length: LANES }, () => null);
      ranges.forEach((r) => { lanes[r.lane] = r; });
      const usedLanes = lanes.reduce((n, r, idx) => (r ? idx + 1 : n), 0);
      const anyQ = !!state.q;
      const match = anyQ && [...list, ...ranges].some(matchesQ);
      const dow = d.getDay();
      const cls = ["day", dow === 0 || dow === 6 ? "is-weekend" : "", isHoliday(iso) ? "is-holiday" : "", iso === TODAY ? "is-today" : "", iso === state.selected ? "is-selected" : "", match ? "is-match" : "", anyQ && !match ? "is-dim" : ""].join(" ");
      const labelBits = [...ranges.map((r) => r.title), ...groups.map((g) => g.label)];
      const shown = groups.slice(0, MAX);
      html += `<button type="button" class="${cls}" data-date="${iso}" aria-label="${d.getDate()} de ${MONTHS[m - 1]}, ${WEEK[dow]}${iso === TODAY ? ", hoje" : ""}. ${labelBits.length ? esc(labelBits.join("; ")) : "Sem datas"}">
        <span class="day__top"><span class="day__n">${d.getDate()}</span>${groups.length > MAX ? `<span class="day__more">+${groups.length - MAX}</span>` : ""}</span>
        ${usedLanes ? `<span class="bands">${lanes.slice(0, usedLanes).map((r) => {
          if (!r) return `<span class="band band--blank"></span>`;
          const isStart = r.date === iso || dow === 0;
          const isEnd = r.end === iso || dow === 6;
          return `<span class="band ${r.season ? "season" : ""} ${r.date === iso ? "is-start" : ""} ${r.end === iso ? "is-end" : ""}">${isStart ? esc(r.title) : "&nbsp;"}</span>`;
        }).join("")}</span>` : ""}
        <span class="chips">${shown.map((g) => `<span class="chip chip--${g.cat} ${g.done ? "is-done" : ""}" style="${colorVars(g.cat)}">${esc(g.label)}</span>`).join("")}</span>
      </button>`;
    }
    $("#grid").innerHTML = html;
  }

  // ------------------------------------------------------------------ ano
  function renderYear() {
    $("#year-legend").innerHTML = LAYERS.filter((l) => state.layers.has(l.id)).map((l) => `<span><i style="${l.id === "planejar" ? "background:var(--surface);box-shadow:inset 0 0 0 2px var(--accent-ink)" : `background:var(--c-${l.id})`};border-radius:99px"></i>${l.name}</span>`).join("");
    $("#year").innerHTML = RANGE.map((k) => {
      const [y, m] = k.split("-").map(Number);
      const first = new Date(y, m - 1, 1);
      const days = new Date(y, m, 0).getDate();
      let cells = "";
      for (let i = 0; i < first.getDay(); i++) cells += `<span class="mini__d is-out"></span>`;
      let count = 0;
      for (let d = 1; d <= days; d++) {
        const iso = `${k}-${pad(d)}`;
        let list = [...dayEvents(iso), ...dayRanges(iso).filter((r) => r.date === iso)];
        if (state.q) list = list.filter(matchesQ);
        count += list.length;
        const cats = [...new Set(list.map((e) => e.cat))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).slice(0, 3);
        cells += `<button type="button" class="mini__d ${isHoliday(iso) ? "is-holiday" : ""} ${iso === TODAY ? "is-today" : ""}" data-open="${iso}" aria-label="${d} de ${MONTHS[m - 1]}${list.length ? `, ${list.length} ${list.length > 1 ? "datas" : "data"}` : ""}">
          ${d}<span class="mini__dots">${cats.map((c) => `<i style="${c === "planejar" ? "--sw:var(--surface);box-shadow:inset 0 0 0 1.5px var(--accent-ink)" : swatch(c)}"></i>`).join("")}</span></button>`;
      }
      return `<article class="mini">
        <h3><button type="button" data-month-go="${k}">${MONTHS[m - 1][0].toUpperCase() + MONTHS[m - 1].slice(1)}${m === 1 || k === RANGE[0] ? ` ${y}` : ""}</button><span>${count} ${count === 1 ? "data" : "datas"}</span></h3>
        <div class="mini__wd" aria-hidden="true"><span>d</span><span>s</span><span>t</span><span>q</span><span>q</span><span>s</span><span>s</span></div>
        <div class="mini__grid">${cells}</div>
      </article>`;
    }).join("");
  }

  // ------------------------------------------------------------------ agenda
  function agendaList() {
    const out = [];
    const lo = state.showPast ? "2026-12-01" : TODAY;
    events.forEach((e) => { if (e.date >= lo && RANGE.includes(e.date.slice(0, 7)) && visible(e) && matchesQ(e)) out.push(e); });
    Object.keys(state.notes).forEach((date) => noteEvents(date).forEach((e) => { if (date >= lo && visible(e) && matchesQ(e)) out.push(e); }));
    return out.sort((a, b) => a.date.localeCompare(b.date) || ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat));
  }
  function renderAgenda() {
    const list = agendaList();
    $("#agenda-count").textContent = `${list.length} ${list.length === 1 ? "data" : "datas"}${state.q ? ` para “${$("#q").value.trim()}”` : ""}${state.market !== "Todos" ? ` no mercado ${state.market}` : ""}${state.showPast ? "" : ", a partir de hoje"}.`;
    if (!list.length) {
      $("#agenda").innerHTML = `<p class="ag-empty">Nenhuma data com esses filtros. Limpe a busca ou ative mais camadas em “Camadas e mercados”.</p>`;
      return;
    }
    const groups = {};
    list.forEach((e) => (groups[e.date.slice(0, 7)] ||= []).push(e));
    $("#agenda").innerHTML = Object.entries(groups).map(([k, items]) => `
      <section class="ag-month">
        <h3>${monthLabel(k)}<span>${items.length} ${items.length === 1 ? "data" : "datas"}</span></h3>
        ${items.map((e) => {
          const d = parse(e.date);
          const done = state.done.has(e.key);
          return `<button type="button" class="ag-row" data-open="${e.date}">
            <span class="ag-date">${ddmm(e.date)}<small>${WEEK[d.getDay()].replace("-feira", "")}</small></span>
            <span class="ag-cat" style="${e.cat === "planejar" ? "--bg:var(--surface);--fg:var(--accent-ink);border-color:var(--accent-ink)" : e.cat === "divulgar" ? "--bg:var(--ocean);--fg:var(--on-accent)" : colorVars(e.cat)}">${CAT_SHORT[e.cat]}${done ? ", feito" : ""}</span>
            <span class="ag-title">${esc(e.title)}${e.end ? ` <small>até ${ddmmyy(e.end)}</small>` : ""}${e.place && !e.title.includes(e.place) ? `<small>${esc(e.place)}${e.uf && e.uf !== "BR" ? `/${esc(e.uf)}` : ""}</small>` : ""}</span>
            <span class="ag-flag">${esc(e.flag && e.flag !== "Nacional" ? e.flag : "")}</span>
          </button>`;
        }).join("")}
      </section>`).join("");
  }

  // ------------------------------------------------------------------ comercial
  function renderComercial() {
    const r = D.resumo;
    const resort = r["resort-hospedagem"], parque = r["acqua-park"], total = r["total-combinado"];
    const kpi = (title, o, sub) => `<article class="kpi">
      <h3>${title}</h3>
      <p class="kpi__v">${pct(o.atingimento, 1)}</p>
      <p class="kpi__s">${mi(o.registrado)} registrados de ${mi(o.orcado)} orçados</p>
      <div class="ms-bar"><div class="ms-bar__track"><div class="ms-bar__fill" style="width:${Math.max(0.6, o.atingimento * 100)}%"></div></div>
      <div class="ms-bar__txt"><span>Falta ${mi(o.gap)}</span><span>${sub}</span></div></div>
    </article>`;
    const months = RANGE.filter((k) => D.months[k]);
    const maxO = Math.max(...months.map((k) => D.months[k].orcado));
    $("#comercial").innerHTML = `
      <div class="kpis">
        ${kpi("Resort, hospedagem", resort, "relatório de ocupação")}
        ${kpi("Acqua Park", parque, "vouchers pagos")}
        ${kpi("Total combinado", total, "soma gerencial")}
      </div>

      <section class="panel" aria-labelledby="bars-title">
        <h3 id="bars-title">Receita do resort por mês</h3>
        <p>A faixa de fundo é o orçado; a barra preenchida é o já registrado. Clique em um mês para abrir o calendário dele.</p>
        <div class="legend"><span><i style="background:var(--bar-orc)"></i>Orçado</span><span><i style="background:var(--bar-reg)"></i>Registrado</span><span><i style="background:var(--holiday)"></i>Abaixo de 20% do orçado</span></div>
        <div class="bars">
          ${months.map((k) => {
            const m = D.months[k];
            const mm = Number(k.slice(5));
            return `<button type="button" class="bar-row" data-month-go="${k}" aria-label="${monthLabel(k)}: ${mi(m.registrado)} de ${mi(m.orcado)}, ${pct(m.atingimento)}">
              <span class="bar-row__m">${MON3[mm - 1]}</span>
              <span class="bar-row__track"><span class="bar-row__orc" style="width:${(m.orcado / maxO) * 100}%"></span><span class="bar-row__reg" style="width:${(m.registrado / maxO) * 100}%"></span></span>
              <span class="bar-row__v">${mi(m.registrado)} de ${mi(m.orcado)}</span>
              <span class="bar-row__p ${m.atingimento < 0.2 ? "is-low" : ""}">${pct(m.atingimento)}</span>
            </button>`;
          }).join("")}
        </div>
      </section>

      <div class="two">
        <section class="panel" aria-labelledby="read-title">
          <h3 id="read-title">Leitura executiva</h3>
          <p>Diagnóstico da planilha consolidada.</p>
          <ul class="reads">${D.leitura.map((l, i) => [l, i]).filter(([l]) => l.tema !== "Leitura executiva").map(([l, i]) => `<li><b>${esc(l.tema)}</b><span${ed(`leitura.${i}.texto`, l.tema)}>${edv(`leitura.${i}.texto`)}</span></li>`).join("")}</ul>
        </section>
        <section class="panel" aria-labelledby="cont-title">
          <h3 id="cont-title">Ação contínua: malha aérea</h3>
          ${D.continuo ? `<p><span${ed("continuo.prioridade", "Prioridade da ação contínua", true)}>${edv("continuo.prioridade")}</span>, revisão mensal.</p>
          <ul class="reads">
            ${[["resort", "Resort"], ["parque", "Acqua Park"], ["canal", "Mercados"], ["indicador", "Indicadores"], ["prazo", "Prazo"]]
              .map(([f, label]) => `<li><b>${label}</b><span${ed(`continuo.${f}`, label)}>${edv(`continuo.${f}`)}</span></li>`).join("")}
          </ul>` : ""}
        </section>
      </div>

      <section class="panel" aria-labelledby="mk-title">
        <h3 id="mk-title">Mercados emissores</h3>
        <p>Recomendações por origem para resort e parque. Abra um mercado para ver canal, indicador e responsável.</p>
        <div class="mk">
          ${D.mercados.map((m, i) => `<details class="mk-item" ${openMk.has(i) ? "open" : ""} data-mk="${i}">
            <summary><b>${esc(m.mercado)}</b><span class="d">${esc(m.prazo)}</span><span class="prio ${m.prioridade === "Alta" ? "prio--alta" : ""}">${esc(m.prioridade)}</span></summary>
            <dl>
              ${[["resort", "Resort"], ["parque", "Acqua Park"], ["janela", "Campanha e janela"], ["canal", "Canal e parceria"], ["indicador", "Indicador"], ["responsavel", "Responsável sugerido"], ["prazo", "Prazo"], ["obs", "Observação", true]]
                .map(([f, label, wide]) => `<div${wide ? ` style="grid-column:1/-1"` : ""}><dt>${label}</dt><dd${ed(`mercados.${i}.${f}`, label, f === "prazo")}>${edv(`mercados.${i}.${f}`)}</dd></div>`).join("")}
            </dl>
          </details>`).join("")}
        </div>
      </section>

      <section class="panel" aria-labelledby="fl-title">
        <h3 id="fl-title">Voos diretos para Maceió na base 2026</h3>
        <p>Referência histórica, não é grade garantida de 2027. Confirme no painel da Aena antes de citar voo ou horário em campanha.</p>
        <div class="flights">
          ${D.voosBase.map((o) => `<div class="flight"><b>${esc(o.origem)}</b><span>${o.voos.length} ${o.voos.length > 1 ? "voos" : "voo"}: ${[...new Set(o.voos.map((v) => v.cia))].map(esc).join(", ")}</span></div>`).join("")}
        </div>
      </section>`;
  }

  // ------------------------------------------------------------------ gaveta do dia
  let lastFocus = null;
  function openDay(date) {
    if (!date) return;
    const reopening = !$("#drawer").hidden;
    state.selected = date;
    state.editingEvent = null; state.editingNote = null;
    if (!reopening) lastFocus = document.activeElement;
    const d = parse(date);
    $("#drawer-week").textContent = WEEK[d.getDay()][0].toUpperCase() + WEEK[d.getDay()].slice(1) + (date === TODAY ? ", hoje" : "");
    $("#drawer-title").textContent = longDate(date);
    renderDrawerBody();
    $("#drawer").hidden = false;
    document.body.style.overflow = "hidden";
    $("#drawer [data-close-drawer].icon-btn").focus();
    writeHash();
    if (state.view === "mes" && date.startsWith(state.month)) renderGrid();
  }
  function closeDay() {
    $("#drawer").hidden = true;
    document.body.style.overflow = "";
    state.selected = null;
    state.editingEvent = null; state.editingNote = null;
    writeHash();
    if (state.view === "mes") renderGrid();
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    else { const cell = $(`.day[data-date]`); if (cell) cell.focus(); }
  }

  function deadlineInfo(e) {
    const c = campaignFor(e);
    if (c) {
      const steps = [
        c.plan && { label: "Planejar", date: c.plan },
        c.launch && { label: "Divulgar", date: c.launch },
        { label: c.end ? "Período" : "Data", date: c.date, end: c.end },
      ].filter(Boolean);
      return `<div><p class="ev__meta">Linha da campanha ${esc(c.name)}</p>
        <ol class="timeline" style="grid-template-columns:repeat(${steps.length},1fr)">${steps.map((s) => {
          const sel = state.selected || e.date;
          const here = sel >= s.date && sel <= (s.end || s.date);
          const past = !here && (s.end || s.date) < TODAY;
          return `<li class="${here ? "is-here" : past ? "is-past" : ""}"><b>${ddmmyy(s.date)}${s.end ? ` a ${ddmm(s.end)}` : ""}</b>${s.label}${here ? (s.end ? ", em andamento" : ", este dia") : ""}</li>`;
        }).join("")}</ol></div>`;
    }
    if (["planejar", "divulgar", "nota"].includes(e.cat)) return "";
    const p = addDays(e.date, -D.regraPrazos.planejar), l = addDays(e.date, -D.regraPrazos.divulgar);
    return `<p class="ev__deadline"><span>Planejar a partir de <b>${ddmmyy(p)}</b></span><span>Divulgar a partir de <b>${ddmmyy(l)}</b></span></p>`;
  }

  // formulário de uma data (editar existente ou criar nova no dia aberto)
  function evForm(e) {
    const isNew = !e.uid;
    const v = (f) => esc(e[f] ?? "");
    const base = e.uid && baseByUid.get(e.uid);
    const cats = LAYERS.filter((l) => l.id !== "nota");
    const fid = `evf-${isNew ? "novo" : norm(e.uid).replace(/[^a-z0-9]+/g, "-")}`;
    return `<form class="ev ev-form" novalidate data-ev-form="${esc(e.uid || "novo")}" aria-label="${isNew ? "Nova data" : `Editar ${esc(e.title)}`}">
      <div class="f-field"><label for="${fid}-t">Título</label><input id="${fid}-t" name="title" required value="${v("title")}" autocomplete="off"></div>
      <div class="f-field"><label for="${fid}-c">Camada</label><select id="${fid}-c" name="cat">${cats.map((l) => `<option value="${l.id}" ${l.id === e.cat ? "selected" : ""}>${l.name}</option>`).join("")}</select></div>
      <div class="f-row">
        <div class="f-field"><label for="${fid}-d">Data</label><input id="${fid}-d" type="date" name="date" required min="2026-12-01" max="2027-12-31" value="${v("date")}"></div>
        <div class="f-field"><label for="${fid}-e">Até <small>(opcional)</small></label><input id="${fid}-e" type="date" name="end" min="2026-12-01" max="2027-12-31" value="${v("end")}"></div>
      </div>
      <div class="f-row f-row--place">
        <div class="f-field"><label for="${fid}-p">Local</label><input id="${fid}-p" name="place" value="${v("place")}" autocomplete="off"></div>
        <div class="f-field"><label for="${fid}-u">UF</label><input id="${fid}-u" name="uf" maxlength="2" value="${esc(e.uf && e.uf !== "BR" ? e.uf : "")}" autocomplete="off"></div>
      </div>
      <div class="f-field"><label for="${fid}-n">Observação</label><textarea id="${fid}-n" name="note" rows="3">${v("note")}</textarea></div>
      <div class="f-actions">
        <button type="submit" class="btn btn--sm">${isNew ? "Adicionar data" : "Salvar alterações"}</button>
        <button type="button" class="btn btn--ghost btn--sm" data-cancel-ev>Cancelar</button>
        <span class="f-actions__end">
          ${base && e.edited ? `<button type="button" class="link-btn" data-restore-ev="${esc(e.uid)}">Voltar ao original</button>` : ""}
          ${!isNew ? `<button type="button" class="link-btn link-btn--danger" data-del-ev="${esc(e.uid)}">Excluir data</button>` : ""}
        </span>
      </div>
    </form>`;
  }

  function evCard(e) {
    if (state.editingEvent && state.editingEvent === e.uid) return evForm(e);
    const where = [e.place, e.uf && e.uf !== "BR" && e.uf !== e.place ? e.uf : ""].filter(Boolean).join("/");
    const meta = [where, e.scope && e.scope !== "Municipal" && e.scope !== "Nacional" ? e.scope : "", e.end ? `${ddmmyy(e.date)} a ${ddmmyy(e.end)}` : "", e.flag && !/validar|confirmar/i.test(e.flag) && e.flag !== "Nacional" ? e.flag : ""].filter(Boolean);
    const warn = e.flag && /validar|confirmar/i.test(e.flag) ? e.flag : "";
    const task = e.cat === "planejar" || e.cat === "divulgar";
    const done = state.done.has(e.key);
    return `<article class="ev">
      <h4 class="ev__t">${esc(e.title)}</h4>
      ${e.custom ? `<p class="ev__badge">Adicionada pelo time</p>` : e.edited ? `<p class="ev__badge">Editada neste navegador</p>` : ""}
      ${meta.length ? `<p class="ev__meta">${meta.map(esc).join(", ")}</p>` : ""}
      ${warn ? `<p class="ev__warn">${esc(warn)}</p>` : ""}
      ${e.note ? `<p class="ev__note">${esc(e.note)}</p>` : ""}
      ${deadlineInfo(e)}
      <div class="ev__actions">
        ${task ? `<label class="done-toggle"><input type="checkbox" data-done="${esc(e.key)}" ${done ? "checked" : ""}>${done ? "Feito" : "Marcar como feito"}</label>` : ""}
        ${e.cat !== "nota" ? `<button type="button" class="link-btn" data-ics="${esc(e.key)}">Baixar para a agenda</button>` : ""}
        <button type="button" class="link-btn" data-edit-ev="${esc(e.uid)}">Editar</button>
      </div>
      ${e.src && !e.custom ?`<p class="ev__src">Fonte: ${esc(e.src)}${e.fonte && e.fonte !== e.src ? `, ${esc(e.fonte)}` : ""}</p>` : ""}
    </article>`;
  }

  function renderDrawerBody() {
    const date = state.selected;
    const all = [...dayRanges(date, { all: true }), ...dayEvents(date, { all: true }).filter((e) => e.cat !== "nota")];
    const shown = all.filter(visible);
    const hidden = all.length - shown.length;
    const groups = {};
    shown.forEach((e) => (groups[e.cat] ||= []).push(e));
    const notes = state.notes[date] || [];
    $("#drawer-body").innerHTML = `
      ${shown.length ? ORDER.filter((c) => groups[c]).map((c) => `
        <section class="dgroup">
          <h3><i style="${swatch(c)}"></i>${CAT_NAME[c]}${groups[c].length > 1 ? ` (${groups[c].length})` : ""}</h3>
          ${groups[c].map(evCard).join("")}
        </section>`).join("") : `<p class="empty-note">Nenhuma data das camadas ativas neste dia. Adicione uma data ou registre uma anotação do time abaixo.</p>`}
      ${hidden ? `<p class="empty-note">${hidden} ${hidden > 1 ? "datas ocultas" : "data oculta"} pelas camadas ou pelo mercado escolhido.</p>` : ""}
      ${state.editingEvent === "novo"
        ? `<section class="dgroup"><h3>Nova data em ${ddmm(date)}</h3>${evForm({ date, cat: "comercial" })}</section>`
        : `<p class="drawer__row"><button type="button" class="btn btn--ghost btn--sm" data-new-ev>Adicionar data neste dia</button><button type="button" class="link-btn" data-copy-link>Copiar link deste dia</button></p>`}
      <section class="dgroup notes">
        <h3><i style="${swatch("nota")}"></i>Anotações do time</h3>
        ${notes.map((n) => state.editingNote === n.id
          ? `<form class="note-edit" data-note-form="${n.id}">
              <label for="note-edit-${n.id}" class="sr-only">Editar anotação</label>
              <textarea id="note-edit-${n.id}">${esc(n.text)}</textarea>
              <div class="row"><button type="button" class="btn btn--ghost btn--sm" data-cancel-note>Cancelar</button><button type="submit" class="btn btn--sm">Salvar anotação</button></div>
            </form>`
          : `<div class="note-item"><span>${esc(n.text)}</span><span class="note-item__acts"><button type="button" class="link-btn" data-edit-note="${n.id}">Editar</button><button type="button" class="link-btn" data-del-note="${n.id}">Excluir</button></span></div>`).join("")}
        <form id="note-form">
          <label for="note-text">Nova anotação para ${ddmm(date)}</label>
          <textarea id="note-text" placeholder="Ex.: Post no Instagram sobre o Arraiá do resort, responsável Ana"></textarea>
          <div class="row"><button type="submit" class="btn btn--sm">Salvar anotação</button></div>
        </form>
      </section>`;
  }

  // ------------------------------------------------------------------ camadas
  function renderLayers() {
    const counts = {};
    events.forEach((e) => { if (RANGE.includes(e.date.slice(0, 7))) counts[e.cat] = (counts[e.cat] || 0) + 1; });
    counts.nota = Object.values(state.notes).reduce((n, l) => n + l.length, 0);
    $("#layer-list").innerHTML = `<legend>O que aparece no calendário</legend>` + LAYERS.map((l) => `
      <label class="layer">
        <input type="checkbox" data-layer="${l.id}" ${state.layers.has(l.id) ? "checked" : ""}>
        <span class="layer__sw" style="${swatch(l.id)}"></span>
        <span class="layer__name">${l.name}${l.desc ? `<small>${l.desc}</small>` : ""}</span>
        <span class="layer__count">${counts[l.id] || 0}</span>
      </label>`).join("");
    $("#market-list").innerHTML = MARKETS.map((m) => `<button type="button" data-market="${m}" aria-pressed="${state.market === m}">${m}</button>`).join("");
  }

  // ------------------------------------------------------------------ .ics
  function icsFor(list) {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const escI = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Pratagy//Calendario de marketing 2027//PT", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Pratagy marketing 2027"];
    list.forEach((e, i) => {
      const s = e.date.replace(/-/g, "");
      const end = addDays(e.end || e.date, 1).replace(/-/g, "");
      lines.push("BEGIN:VEVENT", `UID:${s}-${i}-${norm(e.title).replace(/[^a-z0-9]/g, "").slice(0, 24)}@pratagy-mkt`, `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${s}`, `DTEND;VALUE=DATE:${end}`, `SUMMARY:${escI(e.title)}`,
        `DESCRIPTION:${escI([CAT_SHORT[e.cat], e.place, e.flag, e.note, e.src].filter(Boolean).join("\n"))}`,
        `CATEGORIES:${escI(CAT_SHORT[e.cat])}`, "TRANSP:TRANSPARENT", "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
  }
  function download(name, text, type = "text/calendar;charset=utf-8") {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  let toastT;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.classList.add("is-on");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("is-on"), 2600);
  }

  // ------------------------------------------------------------------ render geral
  function render() {
    $$(".views button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === state.view)));
    $$("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== state.view; });
    renderTide();
    if (state.view === "mes") { renderSide(); renderGrid(); }
    if (state.view === "ano") renderYear();
    if (state.view === "agenda") renderAgenda();
    if (state.view === "comercial") renderComercial();
    $("#prev").disabled = state.month === RANGE[0];
    $("#next").disabled = state.month === RANGE[RANGE.length - 1];
    syncEditing();
    persist();
  }
  const refreshAfterData = () => {
    if (!$("#drawer").hidden) renderDrawerBody();
    render();
  };

  function goMonth(k, view = "mes") {
    if (!RANGE.includes(k)) return;
    state.month = k; state.view = view;
    render();
  }
  function step(n) {
    const i = RANGE.indexOf(state.month) + n;
    if (i >= 0 && i < RANGE.length) goMonth(RANGE[i], state.view === "ano" || state.view === "comercial" ? state.view : "mes");
  }

  // ------------------------------------------------------------------ tema claro / escuro
  const themeBtn = $("#btn-theme");
  const themeMeta = $('meta[name="theme-color"]');
  const applyTheme = (t, save) => {
    document.documentElement.dataset.theme = t;
    const dark = t === "dark";
    themeBtn.setAttribute("aria-pressed", String(dark));
    themeBtn.setAttribute("aria-label", dark ? "Usar modo claro" : "Usar modo escuro");
    themeBtn.title = dark ? "Modo claro" : "Modo escuro";
    themeMeta.content = dark ? "#08182B" : "#004F9F";
    if (save) { try { localStorage.setItem("pratagy-cal-tema", t); } catch { /* sem armazenamento */ } }
  };
  applyTheme(document.documentElement.dataset.theme || "dark", false);
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next, true);
    toast(next === "dark" ? "Modo escuro ativado" : "Modo claro ativado");
  });

  // ------------------------------------------------------------------ eventos de UI
  $$("[data-bind]").forEach((el) => { el.textContent = el.dataset.bind === "planilha" ? "Consolidado Estratégico de Vendas 2027" : D[el.dataset.bind] || ""; });

  $(".views").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-view]"); if (!b) return;
    state.view = b.dataset.view; render();
    window.scrollTo({ top: 0 });
    $("#main").focus({ preventScroll: true });
  });
  $("#prev").addEventListener("click", () => step(-1));
  $("#next").addEventListener("click", () => step(1));
  $("#btn-today").addEventListener("click", () => {
    const k = inRange ? TODAY.slice(0, 7) : "2027-01";
    goMonth(k);
    if (inRange) setTimeout(() => { const c = $(`.day[data-date="${TODAY}"]`); if (c) c.focus(); }, 0);
  });

  let qT;
  $("#q").addEventListener("input", (ev) => {
    clearTimeout(qT);
    qT = setTimeout(() => { state.q = norm(ev.target.value.trim()); render(); }, 140);
  });
  $("#q").addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" && state.q && state.view !== "agenda") { state.view = "agenda"; render(); }
  });

  $("#btn-export").addEventListener("click", () => {
    const list = agendaList();
    const lo = state.showPast ? "2026-12-01" : TODAY;
    ranged.forEach((r) => { if (r.end >= lo && visible(r) && matchesQ(r) && !list.includes(r)) list.push(r); });
    if (!list.length) { toast("Nada para exportar com esses filtros"); return; }
    download("pratagy-marketing-2027.ics", icsFor(list));
    toast(`${list.length} datas exportadas para .ics`);
  });

  // camadas
  const layersEl = $("#layers"), layersBtn = $("#btn-layers");
  const setLayers = (open) => {
    layersEl.hidden = !open; layersBtn.setAttribute("aria-expanded", String(open));
    if (open) { renderLayers(); $("#layer-list input").focus(); } else layersBtn.focus();
  };
  layersBtn.addEventListener("click", () => setLayers(layersEl.hidden));
  layersEl.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-close-layers]")) { setLayers(false); return; }
    const mk = ev.target.closest("[data-market]");
    if (mk) { state.market = mk.dataset.market; renderLayers(); render(); toast(state.market === "Todos" ? "Mostrando todos os mercados" : `Mercado: ${state.market}`); }
  });
  layersEl.addEventListener("change", (ev) => {
    const id = ev.target.dataset.layer; if (!id) return;
    ev.target.checked ? state.layers.add(id) : state.layers.delete(id);
    render();
  });
  document.addEventListener("click", (ev) => {
    if (!layersEl.hidden && !ev.target.closest(".layers__panel") && !ev.target.closest("#btn-layers")) { layersEl.hidden = true; layersBtn.setAttribute("aria-expanded", "false"); }
  });

  // cliques delegados
  document.addEventListener("click", (ev) => {
    const tm = ev.target.closest(".tide__m");
    if (tm) { goMonth(tm.dataset.month, state.view === "ano" || state.view === "agenda" || state.view === "comercial" ? "mes" : state.view); return; }
    const mg = ev.target.closest("[data-month-go]");
    if (mg) { goMonth(mg.dataset.monthGo); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const day = ev.target.closest(".day[data-date]");
    if (day) { openDay(day.dataset.date); return; }
    const op = ev.target.closest("[data-open]");
    if (op) { openDay(op.dataset.open); return; }
    if (ev.target.closest("[data-close-drawer]")) { closeDay(); return; }
    const ics = ev.target.closest("[data-ics]");
    if (ics) {
      const e = [...events].find((x) => x.key === ics.dataset.ics);
      if (e) { download(`${norm(e.title).replace(/[^a-z0-9]+/g, "-")}.ics`, icsFor([e])); toast("Arquivo .ics baixado"); }
      return;
    }
    if (ev.target.closest("[data-copy-link]")) {
      const url = location.href;
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast("Link copiado"), () => toast(url));
      return;
    }
    const del = ev.target.closest("[data-del-note]");
    if (del) {
      const date = state.selected;
      state.notes[date] = (state.notes[date] || []).filter((n) => n.id !== del.dataset.delNote);
      if (!state.notes[date].length) delete state.notes[date];
      refreshAfterData(); toast("Anotação excluída");
      $("#note-text")?.focus();
    }
  });

  document.addEventListener("change", (ev) => {
    const k = ev.target.dataset && ev.target.dataset.done;
    if (k) {
      ev.target.checked ? state.done.add(k) : state.done.delete(k);
      toast(ev.target.checked ? "Prazo marcado como feito" : "Prazo reaberto");
      refreshAfterData();
    }
    if (ev.target.id === "show-past") { state.showPast = ev.target.checked; render(); }
  });

  document.addEventListener("submit", (ev) => {
    if (ev.target.id !== "note-form") return;
    ev.preventDefault();
    const text = $("#note-text").value.trim();
    if (!text) { $("#note-text").focus(); toast("Escreva a anotação antes de salvar"); return; }
    const date = state.selected;
    (state.notes[date] ||= []).push({ id: Date.now().toString(36), text });
    state.layers.add("nota");
    refreshAfterData(); toast("Anotação salva");
    $("#note-text").focus();
  });

  // ------------------------------------------------------------------ modo de edição
  const editBtn = $("#btn-edit"), editBar = $("#editbar");

  function syncEditing() {
    document.body.classList.toggle("is-editing", state.editing);
    editBtn.setAttribute("aria-pressed", String(state.editing));
    $("span", editBtn).textContent = state.editing ? "Concluir" : "Editar";
    editBar.hidden = !state.editing;
    const n = editCount();
    $("#edit-count").textContent = n ? `${n} ${n === 1 ? "alteração salva" : "alterações salvas"} neste navegador.` : "Nenhuma alteração ainda.";
    $("#btn-edits-reset").disabled = !n;
    $$("[data-edit]").forEach((el) => {
      el.classList.toggle("is-changed", el.dataset.edit in edits.fields);
      if (state.editing) {
        if (el.isContentEditable) return;
        try { el.contentEditable = "plaintext-only"; } catch { /* navegador sem plaintext-only */ }
        if (el.contentEditable !== "plaintext-only") el.contentEditable = "true";
        el.setAttribute("role", "textbox");
        el.setAttribute("aria-label", `Editar ${el.dataset.label}`);
        if (!el.hasAttribute("data-single")) el.setAttribute("aria-multiline", "true");
        el.spellcheck = true;
      } else if (el.hasAttribute("contenteditable")) {
        ["contenteditable", "role", "aria-label", "aria-multiline", "spellcheck"].forEach((a) => el.removeAttribute(a));
      }
    });
  }

  function setEditing(on) {
    if (document.activeElement && document.activeElement.isContentEditable) document.activeElement.blur();
    state.editing = on;
    render();
    toast(on ? "Modo de edição ativado" : "Edição concluída");
  }

  // texto da página: salva ao sair do campo
  function commitField(el) {
    const path = el.dataset.edit;
    const orig = getPath(ORIG, path);
    if (orig === undefined) return;
    const before = String(getPath(D, path) ?? "");
    let value = el.innerText.replace(/\u00a0/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    if (el.hasAttribute("data-single")) value = value.replace(/\s*\n\s*/g, " ");
    let restored = false;
    if (!value) { value = String(orig); restored = true; }
    el.textContent = value;
    if (value === before) { if (restored) toast("O campo não pode ficar vazio"); return; }
    if (value === String(orig)) delete edits.fields[path]; else edits.fields[path] = value;
    saveEdits(); applyFields(); syncEditing();
    toast(restored ? "Campo vazio: voltou ao texto original" : "Alteração salva");
  }

  // números do mês
  function commitNum(input) {
    const path = input.dataset.num;
    const n = NUMS.find((x) => path.endsWith(`.${x.f}`));
    const orig = getPath(ORIG, path);
    const raw = input.value.trim().replace(",", ".");
    let v = raw === "" ? orig : Number(raw);
    if (!Number.isFinite(v) || v < 0) { toast("Digite um número igual ou maior que zero"); input.value = n.toInput ? n.toInput(getPath(D, path)) : getPath(D, path); return; }
    if (raw !== "" && n.fromInput) v = n.fromInput(v);
    if (n.f === "ocupacao" && v > 1) { toast("A ocupação vai até 100%"); input.value = n.toInput(getPath(D, path)); return; }
    if (Math.abs(v - orig) < 1e-9) delete edits.fields[path]; else edits.fields[path] = v;
    saveEdits(); applyFields();
    toast(raw === "" ? `${n.label}: voltou ao valor da planilha` : `${n.label} atualizado`);
    // redesenha depois que o foco já foi para o próximo campo, e devolve o foco a ele
    setTimeout(() => {
      const a = document.activeElement;
      const sel = a && a.dataset && a.dataset.num ? `[data-num="${a.dataset.num}"]` : null;
      render();
      if (sel) { const el = $(sel); if (el) el.focus(); }
    }, 0);
  }

  // datas na gaveta
  const focusIn = (sel) => setTimeout(() => { const el = $(sel); if (el) el.focus(); }, 0);
  const coversSelected = (v) => v.date === state.selected || (v.end && v.date <= state.selected && v.end >= state.selected);
  function afterEventChange(v, msg, focusSel) {
    saveEdits(); buildEvents();
    state.editingEvent = null;
    if (v && !coversSelected(v)) {
      if (state.view === "mes" && !v.date.startsWith(state.month)) state.month = v.date.slice(0, 7);
      openDay(v.date); render();
      toast(`${msg}. A data agora está em ${ddmm(v.date)}.`);
    } else {
      refreshAfterData(); toast(msg);
    }
    focusIn(focusSel || "#drawer [data-close-drawer].icon-btn");
  }

  function submitEvForm(form) {
    const uid = form.dataset.evForm;
    const fd = new FormData(form);
    const v = Object.fromEntries(EV_FIELDS.map((f) => [f, String(fd.get(f) ?? "").trim()]));
    v.uf = v.uf.toUpperCase();
    // erro logo abaixo do campo, ligado a ele por aria-describedby
    $$(".f-error", form).forEach((x) => x.remove());
    $$("[aria-invalid]", form).forEach((x) => { x.removeAttribute("aria-invalid"); x.removeAttribute("aria-describedby"); });
    const fail = (msg, name) => {
      const field = form.elements[name]; if (!field) return;
      const p = Object.assign(document.createElement("p"), { className: "f-error", id: `${field.id}-erro`, textContent: msg });
      p.setAttribute("role", "alert");
      field.closest(".f-field").append(p);
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", p.id);
      field.focus();
    };
    if (!v.title) return fail("Escreva um título para a data.", "title");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date) || !RANGE.includes(v.date.slice(0, 7))) return fail("Escolha uma data entre dezembro de 2026 e dezembro de 2027.", "date");
    if (v.end && (v.end <= v.date || !RANGE.includes(v.end.slice(0, 7)))) return fail("O fim do período precisa vir depois da data de início, até dezembro de 2027.", "end");

    if (uid === "novo") {
      const id = `u${Date.now().toString(36)}`;
      edits.added.push({ id, ...v });
      state.layers.add(v.cat);
      return afterEventChange(v, "Data adicionada", `[data-edit-ev="${id}"]`);
    }
    const custom = edits.added.find((a) => a.id === uid);
    if (custom) Object.assign(custom, v);
    else {
      const b = baseByUid.get(uid); if (!b) return;
      const diff = {};
      EV_FIELDS.forEach((f) => { const o = f === "uf" && b.uf === "BR" ? "" : String(b[f] ?? ""); if (v[f] !== o) diff[f] = v[f]; });
      if (Object.keys(diff).length) edits.events[uid] = diff; else delete edits.events[uid];
    }
    afterEventChange(v, "Alterações salvas", `[data-edit-ev="${CSS.escape(uid)}"]`);
  }

  function deleteEvent(uid) {
    const e = events.find((x) => x.uid === uid); if (!e) return;
    const extra = e.custom ? "" : " Ela some apenas neste navegador; “Desfazer tudo”, no modo de edição, traz de volta.";
    if (!confirm(`Excluir “${e.title}” do calendário?${extra}`)) return;
    const i = edits.added.findIndex((a) => a.id === uid);
    if (i >= 0) edits.added.splice(i, 1); else edits.events[uid] = { deleted: true };
    afterEventChange(null, "Data excluída");
  }

  function restoreEvent(uid) {
    delete edits.events[uid];
    const b = baseByUid.get(uid);
    afterEventChange(b, "A data voltou ao original", `[data-edit-ev="${CSS.escape(uid)}"]`);
  }

  // exportar, importar e desfazer
  function exportEdits() {
    const payload = { app: "pratagy-calendario-2027", versao: 1, exportadoEm: new Date().toISOString(), edicoes: edits, anotacoes: state.notes, feitos: [...state.done] };
    download(`pratagy-calendario-edicoes-${TODAY}.json`, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
    toast("Arquivo de edições baixado");
  }
  function importEdits(file) {
    file.text().then((txt) => {
      let p; try { p = JSON.parse(txt); } catch { p = null; }
      if (!p || p.app !== "pratagy-calendario-2027") { toast("Esse arquivo não é um arquivo de edições do calendário"); return; }
      const incoming = cleanEdits(p.edicoes);
      const n = editCount();
      if (n && !confirm(`Trocar as ${n} alterações deste navegador pelas do arquivo? Anotações e prazos feitos do arquivo são somados aos daqui.`)) return;
      edits = incoming;
      if (p.anotacoes && typeof p.anotacoes === "object") {
        Object.entries(p.anotacoes).forEach(([date, list]) => {
          if (!Array.isArray(list)) return;
          const cur = (state.notes[date] ||= []);
          list.forEach((nt) => { if (nt && nt.id && nt.text && !cur.some((c) => c.id === nt.id)) cur.push({ id: String(nt.id), text: String(nt.text) }); });
          if (!cur.length) delete state.notes[date];
        });
      }
      if (Array.isArray(p.feitos)) p.feitos.forEach((k) => state.done.add(String(k)));
      saveEdits(); applyFields(); buildEvents(); refreshAfterData();
      toast(`${editCount()} alterações importadas`);
    });
  }
  function resetEdits() {
    const n = editCount(); if (!n) return;
    if (!confirm(`Desfazer as ${n} alterações e voltar aos dados da planilha? Anotações e prazos feitos continuam como estão.`)) return;
    edits = EMPTY_EDITS();
    saveEdits(); applyFields(); buildEvents(); refreshAfterData();
    toast("Alterações desfeitas");
  }

  editBtn.addEventListener("click", () => setEditing(!state.editing));
  $("#btn-edit-done").addEventListener("click", () => { setEditing(false); editBtn.focus(); });
  $("#btn-edits-export").addEventListener("click", exportEdits);
  $("#btn-edits-reset").addEventListener("click", resetEdits);
  $("#edits-file").addEventListener("change", (ev) => { const f = ev.target.files[0]; if (f) importEdits(f); ev.target.value = ""; });

  document.addEventListener("focusout", (ev) => {
    const el = ev.target.closest && ev.target.closest("[data-edit]");
    if (el && el.isContentEditable) commitField(el);
  });
  document.addEventListener("paste", (ev) => {
    const el = ev.target.closest && ev.target.closest("[data-edit]");
    if (!el || el.contentEditable !== "true") return;
    ev.preventDefault();
    document.execCommand("insertText", false, ev.clipboardData.getData("text/plain"));
  });
  document.addEventListener("change", (ev) => { if (ev.target.dataset && ev.target.dataset.num) commitNum(ev.target); });
  document.addEventListener("toggle", (ev) => {
    const d = ev.target;
    if (d.matches && d.matches(".mk-item")) { const i = Number(d.dataset.mk); d.open ? openMk.add(i) : openMk.delete(i); }
  }, true);

  document.addEventListener("click", (ev) => {
    const t = ev.target;
    const edt = t.closest("[data-edit-ev]");
    if (edt) { state.editingEvent = edt.dataset.editEv; state.editingNote = null; renderDrawerBody(); focusIn(".ev-form input[name=title]"); return; }
    if (t.closest("[data-new-ev]")) { state.editingEvent = "novo"; state.editingNote = null; renderDrawerBody(); focusIn(".ev-form input[name=title]"); return; }
    if (t.closest("[data-cancel-ev]")) {
      const was = state.editingEvent; state.editingEvent = null; renderDrawerBody();
      focusIn(was && was !== "novo" ? `[data-edit-ev="${CSS.escape(was)}"]` : "[data-new-ev]"); return;
    }
    const del = t.closest("[data-del-ev]");
    if (del) { deleteEvent(del.dataset.delEv); return; }
    const rs = t.closest("[data-restore-ev]");
    if (rs) { restoreEvent(rs.dataset.restoreEv); return; }
    const en = t.closest("[data-edit-note]");
    if (en) { state.editingNote = en.dataset.editNote; state.editingEvent = null; renderDrawerBody(); focusIn(".note-edit textarea"); return; }
    if (t.closest("[data-cancel-note]")) {
      const was = state.editingNote; state.editingNote = null; renderDrawerBody(); focusIn(`[data-edit-note="${was}"]`);
    }
  });

  document.addEventListener("submit", (ev) => {
    const f = ev.target;
    if (f.dataset.evForm) { ev.preventDefault(); submitEvForm(f); return; }
    if (f.dataset.noteForm) {
      ev.preventDefault();
      const text = $("textarea", f).value.trim();
      if (!text) { toast("A anotação não pode ficar vazia. Para apagar, use Excluir."); $("textarea", f).focus(); return; }
      const n = (state.notes[state.selected] || []).find((x) => x.id === f.dataset.noteForm);
      if (n) n.text = text;
      state.editingNote = null;
      refreshAfterData(); toast("Anotação salva");
      focusIn(`[data-edit-note="${f.dataset.noteForm}"]`);
    }
  });

  // teclado
  document.addEventListener("keydown", (ev) => {
    // texto editável: Enter confirma nos campos de uma linha (Ctrl+Enter nos demais), Esc desfaz
    const edEl = ev.target.closest && ev.target.closest("[data-edit]");
    if (edEl && edEl.isContentEditable) {
      if (ev.key === "Escape") { ev.preventDefault(); edEl.textContent = getPath(D, edEl.dataset.edit) ?? ""; edEl.blur(); }
      else if (ev.key === "Enter" && (edEl.hasAttribute("data-single") || ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); edEl.blur(); }
      return;
    }
    // Esc dentro de um formulário da gaveta cancela a edição em vez de fechar a gaveta
    if (ev.key === "Escape" && ev.target.closest && ev.target.closest(".ev-form, .note-edit")) {
      ev.preventDefault();
      $(ev.target.closest(".ev-form") ? "[data-cancel-ev]" : "[data-cancel-note]").click();
      return;
    }
    if (ev.key === "Escape" && state.editing && $("#drawer").hidden && layersEl.hidden) {
      setEditing(false); editBtn.focus(); return;
    }
    if (ev.key === "Escape") {
      if (!$("#drawer").hidden) { closeDay(); return; }
      if (!layersEl.hidden) { setLayers(false); return; }
    }
    if (!$("#drawer").hidden && ev.key === "Tab") {
      const f = $$("#drawer button, #drawer input, #drawer select, #drawer textarea").filter((x) => !x.disabled && x.offsetParent !== null);
      const first = f[0], last = f[f.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      return;
    }
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if (typing || !$("#drawer").hidden) return;
    // setas movem o foco entre dias na grade; PageUp/PageDown trocam o mês
    const cell = document.activeElement.closest && document.activeElement.closest(".day[data-date]");
    if (cell && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(ev.key)) {
      ev.preventDefault();
      const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key];
      const target = addDays(cell.dataset.date, delta);
      if (!target.startsWith(state.month)) { if (RANGE.includes(target.slice(0, 7))) { goMonth(target.slice(0, 7)); } else return; }
      const next = $(`.day[data-date="${target}"]`); if (next) next.focus();
      return;
    }
    const idle = document.activeElement === document.body || document.activeElement.id === "main";
    if (ev.key === "PageUp" || (ev.key === "ArrowLeft" && idle)) { if (state.view === "mes") { ev.preventDefault(); step(-1); } }
    if (ev.key === "PageDown" || (ev.key === "ArrowRight" && idle)) { if (state.view === "mes") { ev.preventDefault(); step(1); } }
  });

  let rT;
  addEventListener("resize", () => { clearTimeout(rT); rT = setTimeout(() => { if (state.view === "mes") renderGrid(); }, 150); });

  $("#show-past").checked = state.showPast;
  render();
  if (pendingDay) openDay(pendingDay);
  addEventListener("hashchange", () => {
    if (!readHash()) return;
    if (!$("#drawer").hidden && !pendingDay) { $("#drawer").hidden = true; document.body.style.overflow = ""; state.selected = null; }
    render();
    if (pendingDay) { const d = pendingDay; pendingDay = null; openDay(d); }
  });
  pendingDay = null;
})();
