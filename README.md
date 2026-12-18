# Balaji Enterprises — Cooking Contractor & Catering Software

Offline-first web application for managing **Cooking Contractor & Catering** operations in **English and ಕನ್ನಡ (Kannada)** with **₹ INR** Non-GST billing.

## Key Features
- **Cooking Hub (`Cooking Hub`)**:
  - **Vegetables & Items List**: Categorized catalog (`Vegetables`, `Groceries & Grains`, `Dairy & Paneer`, `Spices & Oil`, `Menu / Dishes`, `Labour & Equipment`) with daily rate quick-edit and Karnataka sample items.
  - **Client Selection & Quick Quote**: Tap `+ Add` / `- qty +` directly while meeting with clients, customize quantities/rates/event details, and click **Get Quotation** or **Submit & Bill**.
  - **Quotations & Event Estimator**: Event name, date, guest count (Pax), venue, per-plate calculation, and 1-click conversion from Quotation to Bill.
  - **Analytics**: Revenue, purchase & expense tracking, net profit, top items, upcoming events, and **Item Procurement, Spend & Stock Left**.
- **Owner PIN Lock**:
  - Protects **Expenses**, **Purchases**, **Cash Book**, **Reports**, and **Cooking Hub → Analytics** (plus Cost Rates & Est. Profit) behind a 4–6 digit Owner PIN (default `1234`, changeable in the top bar).
- **Bilingual UI**:
  - Instant **`English | ಕನ್ನಡ`** switcher in the top bar.

## Running Locally
```bash
npm install
npm run server   # Starts Express backend on http://localhost:47371
npx vite         # Starts Vite frontend on http://localhost:5173
```
