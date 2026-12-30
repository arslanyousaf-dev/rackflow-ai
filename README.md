# 🗄️ RackFlow AI — Intelligent Warehouse Rack Management System

> **Every carton, in the right rack.** An AI-assisted rack management system for e-commerce warehouses: interactive rack map, rule-enforced putaway, a slot optimizer that explains itself, and a conversational warehouse assistant.

![RackFlow AI dashboard](assets/screenshot-dashboard.png)

**Built by [Arslan Yousaf](https://github.com/arslanyousaf-dev)** · BS Artificial Intelligence · December 2026
**Demo video:** [`assets/rackflow-ai-demo.mp4`](assets/rackflow-ai-demo.mp4) · **Project brief (PDF):** [`docs/RackFlow-AI-Project-Brief.pdf`](docs/RackFlow-AI-Project-Brief.pdf)

---

## Why I built this

I work at the intersection of AI products and e-commerce operations. In rack-based warehouses, putaway decisions are usually made from memory: fast-moving SKUs drift to top levels and far bays, heavy cartons get stored too high, fragile goods sit in forklift traffic, short-expiry stock gets buried behind newer receipts, and overloaded racks are discovered by accident.

RackFlow AI is my answer: a system that **sees the whole rack layout, enforces storage rules automatically, and recommends exactly where incoming stock should go — with reasoning staff can trust.**

The product was built against a client-style requirement brief ([`docs/client-requirements.md`](docs/client-requirements.md)) covering the problem, users, functional/non-functional requirements, slotting rules and acceptance criteria.

## Features

### 📊 Operations dashboard
Live KPIs (128 rack locations, occupancy %, SKUs stored, active alerts), occupancy-by-zone chart, location-health donut, recent stock movements and a needs-attention panel — all computed from one consistent state model.

### 🗄️ Interactive rack map
Zones A–D × 8 bays × 4 levels. Every location is a colour-coded cell — **empty / partial / full / overloaded / blocked** — with a fill bar. Click any cell to inspect SKU, cartons vs capacity, weight vs rack rating, velocity class and FIFO guidance.

![Interactive rack map](assets/screenshot-rackmap.png)

### ☰ Inventory management
Search by SKU, product or location code (`A-03-L2`); filter by zone and status (OK / low stock / expiring / overloaded). Add and move stock through forms that **validate before committing**:

- carton capacity and rack weight rating (L1 1,400 kg → L4 550 kg) are never exceeded
- heavy cartons (>15 kg) are banned above level 2
- fragile goods are banned from the top level
- blocked locations reject stock; one SKU per location, no mixing
- rejections explain themselves in plain language

### ✦ AI Slot Optimizer
Tell it what is arriving — SKU, cartons, weight, fragile flag, ABC pick velocity, expiry — and it scores **every legal location 0–100** on:

- **Golden zone** fit (A-velocity → levels 2–3 near dispatch; C-velocity → high and far)
- **Handling safety** (heavy low, fragile protected)
- **FIFO** (short-expiry stock stays at pick-face levels)
- **Consolidation** (same SKU, one pick face) and **cube efficiency** (snug fits)

It returns the top 3 locations with human-readable reasoning, and one click places the stock.

![AI Slot Optimizer](assets/screenshot-optimizer.png)

### 💬 Ask RackFlow AI
A conversational assistant with typing indicator and streamed answers:

- *"Where is SKU-1042?"* → every location, quantities, expiry, velocity
- *"Where should I place 40 fragile cartons of SKU-1042?"* → scored recommendation with reasoning
- *"Which racks are overloaded?"* / *"What is low on stock?"* / *"What expires soon?"* / *"How full is the warehouse?"*

It remembers the last SKU and carton count, so follow-ups work naturally.

![Ask RackFlow AI](assets/screenshot-assistant.png)

### ⚠ Alerts & reports
Overloaded racks, low stock, expiring-soon FIFO warnings, blocked locations and fragile-on-top alerts — generated from live state, cleared when fixed. One-click downloadable inventory & placement report, plus copy-to-clipboard summary.

### 📱 Responsive
Collapsible sidebar and adaptive layouts from desktop to phone.

![RackFlow AI on mobile](assets/screenshot-mobile.png)

## How to run

No build step, no API key, no network needed:

```bash
git clone https://github.com/arslanyousaf-dev/rackflow-ai
cd rackflow-ai
# open index.html in any modern browser, or serve it:
python3 -m http.server 8000
# then visit http://localhost:8000
```

Try this flow: open **Ask RackFlow AI** and type *"Where should I place 40 fragile cartons of SKU-1042?"* — then open the **AI Slot Optimizer**, run it, and place the stock. Watch the rack map, KPIs and alerts update.

## Architecture

```
index.html   Semantic app shell: sidebar, dashboard, rack map,
             inventory, optimizer, assistant, alerts
styles.css   SaaS design system (deep-navy shell, status colours)
app.js       State model + engines:
               buildWarehouse()      deterministic seeded demo data
               validatePlacement()   hard storage-rule enforcement
               recommendPlacement()  slot optimizer scoring engine
               answerQuestion()      assistant intent engine
               computeAlerts()       live alerts from state
docs/        Client requirements, project description, PDF brief
assets/      Screenshots + screen-recorded demo video
```

**Design decisions worth noting:**

- **One state model, many views.** Dashboard, map, inventory, alerts and assistant all read the same location state, so an add/move is reflected everywhere instantly — no stale numbers.
- **Deterministic seed.** The demo warehouse is generated with a seeded PRNG plus curated scenarios (an overloaded rack, expiring stock, blocked locations), so behaviour is reproducible for review, screenshots and video.
- **No dependencies.** Charts are hand-drawn on canvas; the app runs offline from static files.
- **Clean intelligence interfaces.** `recommendPlacement()` and `answerQuestion()` are transparent local rules engines designed to be swapped for an LLM API + real WMS without touching the UI.

## Honesty note

RackFlow AI is a portfolio product built to a client-style brief. The warehouse data is **seeded sample data, labelled "DEMO DATA" in the UI**; there is no live WMS connection and no claim of deployment, accuracy or measured business results. The software itself — validation rules, scoring engine, assistant, state management — is fully working, exactly as shown in the demo video.

## Roadmap

1. LLM integration for open-ended assistant questions grounded in live inventory
2. Barcode/QR scanning for putaway and picking confirmation
3. WMS/ERP API integration, multi-user roles, multi-warehouse support
4. Pick-path optimisation and periodic ABC re-slotting recommendations
5. Demand forecasting for replenishment and seasonal slotting

## Author

**Arslan Yousaf** — BS Artificial Intelligence. I build AI automation, chatbots and AI products for e-commerce and operations teams.
GitHub: [github.com/arslanyousaf-dev](https://github.com/arslanyousaf-dev)

---

*If you run a warehouse or build AI products for operations, I would love your feedback: what would make RackFlow AI genuinely useful on your floor?*
