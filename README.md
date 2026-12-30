# CloudWise

## 1. Project Overview

- **Project Name:** CloudWise
- **Student Name:** Deval Singh
- **Roll Number:** `2500320100435`
- **Problem Statement:** Cloud Hackathon 2026 — Problem 2
- **Summary:** Cloud service-model advisor, INR cost estimator, elasticity simulator, and break-even planner for startups.

---

## 2. System Parameters

All system parameters, pricing constants, and recommender thresholds are centralized in one single source-of-truth file:

**Exact Path:** `src/config/cloudwise.config.ts`

### Core System Parameters
| Parameter | Value | Description |
| :--- | :--- | :--- |
| `TARGET_UTILISATION` | `0.70` (70%) | Target load ceiling per running instance |
| `MIN_INSTANCES` | `1` | Minimum active instances maintained every hour |
| `SCALE_UP_DELAY_HOURS` | `1` hour | Newly added instances serve traffic starting next hour |
| `HOURS_PER_MONTH` | `720` hours | Standard 30-day billing month (`30 × 24`) |
| `ON_PREM_AMORTIZATION_MONTHS` | `36` months | Hardware CapEx amortization & break-even window |

### ABES Cloud Rate Card (INR ₹)
| Resource | Rate | Capacity / Notes |
| :--- | :--- | :--- |
| IaaS VM Small (2 vCPU, 4 GB) | ₹4 / hour | 100 req/s |
| IaaS VM Medium (4 vCPU, 8 GB) | ₹8 / hour | 200 req/s |
| IaaS VM Large (8 vCPU, 16 GB) | ₹16 / hour | 400 req/s |
| Reserved IaaS (any size) | 40% off | Charged for all 720 hrs/month, same capacity |
| PaaS App Instance | ₹6 / hour | 150 req/s, scales 1 instance at a time |
| SaaS Subscription | ₹150 / user / month | Unlimited request capacity |
| On-Premise Server (= VM Large) | ₹2,40,000 one-time + ₹3,000/mo | Amortized over 36 months, 400 req/s |
| Storage | ₹2 / GB-month | Applied across hosting options |
| Data Transfer Out | ₹5 / GB | Outbound egress bandwidth |

---

## 3. Technical Architecture

```text
[ Placeholder: Insert Architecture Diagram Image Here ]
  e.g. ![CloudWise Architecture](./docs/architecture-diagram.png)
```

| Layer | Technology | Where It Runs | Service Model & Rationale |
| :--- | :--- | :--- | :--- |
| **Frontend UI & Charts** | Next.js 15 (App Router, TypeScript), Tailwind CSS, Recharts, jsPDF | Browser + Serverless Edge/Node runtime | **PaaS / Serverless** — automatic scaling, zero server patching, instant static asset delivery |
| **Backend API** | Next.js Route Handlers (`GET /health`, `POST /api/estimate`, `GET/POST /api/scenarios`, `GET /api/scenarios/[id]`, `POST /api/parse-workload`), Zod | Serverless Node.js runtime | **PaaS (Stateless Functions)** — zero state in memory or local disk; scales out horizontally per request |
| **Database** | PostgreSQL with Prisma ORM | Managed PostgreSQL (Neon / Supabase free tier) | **DBaaS / PaaS** — managed backups, SSL connections, zero VM administration |
| **AI Workload Parser (Optional)** | Hugging Face Inference API (`Qwen/Qwen2.5-7B-Instruct`) | External HTTPS API via `HUGGINGFACE_API_KEY` | **SaaS / Serverless Inference** — zero GPU hosting required; gracefully falls back when unset |

---

## 4. Proof of Zero Cost

- **Next.js / React / Tailwind CSS / Recharts / Prisma / Zod / jsPDF:** Open-source libraries (₹0).
- **Local Development:** Runs locally on Node.js (`npm run dev`) with no paid software (₹0).
- **Database Target (Neon or Supabase):** Free-tier PostgreSQL plan (₹0, no credit card required).
- **AI Auto-Fill Target (Hugging Face):** Free-tier inference token (`HUGGINGFACE_API_KEY`, optional, ₹0).
- **Hosting Target (if deployed later):** Vercel Hobby / free tier (₹0, no card entered).
- **Confirmation:** No credit/debit card was entered and no paid plan was activated during development. All work for this submission stays strictly local.

---

## 5. Scaling to 800 Users

If all **800 students** open CloudWise simultaneously:
1. **What happens:**
   - The `POST /api/estimate` endpoint is pure CPU math (no DB calls), so stateless serverless instances absorb concurrent estimation requests with low latency.
   - Concurrent clicks on **Save & Share Scenario** or opening `/scenarios` hit PostgreSQL simultaneously.
2. **What fails first:**
   - The **free-tier PostgreSQL connection limit** (typically 20–60 direct connections) saturates first under sudden concurrent writes/reads, causing `PrismaClientInitializationError` or connection timeouts (`503`).
   - Secondarily, unpooled free-tier Hugging Face inference API calls hit rate limits (`429`).
3. **How serverless & elasticity handle it:**
   - Compute layer remains **completely stateless** (no sessions, files, or caches in server RAM/disk), allowing the platform to spawn parallel serverless containers instantly and scale back to zero when idle.
   - Database resilience comes from using a **connection pooler** (Neon pooler / Supabase PgBouncer via `?pgbouncer=true`) and singleton `PrismaClient` reuse (`src/lib/prisma.ts`) to prevent exhausting connections during bursts.
   - Graceful degradation on `/api/parse-workload` keeps the core estimator usable even if the AI rate limit is exceeded.

---

## 6. Setup and API

### Local Setup Steps
```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Edit .env.local with your PostgreSQL DATABASE_URL (and optional HUGGINGFACE_API_KEY)

# 3. Generate Prisma client and push schema to PostgreSQL
npx prisma generate
npx prisma db push

# 4. Run development server
npm run dev
# App runs at http://localhost:3000
```

### Environment Variables (from `.env.example`)
| Variable | Purpose |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string (SSL enabled) for Prisma |
| `STUDENT_ROLL_NO` | Roll number returned by `/health` (`2500320100435`) |
| `PROBLEM_NUMBER` | Hackathon problem number returned by `/health` (`2`) |
| `GIT_COMMIT_SHA` | Current commit SHA returned by `/health` (`local-dev` locally) |
| `HUGGINGFACE_API_KEY` | Optional Hugging Face token for plain-English AI auto-fill |

### API Endpoints

#### `GET /health` (rewritten to `GET /api/health`)
Returns service identity and build metadata.
```json
{
  "roll_no": "2500320100435",
  "problem": 2,
  "commit": "local-dev"
}
```

#### `POST /api/estimate`
Validates workload inputs via Zod and returns the architecture recommendation, monthly cost breakdown (including Mixed Plan optimization and 36-month break-even analysis), and 24-hour elasticity simulation.

**Request Example:**
```json
{
  "users": 1200,
  "trafficCurve": [15,10,8,8,12,25,65,180,460,520,440,380,320,410,480,390,260,180,140,190,240,160,80,30],
  "storageGb": 600,
  "dataOutGb": 450,
  "osControlNeeded": true,
  "dataOnCampus": true,
  "vmSize": "medium"
}
```

**Response Example (abbreviated):**
```json
{
  "recommendation": {
    "serviceModel": "IaaS",
    "deploymentModel": "Hybrid",
    "serviceRuleId": "SVC-01",
    "deploymentRuleId": "DEP-01",
    "triggeredRuleIds": ["SVC-01", "DEP-01"]
  },
  "costs": {
    "storageCost": 1200,
    "transferCost": 2250,
    "mixedPlan": {
      "optimalReservedInstances": 1,
      "peakOnDemandInstances": 3,
      "total": 13146,
      "savingsVsOnDemandInr": 2304
    },
    "breakEven": {
      "onPremServers": 2,
      "breakEvenMonth": null
    }
  },
  "simulation": {
    "scaleUpDelayHours": 1,
    "overProvisioningWastePercent": 47.92,
    "moneySavedMonthly": 11040,
    "slaBreachHours": [7, 8, 14, 19]
  }
}
```

#### `GET /api/scenarios`
Lists saved scenarios with summary KPIs.
```json
{
  "scenarios": [
    {
      "id": "cm4abc123xyz",
      "name": "College ERP Plan",
      "createdAt": "2026-12-28T08:00:00.000Z",
      "summary": {
        "users": 1200,
        "vmSize": "medium",
        "peakRps": 520,
        "serviceModel": "IaaS",
        "deploymentModel": "Hybrid",
        "cheapestMonthlyTotal": 13146,
        "slaBreachCount": 4,
        "breakEvenMonth": null
      }
    }
  ]
}
```

#### `POST /api/scenarios`
Validates `{ name, ...workload }`, computes the full estimate, persists the row in PostgreSQL, and returns HTTP `201` with the created scenario `id`.

#### `GET /api/scenarios/[id]`
Returns the full saved scenario (`id`, `name`, `inputs`, `results`, `createdAt`) or HTTP `404` if not found.

---

## 7. Important Links

- **Live Demo:** `[TBD — Add live deployment URL]`
- **Health Endpoint:** `[TBD — Add /health endpoint URL]`
- **GitHub Repository:** `[TBD — Add GitHub repository URL]`
- **Demo Video:** `[TBD — Add demo video URL]`

---

## 8. Declaration

I, **Deval Singh** (`2500320100435`), confirm that CloudWise was built individually by me for Cloud Hackathon 2026 — Problem 2.

- **AI Tools Used:** Antigravity (Google DeepMind coding assistant) was used as a pair-programming tool to accelerate scaffolding, TypeScript implementation, UI styling, and documentation. All architecture decisions, rate-card formulas, and final verification were reviewed locally.
