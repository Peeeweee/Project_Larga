# Larga — Smart Travel Passport & Tamper-Proof Commute Logbook

> **Strava for everyday multi-modal commuting — with a cryptographic lie detector and Filipino commuter tools built in.**

**Larga** is a privacy-first Progressive Web App (PWA) built with **React 19, TypeScript, Vite 8, Tailwind CSS v4, Supabase, and Polygon/Viem** for everyday commuters who lose faded paper receipts, deal with fake or reused ticket screenshots, get overcharged, and never know how much they really spend on daily rides.

---

## Core Capabilities

### 1. 100% On-Device Ticket & Receipt Scanning (Zero Cloud AI / Zero API Keys)
- **Stage 1 (Instant Barcode Decoding):** Embedded local **`zxing-wasm`** + **IATA `bcbp`** decodes QR, PDF417, Aztec, and Code128 airline boarding passes and Operator-Signed QR tickets in milliseconds—offline.
- **Stage 2 (Dual-Pass Thermal OCR):** Embedded **`tesseract.js`** with grayscale contrast + **Otsu adaptive binarization** reads faded thermal bus, ferry, and rail stubs.
- **First-Use Anti-Reuse Check:** Immediately rejects second scans of already-boarded tickets against both the local SHA-256 ledger and `LargaRegistry.sol`.

### 2. Filipino Commuter Tools
- **"Tama ba singil?" LTFRB Fare Checker:** Cross-checks logged fares against LTFRB base + per-km fare guides (PUJ, Modern E-Jeep, Aircon Bus, Taxi, Urban Rail).
- **20% Student / Senior / PWD Discount Tracker:** Statutory discount profile, reminders, and total savings tracking.
- **Reimbursement-Ready PDF Reports:** Print-to-PDF liquidation sheets by date range with itemized fares and SHA-256 chain proofs for employers and schools.
- **Eco-Transit CO₂ Estimator & Live PHP Exchange Rates** (`PHP`, `USD`, `EUR`, `JPY` with offline fallback).
- **Open Transit Importer:** Supports standard **GTFS `routes.txt` CSV** and **Sakay.ph-style open JSON** feeds.

### 3. Engagement & Social (Privacy-First by Default)
- **Byahe Bingo (3×3 Weekly Punch-Card):** Auto-fills from verified trips with switchable **Paper / Kraft / Ink** themes, rotated rubber stamps, and live Bingo line strike-throughs.
- **Barkada Card Race, Commuter Streaks & 20-Ride Route Regular Titles.**
- **1-Tap "Usual Commute" Logger** & **Milestone Celebration Cards** when completing trips, cities, or Bingo squares.
- **Weekly Thermal-Receipt Share Card PNG** & **Spotify-Style Animated "Larga Wrapped"** year-in-review story.
- **Privacy Guardrails:** Live location OFF by default, delayed sharing until trips finish, **city-level coordinate rounding**, **Hidden Privacy Zones** (Home & School), and **hashes-only on-chain** (`bytes32`).

### 4. Hybrid Blockchain & Tamper-Evident Trust (Non-DeFi)
- **Automatic Zero-Cost SHA-256 Hash Chain:** Every ticket, city visit, and earned badge is sealed in a linked hash chain (`blockchain.ts`) with a full integrity auditor and safe **Tamper-Detection Simulator**.
- **Solidity Smart Contract (`contracts/LargaRegistry.sol`):** Gas-optimized Polygon Amoy / Polygon PoS contract with ticket lifecycle state machine, batch chain-head anchoring (`anchorChainHead`), trusted operator registry, and non-transferable **Soulbound NFTs** (`mintSoulboundBadge` & sponsored gasless `mintSoulboundBadgeFor`).
- **Standalone Public Proof Verifier (`?verify=`) & Public Passport (`?passport=`).**
- **Gasless Google Sign-In** via Supabase Auth + Postgres Cloud Sync with Row-Level Security (`supabase/schema.sql`), plus optional **EIP-6963** Web3 wallet connect (MetaMask, Coinbase, Rabby, Phantom, OKX, Trust).

---

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

### Testing & Production Build
```bash
npm test       # Runs Vitest unit tests (SHA-256 ledger, LTFRB, privacy, Bingo, BCBP/QR)
npm run build  # TypeScript check + code-split Vite production build
```

---

## Deployment Checklist

1. **Supabase Setup:** Run [supabase/schema.sql](./supabase/schema.sql) in your Supabase Dashboard → **SQL Editor** to enable `profiles`, `traveler_states`, `friendships`, `shared_trips`, and `trip_expenses` with Row-Level Security.
2. **GitHub Pages Secrets:** Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and (optionally) `VITE_LARGA_REGISTRY_ADDRESS` and `VITE_GASLESS_RELAYER_URL` in **Repository Settings → Secrets and variables → Actions**.
3. **Push to `main`:** `.github/workflows/deploy.yml` automatically runs `npm test`, builds the code-split production bundle, and deploys to GitHub Pages.
