# 🏭 Industrial Safety Intelligence Platform

> An AI-powered platform that predicts industrial accidents before they happen using simulated IoT sensor data, intelligent risk analysis, and a conversational safety assistant.

---

## 🚀 Features

| Feature | Description |
|---|---|
| **Live Sensor Dashboard** | Real-time monitoring of Temperature, Gas, Pressure, Humidity, Machine Health across 4 zones |
| **AI Risk Engine** | Rule-based + AI risk classifier (LOW / MEDIUM / HIGH / CRITICAL) with confidence scores and explanations |
| **Plant Heatmap** | React Leaflet map with worker/machine locations, danger zones, and clickable details |
| **Incident Management** | Full CRUD incident system with search, filter, status tracking, and CSV export |
| **AI Safety Assistant** | LangChain + FAISS RAG chatbot with PDF safety manual upload and citation display |
| **PDF Reports** | Professional ReportLab-generated Daily/Weekly/Incident/Risk reports |
| **Emergency Response** | Auto-triggered modal + protocol on CRITICAL risk detection |
| **Sensor Simulator** | Realistic multi-zone sensor data with random-walk drift and anomaly spikes every 3s |

---

## 🏗️ Architecture

```
Industrial-Safety-AI/
├── frontend/                  # React 19 + Vite + Tailwind CSS
│   └── src/
│       ├── components/        # Reusable UI components
│       ├── pages/             # Route-level page components
│       ├── hooks/             # Custom React hooks
│       └── lib/               # API client + utilities
├── backend/                   # FastAPI + Python 3.11
│   └── app/
│       ├── api/               # REST API routers
│       ├── database/          # SQLAlchemy + SQLite
│       ├── models/            # ORM models
│       ├── schemas/           # Pydantic schemas
│       ├── services/          # Business logic
│       ├── core/              # Config
│       └── ai/                # LangChain + FAISS assistant
├── uploads/                   # PDF safety manuals
├── reports/                   # Generated PDF reports
└── datasets/                  # Sample data
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+ and npm
- Python 3.11+

### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
.\venv\Scripts\activate   # Windows
source venv/bin/activate  # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY (optional but recommended)

# Start the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend

# Install dependencies
npm install --legacy-peer-deps

# Start dev server
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 🔑 Environment Configuration

**backend/.env**
```env
GEMINI_API_KEY=your_gemini_api_key_here  # Get from Google AI Studio
DATABASE_URL=sqlite:///./industrial_safety.db
SECRET_KEY=your-secret-key
CORS_ORIGINS=http://localhost:5173
SENSOR_UPDATE_INTERVAL=3
```

> The platform works **without** a Gemini API key — the AI assistant uses rule-based fallback responses. For full AI-powered explanations, add a key from [Google AI Studio](https://aistudio.google.com).

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/sensors/latest` | Latest readings for all zones |
| GET | `/sensors/history` | Historical sensor data |
| POST | `/predict-risk` | Run AI risk prediction |
| GET | `/incidents` | List incidents (filterable) |
| POST | `/incidents` | Create new incident |
| PATCH | `/incidents/{id}` | Update incident status |
| GET | `/workers` | List active workers |
| GET | `/machines` | List all machines |
| GET | `/statistics` | Dashboard KPIs |
| POST | `/chat` | AI safety assistant |
| GET | `/chat/history` | Chat history |
| POST | `/upload` | Upload PDF for indexing |
| GET | `/reports` | List generated reports |
| POST | `/reports/generate/{type}` | Generate PDF report |
| GET | `/reports/download/{id}` | Download report PDF |
| GET | `/health` | Health check |
| GET | `/api/docs` | Swagger UI |

---

## 🤖 AI Risk Engine

The risk engine evaluates 6 parameters with configurable thresholds:

| Parameter | Warning | High | Critical |
|---|---|---|---|
| Temperature | 80°C | 110°C | 140°C |
| Gas Level | 25% | 50% | 70% |
| Pressure | 10 bar | 20 bar | 30 bar |
| Humidity | 80% | 90% | 95% |
| Machine Health | <70% | <50% | <30% |
| Permit Status | PENDING | — | EXPIRED |

**Risk Score Formula:** `0.60 × max_factor_score + 0.40 × avg_factor_score`

---

## 🏭 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, Framer Motion, Recharts, React Leaflet |
| Backend | FastAPI, Python 3.11, SQLAlchemy, SQLite, APScheduler |
| AI | LangChain, FAISS, Google Gemini 1.5 Flash, Scikit-learn |
| Reporting | ReportLab |
| Data | Pandas, NumPy |

---

## 📄 License

MIT License — Built for the AI Hackathon 2026
