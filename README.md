# AquaSentinel — IoT Water Pipeline Vibration Monitoring & Anomaly Detection Platform

AquaSentinel is a full-stack IoT engineering platform designed to ingest piezoelectric vibration telemetry from ESP32 nodes over HTTP REST, perform explainable time-domain and FFT spectral signal processing against established operating baselines, persist historical telemetry in PostgreSQL (with optional SQLite local development fallback), and stream real-time updates over WebSockets to a React dashboard.

> **Engineering Integrity Notice**
> - A vibration anomaly (`SUSPICIOUS`) does **not** confirm a water leak. Independent field validation is mandatory before confirming leakage.
> - Raw ADC counts or uncalibrated voltages are never labelled as `mm/s` unless the hardware chain is explicitly calibrated.
> - Hardware telemetry (`hardware` mode) and simulated telemetry (`demo` mode, labelled **DEMO DATA**) are strictly isolated.

---

## 1. System Architecture

```
ESP32 + Piezoelectric Sensor
   │
   ▼  Wi-Fi (HTTP POST /api/readings, JSON)
FastAPI Backend (Pydantic validation, optional X-Device-API-Key)
   │
   ▼  Signal Processing Engine (NumPy / SciPy / Pandas)
   ├─► High-pass filtering & DC removal
   ├─► Time-domain features (Mean, RMS, Std Dev, Peak, Peak-to-Peak)
   ├─► Hann-windowed FFT spectrum & dominant frequency
   └─► Baseline comparison → NORMAL | SUSPICIOUS | UNCERTAIN
   │
   ▼  SQLAlchemy + Alembic Migrations
PostgreSQL (or SQLite dev fallback)
   │
   ▼  WebSocket (/ws/monitoring) + REST API
React + Vite + Tailwind CSS 4.0 + Recharts Dashboard
```

---

## 2. Technology Stack

- **Frontend:** React.js 18, Vite 6, JavaScript (ES6+), Tailwind CSS 4.0 (`@tailwindcss/vite`), React Router DOM, Axios, Recharts, Lucide React
- **Backend:** Python 3.11+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0, Alembic, WebSockets
- **Signal Processing:** NumPy, SciPy, Pandas, `np.fft.rfft`
- **Database:** PostgreSQL (`psycopg2-binary`) primary; SQLite optional local development fallback
- **Testing & Deployment:** Pytest, `httpx`, Vercel (frontend), Render (backend)

---

## 3. Folder Structure

```text
AquaSentinel/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── backend/
│   ├── alembic/
│   │   └── versions/
│   ├── app/
│   │   ├── database/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── signal_processing/
│   │   ├── config.py
│   │   └── main.py
│   ├── tests/
│   ├── .env.example
│   ├── alembic.ini
│   ├── pytest.ini
│   ├── render.yaml
│   └── requirements.txt
├── firmware/
│   └── esp32/
│       └── README.md
├── .gitignore
└── README.md
```

---

## 4. Local Setup & Execution (Windows PowerShell)

### A. Backend Setup

1. Navigate to the backend directory and create/activate the virtual environment:

```powershell
cd c:\VeriVault\AquaSentinel\backend
python -m venv venv
.\venv\Scripts\Activate.ps1
```

2. Install dependencies:

```powershell
pip install -r requirements.txt
```

3. Configure environment variables:

```powershell
Copy-Item .env.example .env
# Edit .env to set your PostgreSQL DATABASE_URL (or keep SQLite fallback for local dev)
```

4. Run Alembic database migrations:

```powershell
alembic upgrade head
```

5. Start the FastAPI server:

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

FastAPI interactive docs will be available at `http://localhost:8000/docs`.

---

### B. Frontend Setup

1. Open a second PowerShell terminal and navigate to `frontend`:

```powershell
cd c:\VeriVault\AquaSentinel\frontend
npm install
Copy-Item .env.example .env
```

2. Start the Vite development server:

```powershell
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 5. API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Backend health, DB dialect, active mode, heartbeat timeout |
| `GET` / `PUT` | `/api/settings` | Read/update thresholds, data source mode, operator profile |
| `POST` | `/api/sensors/register` | Register a sensor node |
| `GET` | `/api/sensors` | List sensors with heartbeat-evaluated online/stale status |
| `GET` / `PATCH` | `/api/sensors/{device_id}` | Get or update sensor details |
| `POST` | `/api/readings` | Ingest ESP32 batch, process signal, store & broadcast |
| `GET` | `/api/readings` | Query historical readings |
| `GET` | `/api/readings/latest/{device_id}` | Latest processed batch for a device |
| `GET` | `/api/alerts` | List anomaly/uncertain alerts |
| `PATCH` | `/api/alerts/{alert_id}` | Update status (`Suspicious`, `Uncertain`, `Resolved after investigation`) |
| `GET` / `POST` | `/api/pipelines` | List or register pipeline metadata |
| `GET` | `/api/analysis/{device_id}` | Signal analysis & historical window query (`15m`, `1h`, `6h`, `24h`, `all`) |
| `GET` | `/api/baselines/{device_id}` | Retrieve established baseline profile |
| `POST` | `/api/baselines/{device_id}/capture` | Capture baseline profile from recent normal batches |
| `POST` | `/api/demo/simulate-batch` | Trigger an explicitly labelled `DEMO DATA` batch |
| `DELETE` | `/api/demo/clear` | Clear all `DEMO DATA` records without touching hardware records |
| `WS` | `/ws/monitoring` | Live WebSocket stream for `reading_processed`, `alert_updated`, `mode_changed` |

---

## 6. ESP32 Integration

See [firmware/esp32/README.md](firmware/esp32/README.md) for the full JSON contract, validation rules, unit handling, and Arduino IDE C++ reference sketch.

---

## 7. Demonstration Mode

When physical hardware is unavailable:
1. Open **Settings** in the dashboard and select **Demonstration Mode**.
2. Simulated readings and alerts are strictly tagged `data_source = "demo"`, isolated from `hardware` queries, and clearly marked with **DEMO DATA** badges across all views.
3. Click **Clear Demo Data** at any time to purge simulated records.

---

## 8. Testing

### Backend (Pytest)

```powershell
cd c:\VeriVault\AquaSentinel\backend
.\venv\Scripts\pytest.exe -v
```

### Frontend Production Build Verification

```powershell
cd c:\VeriVault\AquaSentinel\frontend
npm run build
```

---

## 9. Deployment

- **Frontend (Vercel):** Connect the repository with root directory `frontend`, build command `npm run build`, output directory `dist`, and set `VITE_API_BASE_URL` and `VITE_WS_URL` pointing to your Render backend (`https://...` and `wss://...`). `frontend/vercel.json` handles SPA routing.
- **Backend (Render):** Use `backend/render.yaml` as a Blueprint or configure a Python Web Service with root directory `backend`, build command `pip install -r requirements.txt && alembic upgrade head`, start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, and configure a managed PostgreSQL `DATABASE_URL` with `POSTGRES_FALLBACK_ENABLED=false` and `CORS_ORIGINS` matching your Vercel domain.
