# Little's Law — Interactive Simulator

> **WIP = Throughput × Cycle Time**

An interactive simulator that makes Little's Law tangible for coaching sessions, workshops, and executive conversations.

## Features

- **Real-time simulated pipeline** — items leave at the Throughput, and Cycle Time emerges from it; they turn red as they approach your target
- **Native time units** — input directly in days, weeks, or months (no mental conversion)
- **Equivalence display** — see the same throughput/cycle time in all other units
- **Bilingual** — full French/English toggle
- **Diagnosis first** — the top of the screen says whether your Target Cycle Time is met and how many items to remove from WIP. It opens with an example target to replace with yours
- **Visible delay** — expected and actual Cycle Time side by side, to show that a WIP change takes time to be felt
- **Coaching reference panel** — explains why Little's Law matters in practice

## Quick Start

```bash
npm install
npm run dev
```

Run the model tests with `npm test`.

## Deploy to Vercel

1. Import this repo in [vercel.com/new](https://vercel.com/new)
2. Framework preset: **Vite**
3. Deploy — done

No build settings to configure. Vercel auto-detects Vite.

## Stack

- React 18
- Vite 6
- Zero dependencies beyond React

---

**A [Collaboration Solved](https://collaborationsolved.com) tool by Pierre-Cyril Denant — 2026**
