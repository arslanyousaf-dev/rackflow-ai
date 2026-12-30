# Client Requirements Brief — RackFlow AI

**Project:** RackFlow AI — Intelligent Warehouse Rack Management System
**Prepared by:** Arslan Yousaf, BS Artificial Intelligence
**Document type:** Client-style requirement brief (product discovery document)
**Version:** 1.0 — December 2026

> **Honesty note:** This brief is written in the format of a real client engagement to demonstrate professional product discovery. It describes a realistic warehouse problem and the requirements a fulfilment operator would give. RackFlow AI is a portfolio product built against this brief with seeded demo data; it is not presented as a paid client deployment, and no live warehouse data is used.

---

## 1. Background & problem

A growing e-commerce fulfilment warehouse stores thousands of cartons across pallet racking organised in zones, bays and levels. In practice, putaway decisions are made from memory and habit:

- Fast-moving SKUs end up on top levels and far bays, so every pick takes longer.
- Heavy cartons get stored too high, exceeding rack weight ratings — a safety and compliance risk.
- Fragile goods sit at floor level in forklift traffic, or on the top level where handling drops damage them.
- Short-expiry stock is buried behind newer receipts and expires on the shelf (broken FIFO).
- Nobody can answer "where is SKU-X?" or "where should this delivery go?" without walking the aisles.
- Overloaded, blocked and low-stock locations are discovered late, during picking.

The operator needs one system that **sees the whole rack layout, enforces storage rules automatically, and recommends the right location for incoming stock — with reasoning staff can trust.**

## 2. Target users

| User | Needs |
|---|---|
| Warehouse manager | Occupancy, alerts, health of every zone at a glance |
| Putaway / receiving staff | "Where does this delivery go?" answered in seconds, safely |
| Pickers | Exact location codes, FIFO order, fast movers in the golden zone |
| Inventory controller | Search by SKU, low-stock and expiry visibility, reports |
| Operations lead | Rules enforced consistently, not dependent on who is on shift |

## 3. Scope

### In scope (this build)
1. Operations dashboard with live KPIs and zone occupancy.
2. Interactive rack map (zones A–D × 8 bays × 4 levels = 128 locations) with colour-coded status.
3. Inventory search and filtering by SKU, product, zone and status.
4. Add / move stock workflows with hard validation of capacity, weight and handling rules.
5. AI slot optimizer that scores legal locations and explains its recommendation.
6. Conversational assistant ("Ask RackFlow AI") for location, placement and exception questions.
7. Alerts engine: overloaded, low stock, expiring soon, blocked, fragile-on-top.
8. Downloadable / copyable inventory & placement report.

### Out of scope (roadmap)
- Live WMS/ERP integration, barcode/QR scanning, user accounts & roles, multi-warehouse support, pick-path routing, demand forecasting. The architecture must allow these without a front-end rewrite.

## 4. Functional requirements

| ID | Requirement |
|---|---|
| FR-1 | Show total locations, occupancy %, SKUs stored and active alert count as dashboard KPIs. |
| FR-2 | Visualise occupancy per zone and location-health distribution (empty / partial / full / overloaded / blocked). |
| FR-3 | Rack map must render every location as a clickable cell coloured by status, grouped by zone, bay and level. |
| FR-4 | Clicking a location shows SKU, product, cartons vs capacity, weight vs rack rating, velocity class, expiry/FIFO guidance. |
| FR-5 | Inventory table searchable by SKU/product/location and filterable by zone and status (OK / low / expiring / overloaded). |
| FR-6 | Add-stock and move-stock forms validate before committing: blocked locations, carton capacity, rack weight rating, heavy-above-L2 ban, fragile-on-L4 ban, one-SKU-per-location. Invalid placements are rejected with a plain-language reason. |
| FR-7 | Successful add/move updates the map, KPIs, inventory, alerts and movement log immediately. |
| FR-8 | Slot optimizer accepts SKU, cartons, weight/carton, fragile flag, ABC velocity and expiry; returns the top 3 legal locations with a 0–100 match score and human-readable reasoning; one click places the stock. |
| FR-9 | Assistant answers natural questions: SKU location, placement advice, overloaded racks, low stock, expiry, occupancy, blocked locations; shows typing indicator and streamed answer; remembers the last SKU/carton count for follow-ups. |
| FR-10 | Alerts are generated from current state (not hard-coded) and clear when the underlying issue is fixed. |
| FR-11 | One-click report download (and copy-to-clipboard summary) covering occupancy, alerts and full inventory by location. |

## 5. Slotting rules (business logic)

1. **Golden zone:** A-velocity SKUs belong on levels 2–3 (waist-to-shoulder) in bays near dispatch; C-velocity bulk goes high and far.
2. **Heavy low:** cartons over 15 kg never above level 2; floor level preferred.
3. **Fragile protected:** fragile goods on protected mid levels — never the top level, avoid floor traffic.
4. **FIFO:** stock expiring within ~60 days stays at pick-face levels; expiring within 30 days is flagged for first-out picking.
5. **Hard limits:** carton capacity and rack weight rating (L1 1,400 kg → L4 550 kg) are never exceeded by the optimizer or manual placement.
6. **Consolidation:** prefer locations already holding the same SKU — one pick face, faster cycle counts.
7. **Cube efficiency:** prefer snug fits over scattering small quantities across large locations.

## 6. Non-functional requirements

- **Offline-first demo:** runs from static files with no API key and no network dependency.
- **Responsive:** usable on desktop, tablet and phone (collapsible sidebar, adaptive grids).
- **Performance:** instant interactions; charts drawn on canvas without heavy libraries.
- **Honesty:** demo/sample data clearly labelled in the UI; no invented accuracy or results claims.
- **Extensibility:** optimizer and assistant sit behind clean interfaces (`recommendPlacement()`, `answerQuestion()`) ready for an LLM API, barcode/QR input and a real WMS.
- **Accessibility:** labelled controls, keyboard-focusable map cells, status conveyed by text as well as colour.

## 7. Acceptance criteria

- [ ] Dashboard KPIs match the underlying location state after any add/move.
- [ ] Every rack location is reachable and inspectable from the map.
- [ ] Placing fragile stock on L4, heavy stock above L2, or stock beyond capacity/weight is rejected with a clear reason.
- [ ] Optimizer never recommends an illegal location and always explains its top pick.
- [ ] Assistant correctly answers SKU lookup and placement questions against live state.
- [ ] Fixing an overloaded location clears its alert.
- [ ] Report downloads and reflects current state.
- [ ] No JavaScript errors across dashboard, map, inventory, optimizer, assistant and alerts flows.

## 8. Assumptions

- Single warehouse, 4 zones × 8 bays × 4 levels; location codes follow `Zone-Bay-Level` (e.g. `A-03-L2`).
- One SKU per location; cartons are the unit of storage; ABC velocity classes are assigned per SKU.
- Demo data is seeded and deterministic so behaviour is reproducible for review.
