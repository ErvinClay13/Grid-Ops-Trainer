# Grid Ops Trainer

A scenario-based training tool for utility engineering fundamentals — built as a companion project to [Grid Toolkit](https://github.com/ErvinClay13/Grid-ToolKit).

**Live demo:** https://grid-ops-trainer.vercel.app

> Not affiliated with or endorsed by ComEd. Built as an independent portfolio project to demonstrate full-stack engineering applied to utility-industry problems.

## What this is

New utility engineers have to build intuition for real on-the-job math: prioritizing storm restoration, checking whether new load will overload a transformer, calculating voltage drop on a conductor run, and assessing solar interconnection impact. Grid Ops Trainer turns each of those into an interactive scenario — enter realistic inputs, get a computed result, then have it explained by an AI mentor and broken down step-by-step.

## Features

- **Storm Restoration Prioritization** — rank multiple damaged sites by customer impact and repair time, with critical facilities (hospitals, etc.) always prioritized first
- **Feeder/Transformer Load Check** — determine whether adding new load (like EV chargers) overloads existing equipment, accounting for load diversity
- **Voltage Drop Calculation** — check whether a conductor run stays within acceptable voltage drop limits for a given wire gauge and length
- **DER/Solar Interconnection Impact** — assess reverse power flow risk and fast-track screening eligibility for a proposed solar interconnection
- **Switching & Safety Tagging** — isolate a work zone in the right order, confirm clearance, and download the operating log
- **AI Coaching** — every result can be explained in plain language by Claude, acting as a senior engineer mentoring a new hire
- **Show the Math** — a step-by-step breakdown of the exact calculation behind every result, using the real numbers submitted

## Tech stack

- **Frontend:** React, Vite
- **Backend:** Node.js, Express
- **AI integration:** Anthropic Claude API (`@anthropic-ai/sdk`)
- **Deployment:** Render (backend), Vercel (frontend)

## Project structure

```
Grid Ops Trainer/
├── backend/
│   ├── server.js          # Express entry point
│   ├── logic/              # Pure math — no Express, fully reusable
│   ├── api/                 # Route handlers (thin — delegate to logic/)
│   └── lib/                 # Shared Anthropic API client
└── frontend/
    └── src/
        ├── scenarios/       # One component per scenario
        └── components/      # Shared UI (tooltips, readouts, math breakdown)
```

## Running locally

**Backend:**
```bash
cd backend
npm install
# create a .env file with: ANTHROPIC_API_KEY=your-key-here
npm start
```

Run the backend tests with `npm test`. They use a stand-in for Claude, so they cost nothing.

AI coaching is limited to 10 requests per visitor every 15 minutes and 200 a day in total. Change that with the `COACH_VISITOR_LIMIT` and `COACH_DAILY_LIMIT` environment variables.

**Frontend** (in a separate terminal):
```bash
cd frontend
npm install
npm run dev
```

The frontend expects the backend URL in `frontend/src/config.js` — currently the live Render server. Change it to `http://localhost:3002` to use your local backend, and change it back before you commit.

## Disclaimer

The engineering formulas used here (voltage drop limits, load planning margins, DER screening thresholds, etc.) are simplified for training and demonstration purposes. They are not a substitute for certified engineering calculations or official utility standards.