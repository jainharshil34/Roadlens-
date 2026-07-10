# RoadLens AI — Backend

> AI-powered civic intelligence platform that detects recurring road failures, exposes accountability gaps, and routes infrastructure complaints to the correct authorities.

---

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | FastAPI (async) |
| Database | PostgreSQL + SQLAlchemy 2.0 (async) |
| Migrations | Alembic |
| AI | OpenAI GPT-4o or Gemini 1.5 Flash |
| OCR | Tesseract |
| Auth | JWT (jose) + bcrypt |
| Rate Limiting | slowapi |
| Caching | Redis |

---

## Project Structure

```
roadlens/
├── app/
│   ├── main.py                  # FastAPI app factory
│   ├── api/
│   │   ├── router.py            # Master API router
│   │   └── routes/
│   │       ├── auth.py          # Register, login, /me
│   │       ├── roads.py         # Module 1 — Smart Road Scan
│   │       ├── intelligence.py  # Module 2 — Failure Intelligence Engine ⭐
│   │       ├── contractors.py   # Module 3 — Contractor Risk Scoring
│   │       ├── complaints.py    # Module 4 — AI Complaint Routing
│   │       ├── budgets.py       # Module 4 — Budget Transparency
│   │       ├── dashboard.py     # Module 5 — Civic Dashboard
│   │       ├── repairs.py       # Repair history logging
│   │       └── documents.py     # OCR + document summarisation
│   ├── core/
│   │   ├── config.py            # Pydantic settings
│   │   └── security.py          # JWT + password hashing
│   ├── db/
│   │   └── session.py           # Async SQLAlchemy engine
│   ├── models/
│   │   └── models.py            # All database models
│   ├── schemas/
│   │   └── schemas.py           # Pydantic request/response models
│   └── services/
│       ├── ai_service.py        # All LLM calls (OpenAI / Gemini)
│       ├── road_service.py      # Road CRUD + failure computation
│       ├── complaint_service.py # Complaint routing logic
│       ├── contractor_service.py# Reliability scoring
│       └── dashboard_service.py # Stats, heatmap, transparency
├── alembic/                     # DB migrations
├── tests/
│   └── test_api.py              # Full test suite
├── seed.py                      # Demo data (Ludhiana district)
├── requirements.txt
└── .env.example
```

---

## Quick Start

### 1. Prerequisites

```bash
# Python 3.11+
python --version

# PostgreSQL running
psql -U postgres -c "CREATE DATABASE roadlens;"

# Tesseract (for OCR)
# Ubuntu: sudo apt install tesseract-ocr
# Mac:    brew install tesseract
```

### 2. Install dependencies

```bash
cd roadlens
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env — set DATABASE_URL, OPENAI_API_KEY or GEMINI_API_KEY
```

### 4. Run migrations

```bash
alembic upgrade head
```

### 5. Seed demo data

```bash
python seed.py
```

### 6. Start the server

```bash
uvicorn app.main:app --reload --port 8000
```

Open **http://localhost:8000/docs** — full interactive API documentation.

---

## Demo Flow (Hackathon)

### Step 1 — Get road data
```
GET /api/v1/roads/1
```
Returns: road type, last relaid date, contractor, authority contact.

### Step 2 — Trigger Failure Intelligence ⭐ (THE WOW MOMENT)
```
GET /api/v1/intelligence/roads/1/insight
```
Returns:
```json
{
  "failure_risk": "VERY_HIGH",
  "failure_risk_score": 87.0,
  "recurring_failure": true,
  "repair_count_18m": 3,
  "ai_insight": "This road has been repaired 3 times in 18 months despite ₹48L allocated. Recurring failure probability: HIGH (87%).",
  "ai_recommendation": "Independent audit recommended. Re-tender with performance bond.",
  "timeline": [...]
}
```

### Step 3 — See the failure timeline
```
GET /api/v1/intelligence/roads/1/timeline
```

### Step 4 — File a complaint
```
POST /api/v1/complaints/guest
{
  "raw_description": "Huge potholes near Model Town. My bike got damaged.",
  "road_id": 1
}
```
Returns reference number + auto-routed to correct authority.

### Step 5 — Dashboard stats
```
GET /api/v1/dashboard/stats
GET /api/v1/dashboard/heatmap
GET /api/v1/contractors/leaderboard
```

### Step 6 — Ask a question about the road
```
POST /api/v1/intelligence/roads/1/query
{
  "question": "Why is this road high-risk?"
}
```

---

## Key API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register citizen/engineer |
| POST | `/api/v1/auth/login` | Login, get JWT tokens |
| GET | `/api/v1/auth/me` | Current user profile |

### Module 1 — Roads
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/roads` | List roads (filter by region, type, risk) |
| GET | `/api/v1/roads/{id}` | Road detail with contractor |
| POST | `/api/v1/roads` | Add road (admin) |
| POST | `/api/v1/roads/scan/upload` | Upload image → AI condition analysis |

### Module 2 — Failure Intelligence
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/intelligence/roads/{id}/insight` | **Full AI failure analysis** ⭐ |
| GET | `/api/v1/intelligence/roads/{id}/timeline` | Failure timeline |
| POST | `/api/v1/intelligence/roads/{id}/query` | Ask a question about a road |
| GET | `/api/v1/intelligence/high-risk` | Top high-risk roads |

### Module 3 — Contractors
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/contractors/leaderboard` | Risk leaderboard (worst first) |
| GET | `/api/v1/contractors/{id}` | Contractor risk detail |
| POST | `/api/v1/contractors/{id}/recompute-score` | Recalculate reliability score |

### Module 4 — Complaints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/complaints/guest` | File complaint (no auth) |
| POST | `/api/v1/complaints` | File complaint (authenticated) |
| GET | `/api/v1/complaints/{reference}` | Track by reference number |
| PATCH | `/api/v1/complaints/{reference}/status` | Update status |

### Module 4 — Budgets
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/budgets/road/{id}` | All budgets for a road |
| GET | `/api/v1/budgets/road/{id}/transparency` | Budget transparency report |

### Module 5 — Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/dashboard/stats` | Top-level stats |
| GET | `/api/v1/dashboard/heatmap` | Geo heatmap data |
| GET | `/api/v1/dashboard/region/{region}` | Region summary |

---

## Running Tests

```bash
pip install aiosqlite pytest-asyncio
pytest tests/ -v
```

Tests use SQLite in-memory — no Postgres needed for testing.

---

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL async URL | ✅ |
| `SECRET_KEY` | JWT signing key (keep secret!) | ✅ |
| `OPENAI_API_KEY` | OpenAI API key | One of these |
| `GEMINI_API_KEY` | Google Gemini API key | One of these |
| `AI_PROVIDER` | `openai` or `gemini` | ✅ |
| `REDIS_URL` | Redis URL for rate limiting | Optional |
| `DEBUG` | Enable debug mode + auto-reload | Optional |

---

## WhatsApp Integration

RoadLens supports citizen reports filed directly over WhatsApp using Twilio's WhatsApp API. This enables report submissions from remote regions or low-bandwidth areas without needing to load a browser.

### Twilio Setup
1. Point your Twilio WhatsApp Sandbox incoming webhook to:
   ```bash
   POST http://your-domain.com/api/v1/whatsapp/webhook
   ```
2. For testing/local verification, use the verification endpoint:
   ```bash
   GET http://your-domain.com/api/v1/whatsapp/webhook?challenge=your-challenge-code
   ```

### Hackathon Demo Simulation
If Twilio is not fully configured, you can test the simulation endpoint directly:
```bash
curl -X POST http://localhost:8000/api/v1/whatsapp/demo \
  -H "Content-Type: application/json" \
  -d '{"message":"Big pothole on Model Town road, bike got damaged","phone":"+919876543210"}'
```
This returns the processed AI complaint and a visual preview of what the automated SMS/WhatsApp reply would contain.

---

## One-liner Judge Quote

> *"We don't just detect bad roads. We detect why the same roads keep failing despite repeated public spending."*

