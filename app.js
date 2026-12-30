/* ============================================================
   RackFlow AI — Intelligent Warehouse Rack Management System
   ------------------------------------------------------------
   Built by Arslan Yousaf (BS Artificial Intelligence).

   Architecture note (honesty by design):
   This portfolio demo runs 100% offline with seeded sample data.
   The slot optimizer and the "Ask RackFlow AI" assistant run on
   a transparent local rules engine behind clean interfaces
   (recommendPlacement() / answerQuestion()), designed so the
   same UI can be connected to an LLM API, barcode/QR scanning
   and a real Warehouse Management System (WMS) without changes
   to the front end. No live warehouse data is used.
   ============================================================ */
"use strict";

/* ---------------- Seeded demo catalogue ----------------
   Realistic e-commerce SKUs. velocity = ABC pick class,
   fragile / kgPerCarton drive the slotting safety rules. */
const CATALOGUE = [
  { sku: "SKU-1042", product: "Wireless Earbuds",        velocity: "A", fragile: true,  kg: 3.5 },
  { sku: "SKU-2210", product: "Smart Watch Series 8",    velocity: "A", fragile: true,  kg: 4.2 },
  { sku: "SKU-3305", product: "Cotton T-Shirts (pack)",  velocity: "A", fragile: false, kg: 6.0 },
  { sku: "SKU-4118", product: "Stainless Steel Bottles", velocity: "B", fragile: false, kg: 9.5 },
  { sku: "SKU-5027", product: "LED Desk Lamps",          velocity: "B", fragile: true,  kg: 5.8 },
  { sku: "SKU-6130", product: "Dumbbell Set 20kg",       velocity: "C", fragile: false, kg: 21.0 },
  { sku: "SKU-7244", product: "Ceramic Dinner Sets",     velocity: "B", fragile: true,  kg: 8.4 },
  { sku: "SKU-8151", product: "Phone Cases Assorted",    velocity: "A", fragile: false, kg: 2.8 },
  { sku: "SKU-9063", product: "Whey Protein 2kg",        velocity: "B", fragile: false, kg: 11.0 },
  { sku: "SKU-1177", product: "Baby Diapers Jumbo",      velocity: "A", fragile: false, kg: 7.2 },
  { sku: "SKU-1289", product: "Glass Storage Jars",      velocity: "C", fragile: true,  kg: 6.6 },
  { sku: "SKU-1396", product: "Winter Jackets",          velocity: "C", fragile: false, kg: 8.9 },
  { sku: "SKU-1403", product: "Electric Kettles",        velocity: "B", fragile: true,  kg: 5.1 },
  { sku: "SKU-1510", product: "Yoga Mats",               velocity: "B", fragile: false, kg: 4.7 },
  { sku: "SKU-1628", product: "Rice Cookers 5L",         velocity: "C", fragile: true,  kg: 9.8 },
  { sku: "SKU-1735", product: "Sneakers Running",        velocity: "A", fragile: false, kg: 5.4 },
  { sku: "SKU-1842", product: "Organic Honey 500g",      velocity: "B", fragile: true,  kg: 7.7 },
  { sku: "SKU-1959", product: "Office Chairs (flatpack)",velocity: "C", fragile: false, kg: 18.5 },
];

const ZONES = ["A", "B", "C", "D"];
const BAYS = 8;            // bays per zone
const LEVELS = 4;          // L1 (floor) … L4 (top)
const LOW_STOCK = 12;      // cartons
const EXPIRY_SOON_DAYS = 30;

/* Deterministic PRNG so the demo warehouse is identical on
   every load — important for screenshots and the demo video. */
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261230);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

/* ---------------- Warehouse state ----------------
   locations: Map<code, Location>
   Location = { code, zone, bay, level, capCartons, capKg,
                blocked, contents|null }
   contents = { sku, product, cartons, kgPerCarton, velocity,
                fragile, expiryDays|null, receivedDaysAgo }   */
const locations = new Map();
const movements = [];

function buildWarehouse() {
  for (const zone of ZONES) {
    for (let bay = 1; bay <= BAYS; bay++) {
      for (let level = 1; level <= LEVELS; level++) {
        const code = `${zone}-${String(bay).padStart(2, "0")}-L${level}`;
        /* Lower levels carry heavier rack ratings. */
        const capKg = [1400, 1100, 800, 550][level - 1];
        const capCartons = 60 + Math.floor(rand() * 61); // 60–120
        locations.set(code, {
          code, zone, bay, level, capCartons, capKg,
          blocked: false, contents: null,
        });
      }
    }
  }

  /* Fill ~68% of locations with catalogue stock. */
  for (const loc of locations.values()) {
    if (rand() > 0.8) continue;
    const item = pick(CATALOGUE);
    /* Respect the heavy-low and fragile rules in the seed, mostly —
       a few violations remain so the alerts engine has real work. */
    if (item.kg > 15 && loc.level > 2 && rand() > 0.12) continue;
    if (item.fragile && loc.level === 4 && rand() > 0.18) continue;
    const fillRatio = 0.5 + rand() * 0.48;
    let cartons = Math.max(4, Math.round(loc.capCartons * fillRatio));
    /* A real warehouse mostly respects rack weight ratings;
       leave a small share of violations for the alerts engine. */
    if (rand() > 0.07) cartons = Math.min(cartons, Math.floor((loc.capKg * 0.94) / item.kg));
    cartons = Math.max(4, cartons);
    loc.contents = {
      sku: item.sku, product: item.product, cartons,
      kgPerCarton: item.kg, velocity: item.velocity, fragile: item.fragile,
      expiryDays: rand() > 0.55 ? 15 + Math.floor(rand() * 320) : null,
      receivedDaysAgo: 2 + Math.floor(rand() * 60),
    };
  }

  /* --- Curated scenarios so every feature has real data --- */
  const set = (code, contents) => { locations.get(code).contents = contents; };
  /* Hero SKU for the demo: fast-moving fragile earbuds. */
  locations.get("A-03-L2").capCartons = 110;
  locations.get("A-03-L3").capCartons = 100;
  set("A-03-L2", { sku: "SKU-1042", product: "Wireless Earbuds", cartons: 86, kgPerCarton: 3.5, velocity: "A", fragile: true, expiryDays: null, receivedDaysAgo: 6 });
  set("A-03-L3", { sku: "SKU-1042", product: "Wireless Earbuds", cartons: 41, kgPerCarton: 3.5, velocity: "A", fragile: true, expiryDays: null, receivedDaysAgo: 12 });
  /* Overloaded: weight rating exceeded (heavy stock too high). */
  set("C-06-L3", { sku: "SKU-6130", product: "Dumbbell Set 20kg", cartons: 48, kgPerCarton: 21, velocity: "C", fragile: false, expiryDays: null, receivedDaysAgo: 21 });
  set("B-05-L4", { sku: "SKU-1959", product: "Office Chairs (flatpack)", cartons: 38, kgPerCarton: 18.5, velocity: "C", fragile: false, expiryDays: null, receivedDaysAgo: 17 });
  /* Low stock + expiring soon (FIFO attention). */
  set("A-01-L2", { sku: "SKU-1842", product: "Organic Honey 500g", cartons: 8, kgPerCarton: 7.7, velocity: "B", fragile: true, expiryDays: 18, receivedDaysAgo: 44 });
  set("A-02-L1", { sku: "SKU-9063", product: "Whey Protein 2kg", cartons: 10, kgPerCarton: 11, velocity: "B", fragile: false, expiryDays: 24, receivedDaysAgo: 38 });
  set("D-07-L2", { sku: "SKU-1177", product: "Baby Diapers Jumbo", cartons: 9, kgPerCarton: 7.2, velocity: "A", fragile: false, expiryDays: 90, receivedDaysAgo: 9 });
  /* Blocked locations (maintenance / damaged upright). */
  locations.get("B-07-L1").blocked = true;
  locations.get("B-07-L1").contents = null;
  locations.get("D-02-L4").blocked = true;
  locations.get("D-02-L4").contents = null;
  /* A guaranteed empty golden-zone slot for the optimizer demo. */
  locations.get("A-04-L2").contents = null;
  locations.get("A-04-L3").contents = null;

  movements.push(
    { type: "in",   text: "<b>86 cartons</b> of SKU-1042 received into <b>A-03-L2</b>", when: "2h ago" },
    { type: "move", text: "SKU-7244 consolidated from <b>B-02-L3</b> to <b>B-02-L2</b>", when: "4h ago" },
    { type: "out",  text: "<b>120 units</b> of SKU-8151 picked for order #8841", when: "5h ago" },
    { type: "in",   text: "<b>40 cartons</b> of SKU-1735 received into <b>A-05-L2</b>", when: "Yesterday" },
    { type: "out",  text: "<b>64 units</b> of SKU-3305 picked for order #8790", when: "Yesterday" },
  );
}

/* ---------------- Derived state helpers ---------------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const fmt = (n) => n.toLocaleString("en-PK");

function usedKg(loc) { return loc.contents ? loc.contents.cartons * loc.contents.kgPerCarton : 0; }
function fillPct(loc) { return loc.contents ? Math.round((loc.contents.cartons / loc.capCartons) * 100) : 0; }
function isOverloaded(loc) {
  return !!loc.contents && (loc.contents.cartons > loc.capCartons || usedKg(loc) > loc.capKg);
}
function locStatus(loc) {
  if (loc.blocked) return "blocked";
  if (!loc.contents) return "empty";
  if (isOverloaded(loc)) return "overloaded";
  if (fillPct(loc) >= 92) return "full";
  return "partial";
}
function stockStatus(loc) {
  const c = loc.contents;
  if (!c) return null;
  if (isOverloaded(loc)) return "overloaded";
  if (c.expiryDays !== null && c.expiryDays <= EXPIRY_SOON_DAYS) return "expiring";
  if (c.cartons <= LOW_STOCK) return "low";
  return "ok";
}
function allStock() { return [...locations.values()].filter((l) => l.contents); }
function findSku(sku) {
  return allStock().filter((l) => l.contents.sku.toLowerCase() === sku.toLowerCase());
}
function warehouseStats() {
  const locs = [...locations.values()];
  const stocked = allStock();
  const totalCap = locs.reduce((s, l) => s + l.capCartons, 0);
  const usedCap = stocked.reduce((s, l) => s + l.contents.cartons, 0);
  return {
    totalLocations: locs.length,
    occupied: stocked.length,
    empty: locs.filter((l) => locStatus(l) === "empty").length,
    occupancyPct: Math.round((usedCap / totalCap) * 100),
    totalCartons: usedCap,
    distinctSkus: new Set(stocked.map((l) => l.contents.sku)).size,
    overloaded: locs.filter((l) => locStatus(l) === "overloaded").length,
    blocked: locs.filter((l) => l.blocked).length,
  };
}
function zoneOccupancy(zone) {
  const locs = [...locations.values()].filter((l) => l.zone === zone);
  const cap = locs.reduce((s, l) => s + l.capCartons, 0);
  const used = locs.reduce((s, l) => s + (l.contents ? l.contents.cartons : 0), 0);
  return Math.round((used / cap) * 100);
}

/* ---------------- Alerts engine ---------------- */
function computeAlerts() {
  const alerts = [];
  for (const loc of locations.values()) {
    const c = loc.contents;
    if (loc.blocked) {
      alerts.push({ sev: "low", icon: "🚧", title: `Location ${loc.code} is blocked`,
        body: "Marked unavailable (maintenance / damaged upright). Keep it out of putaway plans until cleared.",
        action: "View on map", loc: loc.code });
      continue;
    }
    if (!c) continue;
    if (isOverloaded(loc)) {
      alerts.push({ sev: "high", icon: "🔴", title: `${loc.code} is overloaded — ${c.sku}`,
        body: `${fmt(c.cartons)} cartons · ${fmt(Math.round(usedKg(loc)))} kg against a ${fmt(loc.capKg)} kg rack rating. Move part of this stock to a lower level.`,
        action: "Fix with optimizer", loc: loc.code });
    } else if (c.expiryDays !== null && c.expiryDays <= EXPIRY_SOON_DAYS) {
      alerts.push({ sev: "med", icon: "⏳", title: `${c.sku} expires in ${c.expiryDays} days (${loc.code})`,
        body: `${c.product} — ${c.cartons} cartons. Pick this location first (FIFO) before newer receipts.`,
        action: "View location", loc: loc.code });
    } else if (c.cartons <= LOW_STOCK) {
      alerts.push({ sev: "med", icon: "📉", title: `Low stock: ${c.sku} at ${loc.code}`,
        body: `Only ${c.cartons} cartons of ${c.product} remain. Consider replenishment or consolidation.`,
        action: "View location", loc: loc.code });
    }
    if (c.fragile && loc.level === 4) {
      alerts.push({ sev: "low", icon: "🍷", title: `Fragile stock on top level (${loc.code})`,
        body: `${c.sku} ${c.product} is fragile and stored at L4. A protected mid level reduces handling damage.`,
        action: "View location", loc: loc.code });
    }
  }
  const order = { high: 0, med: 1, low: 2 };
  return alerts.sort((a, b) => order[a.sev] - order[b.sev]);
}

/* ---------------- Toast ---------------- */
let toastTimer;
function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3600);
}

/* ============================================================
   Dashboard rendering
   ============================================================ */
function renderDashboard() {
  const s = warehouseStats();
  const alerts = computeAlerts();
  $("#alertBadge").textContent = alerts.length;

  $("#kpiGrid").innerHTML = `
    <div class="kpi"><div class="kpi-label">Rack locations</div>
      <div class="kpi-value">${s.totalLocations}</div>
      <div class="kpi-sub">${s.occupied} occupied · ${s.empty} empty · ${s.blocked} blocked</div></div>
    <div class="kpi"><div class="kpi-label">Warehouse occupancy</div>
      <div class="kpi-value">${s.occupancyPct}%</div>
      <div class="kpi-sub">${fmt(s.totalCartons)} cartons stored <b>· healthy range</b></div></div>
    <div class="kpi"><div class="kpi-label">SKUs stored</div>
      <div class="kpi-value">${s.distinctSkus}</div>
      <div class="kpi-sub">across zones A–D, ABC velocity classified</div></div>
    <div class="kpi alert-kpi"><div class="kpi-label">Active alerts</div>
      <div class="kpi-value">${alerts.length}</div>
      <div class="kpi-sub">${s.overloaded} overloaded location${s.overloaded === 1 ? "" : "s"} need action</div></div>`;

  drawZoneChart();
  drawHealthDonut(s);

  $("#zoneLegend").innerHTML = ZONES.map((z) =>
    `<span><b>Zone ${z}</b> · ${zoneOccupancy(z)}% full</span>`).join("");

  const counts = { empty: 0, partial: 0, full: 0, overloaded: 0, blocked: 0 };
  for (const loc of locations.values()) counts[locStatus(loc)]++;
  const labels = { empty: "Empty", partial: "Partially filled", full: "Full", overloaded: "Overloaded", blocked: "Blocked" };
  const colors = { empty: "#dbe4f3", partial: "#38bdf8", full: "#4f46e5", overloaded: "#dc2626", blocked: "#94a3b8" };
  $("#healthList").innerHTML = Object.keys(counts).map((k) =>
    `<li><i style="background:${colors[k]}"></i>${labels[k]} — <b>${counts[k]}</b></li>`).join("");

  const icons = { in: "↓", out: "↑", move: "⇄" };
  $("#movementList").innerHTML = movements.slice(0, 5).map((m) =>
    `<li><span class="mv-ico mv-${m.type}">${icons[m.type]}</span><span>${m.text}</span><time>${m.when}</time></li>`).join("");

  $("#miniAlerts").innerHTML = alerts.slice(0, 4).map((a) =>
    `<li><span class="mv-ico ${a.sev === "high" ? "mv-out" : "mv-move"}">${a.icon}</span>
     <span><b>${a.title}</b><br><span class="muted">${a.body}</span></span></li>`).join("")
    || `<li>No active alerts. 🎉</li>`;
}

/* Canvas bar chart — no external chart library (offline-safe). */
function drawZoneChart() {
  const canvas = $("#zoneChart");
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 520, h = 220;
  canvas.width = w * dpr; canvas.height = h * dpr;
  canvas.style.height = h + "px";
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const values = ZONES.map(zoneOccupancy);
  const barW = Math.min(84, (w - 80) / ZONES.length - 34);
  const base = h - 34, top = 26;
  ctx.strokeStyle = "#e2e8f4"; ctx.fillStyle = "#94a3b8";
  ctx.font = "11px system-ui"; ctx.textAlign = "right";
  [0, 25, 50, 75, 100].forEach((v) => {
    const y = base - (v / 100) * (base - top);
    ctx.beginPath(); ctx.moveTo(38, y); ctx.lineTo(w - 8, y); ctx.stroke();
    ctx.fillText(v + "%", 32, y + 4);
  });
  const grads = [["#818cf8", "#4f46e5"], ["#38bdf8", "#0284c7"], ["#2dd4bf", "#0d9488"], ["#fbbf24", "#d97706"]];
  values.forEach((v, i) => {
    const x = 58 + i * ((w - 70) / ZONES.length);
    const bh = (v / 100) * (base - top);
    const g = ctx.createLinearGradient(0, base - bh, 0, base);
    g.addColorStop(0, grads[i][0]); g.addColorStop(1, grads[i][1]);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(x, base - bh, barW, bh, [8, 8, 0, 0]); ctx.fill();
    ctx.fillStyle = "#16203a"; ctx.font = "bold 15px system-ui"; ctx.textAlign = "center";
    ctx.fillText(v + "%", x + barW / 2, base - bh - 9);
    ctx.fillStyle = "#64748f"; ctx.font = "600 12px system-ui";
    ctx.fillText("Zone " + ZONES[i], x + barW / 2, base + 20);
  });
}

function drawHealthDonut(stats) {
  const canvas = $("#healthDonut");
  const dpr = window.devicePixelRatio || 1;
  canvas.width = 190 * dpr; canvas.height = 190 * dpr;
  canvas.style.width = "190px"; canvas.style.height = "190px";
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const counts = { empty: 0, partial: 0, full: 0, overloaded: 0, blocked: 0 };
  for (const loc of locations.values()) counts[locStatus(loc)]++;
  const colors = { empty: "#dbe4f3", partial: "#38bdf8", full: "#4f46e5", overloaded: "#dc2626", blocked: "#94a3b8" };
  let angle = -Math.PI / 2;
  for (const k of Object.keys(counts)) {
    const sweep = (counts[k] / stats.totalLocations) * Math.PI * 2;
    ctx.beginPath();
    ctx.strokeStyle = colors[k]; ctx.lineWidth = 26;
    ctx.arc(95, 95, 74, angle, angle + Math.max(sweep - 0.02, 0));
    ctx.stroke();
    angle += sweep;
  }
  ctx.fillStyle = "#16203a"; ctx.textAlign = "center";
  ctx.font = "800 30px system-ui";
  ctx.fillText(stats.occupancyPct + "%", 95, 96);
  ctx.fillStyle = "#64748f"; ctx.font = "600 11px system-ui";
  ctx.fillText("OCCUPANCY", 95, 116);
}

/* ============================================================
   Rack map
   ============================================================ */
let activeZone = "A";
let selectedLoc = null;

function renderZoneTabs() {
  $("#zoneTabs").innerHTML = ZONES.map((z) =>
    `<button class="zone-tab ${z === activeZone ? "active" : ""}" data-zone="${z}" role="tab">Zone ${z} · ${zoneOccupancy(z)}%</button>`).join("");
  $$("#zoneTabs .zone-tab").forEach((btn) =>
    btn.addEventListener("click", () => { activeZone = btn.dataset.zone; renderRackMap(); }));
}

function renderRackMap() {
  renderZoneTabs();
  let html = `<div class="level-head"><span></span><span>Level 1 · floor</span><span>Level 2</span><span>Level 3</span><span>Level 4 · top</span></div>`;
  for (let bay = 1; bay <= BAYS; bay++) {
    html += `<div class="bay-row"><div class="bay-label">Bay ${String(bay).padStart(2, "0")}<span>${activeZone}-${String(bay).padStart(2, "0")}</span></div>`;
    for (let level = 1; level <= LEVELS; level++) {
      const loc = locations.get(`${activeZone}-${String(bay).padStart(2, "0")}-L${level}`);
      const st = locStatus(loc);
      const c = loc.contents;
      html += `<button class="cell ${st} ${selectedLoc === loc.code ? "selected" : ""}" data-loc="${loc.code}"
        aria-label="Location ${loc.code}, ${st}${c ? ", " + c.sku + ", " + c.cartons + " cartons" : ""}">
        <span class="loc">${loc.code}</span>
        <span class="cell-sku">${loc.blocked ? "🚧 Blocked" : c ? `${c.sku} · ${c.cartons} ctn` : "Empty"}</span>
        <span class="cell-fill"><i style="width:${Math.min(fillPct(loc), 100)}%"></i></span>
      </button>`;
    }
    html += `</div>`;
  }
  $("#rackMap").innerHTML = html;
  $$("#rackMap .cell").forEach((cell) =>
    cell.addEventListener("click", () => selectLocation(cell.dataset.loc)));
}

function selectLocation(code) {
  selectedLoc = code;
  const loc = locations.get(code);
  activeZone = loc.zone;
  renderRackMap();
  const c = loc.contents;
  const st = locStatus(loc);
  const pct = fillPct(loc);
  const kgPct = Math.round((usedKg(loc) / loc.capKg) * 100);

  let body;
  if (loc.blocked) {
    body = `<p>🚧 This location is <b>blocked</b> and excluded from putaway recommendations until maintenance clears it.</p>`;
  } else if (!c) {
    body = `<p>This location is <b>empty</b> and available for putaway — capacity <b>${loc.capCartons} cartons / ${fmt(loc.capKg)} kg</b>.
      ${loc.level >= 2 && loc.level <= 3 ? "It sits in the <b>golden zone</b> (levels 2–3), ideal for fast-moving SKUs." : ""}</p>
      <div class="form-actions"><button class="btn btn-primary" data-place-here="${loc.code}">+ Place stock here</button></div>`;
  } else {
    const fifo = c.expiryDays !== null
      ? (c.expiryDays <= EXPIRY_SOON_DAYS
          ? `⏳ Expires in <b>${c.expiryDays} days</b> — pick this location <b>first (FIFO)</b>.`
          : `Expires in ${c.expiryDays} days — normal FIFO rotation.`)
      : "No expiry date — standard rotation.";
    body = `
      <div class="detail-grid">
        <div class="dg"><span>SKU</span><strong>${c.sku}</strong></div>
        <div class="dg"><span>Product</span><strong>${c.product}</strong></div>
        <div class="dg"><span>Cartons</span><strong>${fmt(c.cartons)} / ${loc.capCartons}</strong></div>
        <div class="dg"><span>Weight</span><strong>${fmt(Math.round(usedKg(loc)))} / ${fmt(loc.capKg)} kg</strong></div>
        <div class="dg"><span>Velocity class</span><strong>${c.velocity} ${c.velocity === "A" ? "· fast mover" : c.velocity === "B" ? "· medium" : "· slow / bulk"}</strong></div>
        <div class="dg"><span>Received</span><strong>${c.receivedDaysAgo} days ago</strong></div>
      </div>
      <span class="muted">Carton capacity — ${pct}%</span>
      <div class="cap-bar ${pct > 100 ? "over" : ""}"><i style="width:${Math.min(pct, 100)}%"></i></div>
      <span class="muted">Rack weight rating — ${kgPct}%</span>
      <div class="cap-bar ${kgPct > 100 ? "over" : ""}"><i style="width:${Math.min(kgPct, 100)}%"></i></div>
      <p style="margin-top:12px">${fifo} ${c.fragile ? '<span class="tag tag-fragile">Fragile</span>' : ""}
      ${isOverloaded(loc) ? '<span class="tag tag-overloaded">Overloaded — move stock out</span>' : ""}</p>
      <div class="form-actions">
        <button class="btn btn-ghost" data-move-from="${loc.code}">⇄ Move stock from here</button>
        <button class="btn btn-ghost" data-ask-sku="${c.sku}">💬 Ask AI about ${c.sku}</button>
      </div>`;
  }

  $("#locationDetail").innerHTML = `
    <h3>📍 ${loc.code} <span class="tag tag-${st === "empty" || st === "partial" || st === "full" ? "ok" : st}">${st}</span></h3>
    <p class="muted">Zone ${loc.zone} · Bay ${String(loc.bay).padStart(2, "0")} · Level ${loc.level}${loc.level === 1 ? " (floor)" : loc.level === 4 ? " (top)" : " (golden zone)"}</p>
    ${body}`;

  const placeBtn = $("[data-place-here]");
  if (placeBtn) placeBtn.addEventListener("click", () => {
    switchView("inventory");
    $("#sfAction").value = "add"; syncStockForm();
    $("#sfTarget").value = placeBtn.dataset.placeHere;
    $("#stockFormCard").scrollIntoView({ behavior: "smooth" });
  });
  const moveBtn = $("[data-move-from]");
  if (moveBtn) moveBtn.addEventListener("click", () => {
    switchView("inventory");
    $("#sfAction").value = "move"; syncStockForm();
    $("#sfSource").value = moveBtn.dataset.moveFrom;
    $("#stockFormCard").scrollIntoView({ behavior: "smooth" });
  });
  const askBtn = $("[data-ask-sku]");
  if (askBtn) askBtn.addEventListener("click", () => {
    switchView("assistant");
    askQuestion(`Where is ${askBtn.dataset.askSku} and how much stock do we have?`);
  });
}

/* ============================================================
   Inventory table + search / filters
   ============================================================ */
function renderInventory() {
  const q = $("#invSearch").value.trim().toLowerCase();
  const zone = $("#invZone").value;
  const status = $("#invStatus").value;
  const rows = allStock()
    .filter((loc) => !zone || loc.zone === zone)
    .filter((loc) => !status || stockStatus(loc) === status)
    .filter((loc) => !q || loc.contents.sku.toLowerCase().includes(q)
      || loc.contents.product.toLowerCase().includes(q) || loc.code.toLowerCase().includes(q))
    .sort((a, b) => a.code.localeCompare(b.code));

  $("#inventoryCount").textContent =
    `Showing ${rows.length} stocked location${rows.length === 1 ? "" : "s"} · demo data`;
  $("#inventoryBody").innerHTML = rows.map((loc) => {
    const c = loc.contents, st = stockStatus(loc);
    return `<tr>
      <td><span class="loc-code">${loc.code}</span></td>
      <td><b>${c.sku}</b>${c.fragile ? ' <span class="tag tag-fragile">Fragile</span>' : ""}</td>
      <td>${c.product}</td>
      <td>${fmt(c.cartons)} <span class="muted">/ ${loc.capCartons}</span></td>
      <td>${fmt(Math.round(usedKg(loc)))} kg</td>
      <td><span class="tag tag-vel">${c.velocity}</span></td>
      <td>${c.expiryDays !== null ? c.expiryDays + " days" : "—"}</td>
      <td><span class="tag tag-${st}">${st === "ok" ? "OK" : st}</span></td>
      <td><button class="row-btn" data-view-loc="${loc.code}">View</button></td>
    </tr>`;
  }).join("") || `<tr><td colspan="9" class="muted">No stock matches those filters.</td></tr>`;

  $$("#inventoryBody [data-view-loc]").forEach((btn) =>
    btn.addEventListener("click", () => { switchView("rackmap"); selectLocation(btn.dataset.viewLoc); }));
}

/* ============================================================
   Add / move stock with hard validation
   Rules enforced before any state change:
   - target not blocked, carton capacity, rack weight rating
   - heavy cartons (>15 kg) never above level 2
   - fragile goods never on the top level (L4)
   - one SKU per location (no mixing)
   ============================================================ */
function validatePlacement({ sku, cartons, kgPerCarton, fragile }, target, ignoreCode = null) {
  const errors = [];
  if (!sku) errors.push("Enter a SKU.");
  if (!Number.isFinite(cartons) || cartons < 1) errors.push("Cartons must be at least 1.");
  if (!Number.isFinite(kgPerCarton) || kgPerCarton <= 0) errors.push("Weight per carton must be above 0 kg.");
  if (!target) { errors.push("Choose a target location."); return errors; }
  if (target.blocked) errors.push(`${target.code} is blocked and cannot receive stock.`);
  if (kgPerCarton > 15 && target.level > 2)
    errors.push(`Heavy cartons (${kgPerCarton} kg) cannot go above level 2 — ${target.code} is level ${target.level}. Choose L1 or L2.`);
  if (fragile && target.level === 4)
    errors.push(`Fragile goods are not allowed on the top level — ${target.code} is L4. Choose a protected mid level.`);
  const existing = target.contents && target.code !== ignoreCode ? target.contents : null;
  if (existing && existing.sku.toLowerCase() !== String(sku).toLowerCase())
    errors.push(`${target.code} already holds ${existing.sku}. One SKU per location — pick an empty location or the same SKU.`);
  const existingCartons = existing ? existing.cartons : 0;
  const existingKg = existing ? existing.cartons * existing.kgPerCarton : 0;
  if (existingCartons + cartons > target.capCartons)
    errors.push(`Capacity exceeded: ${target.code} holds ${target.capCartons} cartons, this would make ${existingCartons + cartons}.`);
  if (existingKg + cartons * kgPerCarton > target.capKg)
    errors.push(`Weight rating exceeded: ${target.code} is rated ${fmt(target.capKg)} kg, this would load ${fmt(Math.round(existingKg + cartons * kgPerCarton))} kg.`);
  return errors;
}

function refreshLocationOptions() {
  const stocked = allStock().sort((a, b) => a.code.localeCompare(b.code));
  $("#sfSource").innerHTML = stocked.map((l) =>
    `<option value="${l.code}">${l.code} — ${l.contents.sku} (${l.contents.cartons} ctn)</option>`).join("");
  const targets = [...locations.values()].sort((a, b) => a.code.localeCompare(b.code));
  $("#sfTarget").innerHTML = targets.map((l) => {
    const st = locStatus(l);
    return `<option value="${l.code}">${l.code} — ${st}${l.contents ? " · " + l.contents.sku : ""} (cap ${l.capCartons} ctn / ${fmt(l.capKg)} kg)</option>`;
  }).join("");
}

function syncStockForm() {
  const move = $("#sfAction").value === "move";
  $("#sfSourceWrap").hidden = !move;
  $("#sfSkuWrap").hidden = move;
  $("#sfProductWrap").hidden = move;
}

function handleStockSubmit(event) {
  event.preventDefault();
  const feedback = $("#sfFeedback");
  const action = $("#sfAction").value;
  const cartons = parseInt($("#sfCartons").value, 10);
  const target = locations.get($("#sfTarget").value);

  let sku, product, kgPerCarton, fragile, velocity = "B", expiryDays = null, source = null;
  if (action === "move") {
    source = locations.get($("#sfSource").value);
    if (!source || !source.contents) {
      feedback.className = "form-feedback err";
      feedback.textContent = "⚠ Choose a source location that holds stock.";
      return;
    }
    if (source.code === target.code) {
      feedback.className = "form-feedback err";
      feedback.textContent = "⚠ Source and target are the same location.";
      return;
    }
    if (cartons > source.contents.cartons) {
      feedback.className = "form-feedback err";
      feedback.textContent = `⚠ ${source.code} only holds ${source.contents.cartons} cartons — cannot move ${cartons}.`;
      return;
    }
    ({ sku, product, kgPerCarton, fragile, velocity, expiryDays } = source.contents);
  } else {
    sku = $("#sfSku").value.trim().toUpperCase();
    product = $("#sfProduct").value.trim() || sku;
    kgPerCarton = parseFloat($("#sfWeight").value);
    fragile = $("#sfFragile").checked;
    const known = CATALOGUE.find((i) => i.sku === sku);
    if (known) { velocity = known.velocity; }
  }

  const errors = validatePlacement({ sku, cartons, kgPerCarton, fragile }, target);
  if (errors.length) {
    feedback.className = "form-feedback err";
    feedback.innerHTML = "⚠ " + errors.join("<br>⚠ ");
    return;
  }

  /* Commit the change and refresh every dependent view. */
  if (target.contents) target.contents.cartons += cartons;
  else target.contents = { sku, product, cartons, kgPerCarton, velocity, fragile, expiryDays, receivedDaysAgo: 0 };
  if (source) {
    source.contents.cartons -= cartons;
    if (source.contents.cartons <= 0) source.contents = null;
  }
  movements.unshift({
    type: action === "move" ? "move" : "in",
    text: action === "move"
      ? `<b>${cartons} cartons</b> of ${sku} moved <b>${source.code}</b> → <b>${target.code}</b>`
      : `<b>${cartons} cartons</b> of ${sku} received into <b>${target.code}</b>`,
    when: "Just now",
  });
  feedback.className = "form-feedback ok";
  feedback.textContent = `✅ Done — ${cartons} cartons of ${sku} ${action === "move" ? "moved to" : "placed in"} ${target.code}. Map, KPIs and alerts updated.`;
  toast(`✅ ${sku} → ${target.code} (${cartons} cartons)`);
  refreshAll();
}

/* ============================================================
   AI Slot Optimizer — transparent scoring engine
   Scores every legal location 0–100 and explains itself.
   This is the clean interface an LLM/WMS integration would
   sit behind: recommendPlacement(input) -> ranked locations.
   ============================================================ */
function recommendPlacement({ sku, cartons, kgPerCarton, fragile, velocity, expiryDays }) {
  const results = [];
  for (const loc of locations.values()) {
    if (loc.blocked) continue;
    const errors = validatePlacement({ sku, cartons, kgPerCarton, fragile }, loc);
    if (errors.length) continue;

    let score = 50;
    const reasons = [];
    const sameSku = loc.contents && loc.contents.sku.toLowerCase() === String(sku).toLowerCase();
    const empty = !loc.contents;

    if (sameSku) { score += 18; reasons.push(`Consolidates with existing ${sku} stock already in ${loc.code} — one pick face, faster counts.`); }
    else if (empty) { score += 8; reasons.push("Empty location — clean putaway, no mixing risk."); }

    /* Golden zone by velocity class. */
    if (velocity === "A") {
      if (loc.level === 2 || loc.level === 3) { score += 16; reasons.push(`Level ${loc.level} is the golden zone — waist-to-shoulder height for fast A-velocity picking.`); }
      else if (loc.level === 1) { score += 4; reasons.push("Floor level is workable for A-velocity, but bending slows every pick."); }
      else { score -= 14; reasons.push("Top level is slow and tiring for a fast-moving A SKU."); }
      if (loc.bay <= 3) { score += 8; reasons.push(`Bay ${String(loc.bay).padStart(2, "0")} is close to dispatch — shorter travel on every order.`); }
      else if (loc.bay >= 7) { score -= 6; reasons.push("Far bay adds travel time to a high-frequency pick."); }
    } else if (velocity === "B") {
      if (loc.level === 2 || loc.level === 3) { score += 9; reasons.push(`Level ${loc.level} suits medium B-velocity picking.`); }
      if (loc.bay >= 4 && loc.bay <= 6) { score += 4; reasons.push("Mid-aisle bay balances travel for B-velocity stock."); }
    } else {
      if (loc.level >= 3) { score += 10; reasons.push("Upper level is right for slow C-velocity bulk — saves prime space below."); }
      if (loc.bay >= 6) { score += 5; reasons.push("Far bay is fine for slow movers and keeps dispatch lanes clear."); }
      if (loc.level === 2) { score -= 6; reasons.push("Golden-zone level is wasted on slow C-velocity stock."); }
    }

    /* Handling safety. */
    if (kgPerCarton > 15) {
      if (loc.level === 1) { score += 14; reasons.push(`Heavy cartons (${kgPerCarton} kg) belong at floor level — safest lift, strongest rating (${fmt(loc.capKg)} kg).`); }
      else { score += 4; reasons.push("Level 2 is the highest legal level for this weight."); }
    }
    if (fragile) {
      if (loc.level === 2 || loc.level === 3) { score += 11; reasons.push("Protected mid level for fragile goods — no top-level drops, no forklift traffic at floor level."); }
      else if (loc.level === 1) { score -= 5; reasons.push("Floor level exposes fragile cartons to pallet-jack traffic."); }
    }

    /* FIFO / expiry. */
    if (expiryDays !== null && expiryDays !== undefined && expiryDays !== "" && Number(expiryDays) <= 60) {
      if (loc.level <= 2) { score += 9; reasons.push(`Short expiry (${expiryDays} days) stays at pick-face level for FIFO first-out rotation.`); }
      else { score -= 7; reasons.push("Short-expiry stock high up risks being forgotten past its date."); }
    }

    /* Space efficiency: prefer a snug fit over scattering. */
    const afterPct = ((loc.contents ? loc.contents.cartons : 0) + cartons) / loc.capCartons;
    if (afterPct >= 0.7 && afterPct <= 0.95) { score += 7; reasons.push(`Snug fit — location ends ${Math.round(afterPct * 100)}% full, little wasted cube.`); }
    else if (afterPct < 0.3) { score -= 4; reasons.push(`Only ${Math.round(afterPct * 100)}% full after placement — cube is under-used.`); }

    /* Zone specialisation (demo warehouse layout). */
    const zoneFit = { A: "A", B: "B", C: "C" }[velocity];
    if (loc.zone === zoneFit) { score += 5; reasons.push(`Zone ${loc.zone} is the ${velocity}-velocity zone in this layout.`); }

    results.push({ loc, score: Math.max(5, Math.min(99, Math.round(score))), reasons: reasons.slice(0, 4) });
  }
  return results.sort((a, b) => b.score - a.score);
}

function handleOptimizer(event) {
  event.preventDefault();
  const input = {
    sku: $("#optSku").value.trim().toUpperCase() || "SKU-NEW",
    product: $("#optProduct").value.trim(),
    cartons: parseInt($("#optCartons").value, 10),
    kgPerCarton: parseFloat($("#optWeight").value),
    velocity: $("#optVelocity").value,
    fragile: $("#optFragile").checked,
    expiryDays: $("#optExpiry").value === "" ? null : parseInt($("#optExpiry").value, 10),
  };
  if (!Number.isFinite(input.cartons) || input.cartons < 1 || !Number.isFinite(input.kgPerCarton) || input.kgPerCarton <= 0) {
    $("#optMeta").textContent = "Enter valid cartons and weight first.";
    return;
  }
  const ranked = recommendPlacement(input);
  $("#optMeta").textContent = ranked.length
    ? `Scored ${ranked.length} legal locations for ${input.cartons} cartons of ${input.sku}.`
    : "No legal location found.";
  if (!ranked.length) {
    $("#optResults").innerHTML = `<p>⚠ No location can legally take ${input.cartons} cartons at ${input.kgPerCarton} kg each
      ${input.fragile ? "(fragile rules applied)" : ""}. Split the shipment or free up space first.</p>`;
    return;
  }
  $("#optResults").innerHTML = ranked.slice(0, 3).map((r, i) => `
    <div class="rec-card ${i === 0 ? "best" : ""}">
      <div class="rec-head">
        <span class="rec-loc">${i === 0 ? "🏆 " : ""}${r.loc.code}</span>
        <span class="tag ${i === 0 ? "tag-ok" : "tag-vel"}">${i === 0 ? "Best match" : "Alternative " + i}</span>
        <span class="muted">Zone ${r.loc.zone} · Bay ${String(r.loc.bay).padStart(2, "0")} · Level ${r.loc.level}</span>
        <div class="rec-score"><strong>${r.score}</strong><span>Match score</span></div>
      </div>
      <div class="score-bar" style="margin-top:12px"><i style="width:${r.score}%"></i></div>
      <ul class="rec-reasons">${r.reasons.map((x) => `<li>${x}</li>`).join("")}</ul>
      <button class="btn ${i === 0 ? "btn-primary" : "btn-ghost"}" data-place-rec="${r.loc.code}">
        Place ${input.cartons} cartons in ${r.loc.code}</button>
    </div>`).join("");

  $$("#optResults [data-place-rec]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const target = locations.get(btn.dataset.placeRec);
      const errors = validatePlacement(input, target);
      if (errors.length) { toast("⚠ " + errors[0]); return; }
      if (target.contents) target.contents.cartons += input.cartons;
      else target.contents = {
        sku: input.sku, product: input.product || input.sku, cartons: input.cartons,
        kgPerCarton: input.kgPerCarton, velocity: input.velocity, fragile: input.fragile,
        expiryDays: input.expiryDays, receivedDaysAgo: 0,
      };
      movements.unshift({ type: "in", text: `<b>${input.cartons} cartons</b> of ${input.sku} placed in <b>${target.code}</b> (optimizer)`, when: "Just now" });
      toast(`✅ ${input.cartons} cartons of ${input.sku} placed in ${target.code}`);
      refreshAll();
      switchView("rackmap");
      selectLocation(target.code);
    }));
}

/* ============================================================
   Ask RackFlow AI — conversational assistant
   Local intent engine behind answerQuestion(): SKU lookup,
   placement advice (reuses the optimizer), low stock,
   overloads, expiry, occupancy, and follow-up context.
   Designed to be swapped for an LLM API later.
   ============================================================ */
const chatContext = { lastSku: null, lastCartons: null };

function answerQuestion(raw) {
  const q = raw.toLowerCase();
  const skuMatch = raw.toUpperCase().match(/SKU-\d{3,5}/);
  const sku = skuMatch ? skuMatch[0] : chatContext.lastSku;
  const cartonsMatch = q.match(/(\d+)\s*(cartons?|boxes?|ctn)/);
  const cartons = cartonsMatch ? parseInt(cartonsMatch[1], 10) : (chatContext.lastCartons || 40);
  if (skuMatch) chatContext.lastSku = skuMatch[0];
  if (cartonsMatch) chatContext.lastCartons = cartons;

  /* Placement advice */
  if (/(place|put|store|slot|where should|best (place|location|rack))/.test(q) && (cartonsMatch || skuMatch || /fragile|heavy/.test(q))) {
    const known = CATALOGUE.find((i) => i.sku === sku);
    const input = {
      sku: sku || "SKU-NEW",
      cartons,
      kgPerCarton: /heavy/.test(q) ? 18 : known ? known.kg : 5,
      fragile: /fragile/.test(q) || (known ? known.fragile : false),
      velocity: known ? known.velocity : "B",
      expiryDays: null,
    };
    const ranked = recommendPlacement(input);
    if (!ranked.length)
      return `I checked every location, but none can legally take ${cartons} cartons of ${input.sku} right now with the safety rules applied. Try splitting the shipment, or free up a golden-zone location first.`;
    const best = ranked[0], alt = ranked[1];
    return `Place the ${cartons} cartons of ${input.sku}${input.fragile ? " (fragile)" : ""} in ${best.loc.code} — match score ${best.score}/100.\n\nWhy: ${best.reasons.join(" ")}\n\n${alt ? `Runner-up: ${alt.loc.code} (score ${alt.score}). ` : ""}Open the AI Slot Optimizer tab and I will place it for you in one click, or ask me about another SKU.`;
  }

  /* SKU location lookup */
  if (skuMatch || (/(where|location|find|stock|how much|how many)/.test(q) && sku)) {
    const found = findSku(sku);
    if (!found.length)
      return `I cannot find ${sku} anywhere in zones A–D. It may not have been received yet, or the SKU code is different — try searching the Inventory tab.`;
    const total = found.reduce((s, l) => s + l.contents.cartons, 0);
    const lines = found.map((l) =>
      `• ${l.code} — ${l.contents.cartons} cartons (${fmt(Math.round(usedKg(l)))} kg)${l.contents.expiryDays !== null ? `, expires in ${l.contents.expiryDays} days` : ""}`).join("\n");
    const c = found[0].contents;
    return `${sku} — ${c.product} is stored in ${found.length} location${found.length === 1 ? "" : "s"}, ${fmt(total)} cartons in total:\n\n${lines}\n\nVelocity class ${c.velocity}${c.fragile ? ", fragile handling" : ""}. ${total <= LOW_STOCK ? "⚠ That is low — consider replenishing." : "Stock level looks healthy."}`;
  }

  if (/overload/.test(q)) {
    const over = [...locations.values()].filter(isOverloaded);
    if (!over.length) return "Good news — no rack location is overloaded right now. Every location is inside its carton and weight limits. ✅";
    return `⚠ ${over.length} location${over.length === 1 ? " is" : "s are"} overloaded:\n\n` +
      over.map((l) => `• ${l.code} — ${l.contents.sku} ${l.contents.product}: ${fmt(Math.round(usedKg(l)))} kg on a ${fmt(l.capKg)} kg rating`).join("\n") +
      `\n\nMove part of that stock to a lower level — the optimizer can pick the safest target.`;
  }

  if (/low stock|running low|replenish/.test(q)) {
    const low = allStock().filter((l) => l.contents.cartons <= LOW_STOCK)
      .sort((a, b) => a.contents.cartons - b.contents.cartons);
    if (!low.length) return "Nothing is low on stock right now — every stocked location is above the reorder threshold. ✅";
    return `📉 ${low.length} location${low.length === 1 ? " is" : "s are"} at or below ${LOW_STOCK} cartons:\n\n` +
      low.slice(0, 8).map((l) => `• ${l.contents.sku} ${l.contents.product} — ${l.contents.cartons} cartons at ${l.code}`).join("\n") +
      (low.length > 8 ? `\n…and ${low.length - 8} more in the Alerts tab.` : "");
  }

  if (/expir/.test(q)) {
    const exp = allStock().filter((l) => l.contents.expiryDays !== null && l.contents.expiryDays <= EXPIRY_SOON_DAYS)
      .sort((a, b) => a.contents.expiryDays - b.contents.expiryDays);
    if (!exp.length) return `Nothing expires within the next ${EXPIRY_SOON_DAYS} days. FIFO rotation is in good shape. ✅`;
    return `⏳ Expiring within ${EXPIRY_SOON_DAYS} days — pick these first (FIFO):\n\n` +
      exp.map((l) => `• ${l.contents.sku} ${l.contents.product} — ${l.contents.cartons} cartons at ${l.code}, ${l.contents.expiryDays} days left`).join("\n");
  }

  if (/occupancy|how full|capacity|empty/.test(q)) {
    const s = warehouseStats();
    return `The warehouse is ${s.occupancyPct}% full — ${fmt(s.totalCartons)} cartons across ${s.occupied} of ${s.totalLocations} locations (${s.empty} empty, ${s.blocked} blocked).\n\nBy zone: ${ZONES.map((z) => `Zone ${z} ${zoneOccupancy(z)}%`).join(" · ")}.`;
  }

  if (/blocked/.test(q)) {
    const blocked = [...locations.values()].filter((l) => l.blocked);
    return blocked.length
      ? `🚧 ${blocked.length} locations are blocked and excluded from putaway: ${blocked.map((l) => l.code).join(", ")}.`
      : "No locations are blocked right now. ✅";
  }

  if (/^(hi|hello|salam|assalam|hey)\b/.test(q))
    return "Hello! I am RackFlow AI, your warehouse assistant. Ask me where a SKU lives, where to place incoming cartons, or what needs attention — for example: “Where should I place 40 fragile cartons of SKU-1042?”";

  if (/who (made|built|created)|developer|author/.test(q))
    return "RackFlow AI was designed and built by Arslan Yousaf, BS Artificial Intelligence — combining AI product design with real e-commerce warehouse operations experience.";

  return "I can help with warehouse questions like:\n• “Where is SKU-1042?”\n• “Where should I place 40 fragile cartons of SKU-1042?”\n• “Which racks are overloaded?”\n• “What is low on stock?” / “What expires soon?”\n• “How full is the warehouse?”\n\nTry one of those, or tap a suggestion below.";
}

function addMessage(text, who) {
  const log = $("#chatLog");
  const div = document.createElement("div");
  div.className = `msg ${who}`;
  div.innerHTML = `<span class="msg-name">${who === "user" ? "You" : "RackFlow AI"}</span><span class="msg-text"></span>`;
  div.querySelector(".msg-text").textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
  return div;
}

/* Typing indicator, then word-by-word streaming like a real
   LLM chat — this is what the demo video records. */
function askQuestion(text) {
  const question = (text || "").trim();
  if (!question) return;
  addMessage(question, "user");
  $("#chatInput").value = "";
  const log = $("#chatLog");
  const typing = document.createElement("div");
  typing.className = "msg bot";
  typing.innerHTML = `<span class="msg-name">RackFlow AI</span><span class="typing"><i></i><i></i><i></i></span>`;
  log.appendChild(typing);
  log.scrollTop = log.scrollHeight;

  const answer = answerQuestion(question);
  setTimeout(() => {
    typing.remove();
    const bubble = addMessage("", "bot");
    const target = bubble.querySelector(".msg-text");
    const words = answer.split(/(\s+)/);
    let i = 0;
    const timer = setInterval(() => {
      target.textContent += words.slice(i, i + 3).join("");
      i += 3;
      log.scrollTop = log.scrollHeight;
      if (i >= words.length) clearInterval(timer);
    }, 24);
  }, 950);
}

/* ============================================================
   Alerts view + reports
   ============================================================ */
function renderAlerts() {
  const alerts = computeAlerts();
  $("#alertsList").innerHTML = alerts.length ? alerts.map((a) => `
    <div class="alert-item sev-${a.sev}">
      <div class="alert-ico">${a.icon}</div>
      <div><h4>${a.title}</h4><p>${a.body}</p></div>
      <button class="btn btn-ghost" data-alert-loc="${a.loc}">${a.action}</button>
    </div>`).join("")
    : `<p>🎉 No active alerts — the warehouse is in good shape.</p>`;
  $$("#alertsList [data-alert-loc]").forEach((btn) =>
    btn.addEventListener("click", () => { switchView("rackmap"); selectLocation(btn.dataset.alertLoc); }));
}

function buildReport() {
  const s = warehouseStats();
  const alerts = computeAlerts();
  const lines = [
    "RACKFLOW AI — WAREHOUSE INVENTORY & PLACEMENT REPORT",
    `Generated: ${new Date().toLocaleString("en-PK")} · Demo data (seeded sample warehouse)`,
    "=".repeat(64),
    `Locations: ${s.totalLocations} (${s.occupied} occupied, ${s.empty} empty, ${s.blocked} blocked)`,
    `Occupancy: ${s.occupancyPct}% · Cartons stored: ${fmt(s.totalCartons)} · SKUs: ${s.distinctSkus}`,
    `Zone occupancy: ${ZONES.map((z) => `${z} ${zoneOccupancy(z)}%`).join(" · ")}`,
    "",
    "ACTIVE ALERTS (" + alerts.length + ")",
    ...alerts.map((a) => `- [${a.sev.toUpperCase()}] ${a.title} — ${a.body}`),
    "",
    "INVENTORY BY LOCATION",
    ...allStock().sort((a, b) => a.code.localeCompare(b.code)).map((l) => {
      const c = l.contents;
      return `${l.code}  ${c.sku}  ${c.product}  ${c.cartons} ctn  ${Math.round(usedKg(l))} kg  vel ${c.velocity}${c.fragile ? "  FRAGILE" : ""}${c.expiryDays !== null ? `  expires ${c.expiryDays}d` : ""}  [${stockStatus(l)}]`;
    }),
    "",
    "Built by Arslan Yousaf — RackFlow AI portfolio demo. Sample data only; no live WMS connected.",
  ];
  return lines.join("\n");
}

function downloadReport() {
  const blob = new Blob([buildReport()], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "RackFlow-AI-Inventory-Report.txt";
  a.click();
  URL.revokeObjectURL(url);
  toast("⬇ Inventory report downloaded");
}

/* ============================================================
   Navigation + wiring
   ============================================================ */
const VIEW_META = {
  dashboard: ["Operations Dashboard", "Lahore Fulfilment Centre · Zones A–D · Live demo snapshot"],
  rackmap: ["Rack Map", "128 locations · click any cell to inspect"],
  inventory: ["Inventory", "Search, filter, add and move stock with validation"],
  optimizer: ["AI Slot Optimizer", "Scored placement recommendations with reasoning"],
  assistant: ["Ask RackFlow AI", "Conversational warehouse assistant"],
  alerts: ["Alerts", "Overloads, low stock, expiry and blocked locations"],
};

function switchView(name) {
  $$(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${name}`));
  $$(".nav-item").forEach((n) => n.classList.toggle("active", n.dataset.view === name));
  $("#viewTitle").textContent = VIEW_META[name][0];
  $("#viewSubtitle").textContent = VIEW_META[name][1];
  $("#sidebar").classList.remove("open");
  if (name === "dashboard") renderDashboard(); /* redraw canvas at correct size */
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function refreshAll() {
  renderDashboard();
  renderRackMap();
  renderInventory();
  renderAlerts();
  refreshLocationOptions();
  if (selectedLoc) selectLocation(selectedLoc);
}

function init() {
  buildWarehouse();

  $$(".nav-item").forEach((n) => n.addEventListener("click", () => switchView(n.dataset.view)));
  $$("[data-goto]").forEach((b) => b.addEventListener("click", () => switchView(b.dataset.goto)));
  $("#menuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
  $("#reportBtn").addEventListener("click", downloadReport);
  $("#quickAddBtn").addEventListener("click", () => {
    switchView("inventory");
    $("#stockFormCard").scrollIntoView({ behavior: "smooth" });
  });
  $("#copyReportBtn").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(buildReport()); toast("⧉ Report summary copied"); }
    catch { toast("Copy failed — use the Report download instead"); }
  });

  $("#globalSearch").addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    switchView("inventory");
    $("#invSearch").value = e.target.value;
    renderInventory();
  });
  ["invSearch", "invZone", "invStatus"].forEach((id) =>
    $("#" + id).addEventListener("input", renderInventory));

  $("#sfAction").addEventListener("change", syncStockForm);
  $("#stockForm").addEventListener("submit", handleStockSubmit);
  $("#sfSuggest").addEventListener("click", () => {
    const sku = $("#sfSku").value.trim().toUpperCase() || "SKU-1042";
    const ranked = recommendPlacement({
      sku,
      cartons: parseInt($("#sfCartons").value, 10) || 20,
      kgPerCarton: parseFloat($("#sfWeight").value) || 5,
      fragile: $("#sfFragile").checked,
      velocity: (CATALOGUE.find((i) => i.sku === sku) || {}).velocity || "B",
      expiryDays: null,
    });
    if (ranked.length) {
      $("#sfTarget").value = ranked[0].loc.code;
      const fb = $("#sfFeedback");
      fb.className = "form-feedback ok";
      fb.textContent = `✦ Optimizer suggests ${ranked[0].loc.code} (score ${ranked[0].score}) — ${ranked[0].reasons[0]}`;
    } else toast("⚠ No legal location for those inputs");
  });

  $("#optForm").addEventListener("submit", handleOptimizer);
  $("#chatForm").addEventListener("submit", (e) => { e.preventDefault(); askQuestion($("#chatInput").value); });
  $$("#chatSuggestions button").forEach((b) =>
    b.addEventListener("click", () => askQuestion(b.textContent)));

  refreshAll();
  selectLocation("A-03-L2");

  addMessage("Assalam-o-Alaikum! I am RackFlow AI. Ask me where a SKU is stored, where incoming cartons should go, or what needs attention in the warehouse today.", "bot");

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(renderDashboard, 180);
  });
}

document.addEventListener("DOMContentLoaded", init);
