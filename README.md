# KoinX — Tax Loss Harvesting (Frontend Assignment)

A responsive Tax Loss Harvesting interface built with **React + TypeScript + Vite**, using **mock APIs** for holdings and capital gains.

## Features

- **Pre Harvesting** and **After Harvesting** capital gains cards (Short-term / Long-term)
- **Real-time updates** to “After Harvesting” based on holdings selection
- **Select all / deselect all** with an indeterminate header state
- **“Amount to Sell”** column populates when a row is selected
- **Loader + error states** for mocked API calls
- **Mobile responsive layout** (cards stack; table scrolls horizontally)
- **View all / view less** for holdings

## Setup

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Mock API Data

- **Holdings**: `src/mocks/holdings.ts`
- **Capital gains**: `src/mocks/capitalGains.ts`
- **Fetch functions**: `src/api/koinx.ts`

## Business Logic (After Harvesting)

- Starts with the base values from the capital gains API.
- For each selected holding (separately for STCG/LTCG):
  - If gain \(>\) 0: add to **profits**
  - If gain \(<\) 0: add \(|gain|\) to **losses**
- Net = profits − losses; Realised/Effective = net(ST) + net(LT)
- Shows savings banner only when **pre-realised > post-realised**

## Assumptions

- All amounts are displayed in **INR** using `Intl.NumberFormat('en-IN')`.
- “Amount to Sell” is populated with the row’s `totalHolding` when selected (as required).
- The “How it works?” link is a non-functional placeholder (UI-only).

## Screenshots

Add screenshots here before submission (desktop + mobile).

# koinx
