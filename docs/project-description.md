# Project Description — RackFlow AI

**RackFlow AI — Intelligent Warehouse Rack Management System**
Built by **Arslan Yousaf**, BS Artificial Intelligence · December 2026

## What it is

RackFlow AI is a premium, offline-capable web application that manages a rack-based warehouse the way a good warehouse manager thinks: every location has a capacity, a weight rating and a purpose; every SKU has a velocity class and handling needs; and every putaway decision should respect safety rules *and* picking speed.

The demo warehouse models a Lahore e-commerce fulfilment centre: **4 zones (A–D) × 8 bays × 4 levels = 128 rack locations**, 18 realistic e-commerce SKUs (wireless earbuds to dumbbell sets), ABC velocity classification, fragile/heavy handling flags and expiry tracking — all seeded deterministically so the product behaves identically on every load.

## The problem it solves

In rack-based warehouses, putaway is usually decided by memory. Fast movers drift to top levels, heavy cartons creep too high, fragile stock sits in forklift lanes, short-expiry goods get buried, and overloaded racks are found by accident. RackFlow AI replaces guesswork with a visible rack map, enforced storage rules, and an optimizer that recommends — and explains — the right location for incoming stock.

## Key features

1. **Operations dashboard** — KPIs (locations, occupancy, SKUs, alerts), occupancy-by-zone chart, location-health donut, recent movements, needs-attention panel.
2. **Interactive rack map** — every location as a colour-coded cell (empty / partial / full / overloaded / blocked); click to inspect contents, capacity bars, weight rating and FIFO guidance.
3. **Inventory management** — search by SKU/product/location; filter by zone and status; location codes like `A-03-L2` throughout.
4. **Add / move stock with hard validation** — capacity, rack weight rating, heavy-above-level-2 ban, fragile-on-top ban, blocked locations and one-SKU-per-location are enforced before anything moves, with plain-language rejection reasons.
5. **AI Slot Optimizer** — enter SKU, cartons, weight, fragile flag, ABC velocity and expiry; it scores every legal location 0–100 on golden-zone fit, dispatch distance, handling safety, FIFO, consolidation and cube efficiency, then explains the top 3. One click places the stock.
6. **Ask RackFlow AI** — conversational assistant with typing indicator and streamed answers: "Where is SKU-1042?", "Where should I place 40 fragile cartons of SKU-1042?", "Which racks are overloaded?", "What expires soon?" It remembers context for follow-ups.
7. **Alerts engine** — overloaded racks, low stock, expiring-soon (FIFO), blocked locations and fragile-on-top warnings, generated from live state and cleared when fixed.
8. **Reports** — one-click downloadable inventory & placement report, plus copy-to-clipboard summary.

## How it was built

- **Front end:** semantic HTML5, modern CSS design system (deep-navy SaaS shell, status colour language shared with the rack map), vanilla JavaScript — no frameworks, no build step, works fully offline.
- **Charts:** hand-drawn canvas bar and donut charts, so there is no external dependency to break.
- **State:** a single location-state model drives the dashboard, map, inventory, alerts and assistant, so every view stays consistent after any add/move.
- **Intelligence layer:** the optimizer (`recommendPlacement()`) and assistant (`answerQuestion()`) are transparent local rules engines behind clean interfaces — deliberately designed so an LLM API, barcode/QR scanning and a real WMS can be connected later without rewriting the UI.

## Honesty by design

RackFlow AI is a portfolio product. The client brief in `docs/client-requirements.md` is written in real client-engagement format to demonstrate product discovery, and the warehouse data is seeded sample data, clearly labelled "DEMO DATA" in the UI. There is no live WMS connection and no claim of deployment, accuracy or measured results. What *is* real is the working software: the validation rules, scoring engine, assistant intents and state management all run exactly as shown in the demo video.

## Skills demonstrated

Generative AI product design · AI assistant / chatbot design · slotting & warehouse operations logic · JavaScript application architecture · responsive SaaS UI design · data visualisation · technical writing & product packaging.

## Roadmap

1. LLM integration for open-ended assistant questions, grounded in live inventory state.
2. Barcode/QR scanning for putaway and picking confirmation.
3. WMS/ERP API integration (orders, receipts, stock sync) and multi-user roles.
4. Pick-path optimisation and ABC re-slotting recommendations over time.
5. Demand-aware forecasting for replenishment and seasonal slotting.
