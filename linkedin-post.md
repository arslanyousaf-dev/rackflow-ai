# LinkedIn drafts — RackFlow AI

**Publishing rule (Arslan's instruction):** Post 1 (client requirement → product, skills, challenging task) first. Post 2 (demo video) 1.5–2 hours later — never back-to-back. Also add the project with PDF to LinkedIn Projects and Featured. Replace `https://github.com/arslanyousaf-dev/rackflow-ai` with the live repository URL before publishing.

---

## Post 1 — Client requirement → product (publish first)

🚀 From a client requirement to a working product — I built RackFlow AI, an intelligent warehouse rack management system.

📋 The requirement was clear, and it was not easy:
A warehouse team should be able to see every rack location at a glance, know instantly where any SKU is stored, and be told exactly where incoming stock should go — respecting rack weight ratings, fragile handling, expiry rotation and picking speed. No walking the aisles. No putaway by memory. No overloaded racks discovered by accident.

🗄️ So I built RackFlow AI. It manages 128 rack locations (zones A–D × bays × levels) with:
✅ An interactive rack map — empty, partial, full, overloaded and blocked locations, colour-coded
✅ Add/move stock with hard validation: capacity, weight rating, heavy-low and fragile rules enforced before anything moves
✅ An AI Slot Optimizer that scores every legal location and explains its recommendation
✅ "Ask RackFlow AI" chat — type "Where should I place 40 fragile cartons of SKU-1042?" and get a scored answer with reasoning
✅ Live alerts for overloaded racks, low stock, expiring stock (FIFO) and blocked locations
✅ One-click inventory & placement reports

🛠️ Skills I used to build this product:
Generative AI architecture · AI chatbots · JavaScript · HTML/CSS · Responsive Web Design · AI Product Design · Warehouse Operations Logic · Technical Writing

🧠 Honestly, this was a challenging task. Slotting is a constraint problem disguised as a UI: golden-zone picking speed fights cube efficiency, heavy-low safety fights consolidation, and FIFO fights both. Every recommendation has to be legal *and* explainable, because a warehouse team will not trust a black box with a 1,400 kg rack rating. The optimizer and assistant run on a transparent local rules engine behind clean interfaces, designed to connect to an LLM API, barcode scanning and a real WMS. Demo data is labelled as demo — no invented results.

📦 I packaged it like a real product: client-style requirements, a PDF project brief, screenshots, a screen-recorded demo video, and a full GitHub README.

Full project on GitHub: https://github.com/arslanyousaf-dev/rackflow-ai

📄 Project brief (PDF) is also in the Featured and Projects sections of my profile.

🎥 Demo video coming in my next post — watch me ask RackFlow AI where fragile stock should go, and see it answer live.

I'd love feedback from people in e-commerce operations, warehousing, or AI products. What would make this genuinely useful on your warehouse floor?

— Arslan Yousaf, BS Artificial Intelligence

#GenerativeAI #ArtificialIntelligence #WarehouseManagement #SupplyChain #Ecommerce #AIChatbot #Pakistan #BuildInPublic

---

## Post 2 — Demo video (publish 1.5–2 hours after Post 1)

🎥 RackFlow AI in action — watch a warehouse question get answered live.

In my previous post I shared how I built RackFlow AI from a client requirement. Here is the live demo 👇

I explore the interactive rack map, then type a real putaway question into Ask RackFlow AI: "Where should I place 40 fragile cartons of SKU-1042?" — and it streams back a scored recommendation: the exact rack location, why it wins (golden-zone level, near dispatch, protected mid level for fragile goods, consolidation with existing stock), and the runner-up. Then the AI Slot Optimizer places the stock in one click, and the map, KPIs and alerts update instantly.

🛡️ Safety rules are not suggestions. Heavy cartons cannot go above level 2. Fragile goods cannot go on the top level. Rack weight ratings and carton capacity are hard limits — the system rejects illegal placements and explains why, in plain language.

📄 Project brief (PDF) and full source code: https://github.com/arslanyousaf-dev/rackflow-ai

Next on my roadmap: LLM integration grounded in live inventory, barcode/QR scanning, WMS integration, and pick-path optimisation.

If you're hiring or collaborating in AI automation, chatbots, or AI product development — my inbox is open.

— Arslan Yousaf

#GenerativeAI #WarehouseManagement #ArtificialIntelligence #SupplyChain #Ecommerce #BuildInPublic #AIChatbot

---

## LinkedIn Projects section entry

**Title:** RackFlow AI — Intelligent Warehouse Rack Management System

**Description:** An AI-assisted rack management web app for e-commerce warehouses: 128 rack locations (zones A–D × bays × levels) on an interactive colour-coded rack map, inventory search/filtering, and add/move stock workflows with hard validation of carton capacity, rack weight ratings, heavy-low and fragile handling rules. Includes an AI Slot Optimizer that scores every legal location on golden-zone picking, dispatch distance, handling safety, FIFO expiry rotation, consolidation and cube efficiency — with explained recommendations and one-click placement — plus an "Ask RackFlow AI" conversational assistant (SKU lookup, placement advice, overload/low-stock/expiry questions with streamed answers), a live alerts engine, and downloadable inventory reports. Built with HTML, CSS and vanilla JavaScript; the optimizer and assistant run on a transparent local rules engine behind clean interfaces designed for LLM API, barcode/QR and WMS integration. Packaged with client-style requirements, a PDF project brief, screenshots and a demo video. Honest-by-design: seeded demo data is labelled and no deployment or results are claimed.

**Skills:** Generative AI · Artificial Intelligence · JavaScript · HTML/CSS · Responsive Web Design · AI Product Design · Prompt/LLM Architecture · Technical Writing

**Project URL:** https://github.com/arslanyousaf-dev/rackflow-ai

**Media:** docs/RackFlow-AI-Project-Brief.pdf + assets/rackflow-ai-demo.mp4 + screenshots

---

## Featured section description

🗄️ RackFlow AI — Intelligent Warehouse Rack Management System. Demo video, PDF project brief and full source code: https://github.com/arslanyousaf-dev/rackflow-ai
