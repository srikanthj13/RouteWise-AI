# RouteWise AI

RouteWise AI is a production-style travel decision engine that compares trains, flights, buses, and multimodal routes, ranks them by time and cost, and generates an AI recommendation plus optional itinerary.

---

> ### ⚠️ Security & Privacy Notice
> **NEVER commit `.env` files or private credentials to GitHub or any public repository.**
> All sensitive configuration—including database connection strings, API keys, session secrets, and SMTP credentials—must reside solely in local `.env` files. These files are strictly ignored by `.gitignore`. Use `.env.example` as a template for required variable names with descriptive placeholders.

---

## Architecture & Technology Stack

| Layer | Technologies | Description |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite 5, Tailwind CSS, Lucide Icons, Leaflet / OpenStreetMap | Modern responsive single-page application with interactive route maps, door-to-door simulators, and culinary radar. |
| **Backend** | FastAPI, Python 3.11+, Pydantic v2, Motor (AsyncIO) | Asynchronous REST API orchestrating multi-modal routing algorithms, scoring engines, and session security. |
| **Database** | MongoDB (with automatic in-memory fallback) | Document database for route caches, saved trips, and user profiles. Zero external database dependencies required for local development. |
| **AI Engine** | OpenAI-ready service with heuristic mock fallback | Generates contextual route recommendations, day-by-day itineraries, weather hints, and packing advisories. |
| **Authentication**| Passwordless Email OTP with Bearer Session Tokens | Rate-limited verification codes (10-minute expiry, 30s resend cooldown, 5-attempt brute-force protection). |

---

## Prerequisites

Before setting up RouteWise AI locally, ensure you have:

- **Python**: Version `3.11` or higher (`python3 --version`)
- **Node.js**: Version `18.0.0` or higher (`node --version`)
- **npm**: Version `9.0.0` or higher (`npm --version`)
- **MongoDB** *(Optional)*: Community Server 6.0+ or MongoDB Atlas connection string. If MongoDB is not running, the application automatically activates its built-in in-memory storage fallback.
- **Git**: For version control

---

## Quick Start (Automated Runner)

RouteWise AI includes a unified application runner that configures environments, installs missing dependencies, launches both backend (port 8000) and frontend (port 5173) concurrently, opens the application in your default browser, and streams colored logs.

### Option A: From Terminal (macOS / Linux)
```bash
./launch.sh
# or
python3 run.py
```

### Option B: In Zed Editor (Recommended)
1. Open the project root folder in Zed.
2. Open either `launch.sh` or `run.py`.
3. Press **Cmd + R** or click the **Build & Run** button / gutter play icon.
4. RouteWise AI will automatically start both services and open `http://localhost:5173`. Stopping the task in Zed terminates all child processes cleanly.

---

## Manual Step-by-Step Setup

If you prefer running the frontend and backend in separate terminal sessions:

### 1. Backend Setup

```bash
# Navigate to the backend directory
cd backend

# Copy environment template to .env
cp .env.example .env

# Create and activate Python virtual environment
python3 -m venv .venv
source .venv/bin/activate       # macOS / Linux
# On Windows PowerShell: .venv\Scripts\Activate.ps1

# Upgrade pip and install dependencies
pip install --upgrade pip
pip install -r requirements.txt

# Run the backend with hot-reload
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The backend API will be available at `http://localhost:8000`.  
Interactive Swagger API documentation: `http://localhost:8000/docs`.

### 2. Frontend Setup

```bash
# Navigate to the frontend directory
cd frontend

# Copy environment template to .env
cp .env.example .env

# Install Node dependencies
npm install

# Start the Vite development server
npm run dev
```

The frontend will be accessible at `http://localhost:5173`.

---

## Environment Variables Configuration

Both `backend/` and `frontend/` use `.env` files for runtime configuration. Environment templates (`.env.example`) are provided with safe descriptive placeholders.

### Backend (`backend/.env`)

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `APP_NAME` | `RouteWise AI API` | Display name of the API service. |
| `APP_ENV` | `development` | Runtime environment (`development`, `production`, `test`). |
| `API_V1_PREFIX` | `/api/v1` | URL routing prefix for v1 endpoints. |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Allowed CORS origin for the Vite frontend. |
| `SESSION_SECRET` | `""` | High-entropy secret key used to secure user session tokens. |
| `AI_PROVIDER` | `mock` | Recommendation provider: `mock` (offline heuristic, zero cost) or `openai`. |
| `OPENAI_API_KEY` | `""` | OpenAI API key. Required only when `AI_PROVIDER=openai`. |
| `MONGODB_URI` | `mongodb://localhost:27017` | MongoDB connection URI (local or MongoDB Atlas). |
| `MONGODB_DB_NAME` | `routewise_ai` | Target MongoDB database name. |
| `SMTP_HOST` | `""` | Outbound SMTP server hostname. Leave blank for console OTP logging. |
| `SMTP_PORT` | `587` | Outbound SMTP server port (typically 587 for TLS, 465 for SSL). |
| `SMTP_USER` | `""` | SMTP authentication username / sender email address. |
| `SMTP_PASSWORD` | `""` | SMTP authentication password or App Password. |
| `SMTP_FROM_EMAIL`| `noreply@routewise.ai` | Sender address appearing in email headers. |
| `SMTP_FROM_NAME` | `RouteWise AI` | Friendly display name for outbound emails. |
| `SMTP_TLS` | `true` | Enables STARTTLS encryption for SMTP delivery. |
| `OTP_EXPIRE_MINUTES` | `10` | Expiration window for 6-digit login codes. |
| `OTP_RESEND_COOLDOWN_SECONDS` | `30` | Minimum wait time before a user can request another OTP code. |

### Frontend (`frontend/.env`)

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | Public backend API URL accessed by browser clients. |

> **Vite Prefix Rule:** Only environment variables prefixed with `VITE_` are bundled into client-side code. Never place private keys, database passwords, or confidential tokens into the frontend environment.

---

## Database Configuration (MongoDB)

RouteWise AI connects to MongoDB using the asynchronous `motor` driver:

- **Local MongoDB Instance**: Set `MONGODB_URI=mongodb://localhost:27017` and start MongoDB locally (`brew services start mongodb-community` or `systemctl start mongod`).
- **MongoDB Atlas (Cloud)**:
  1. Create a free shared M0 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
  2. Create a database user and whitelist your IP (or `0.0.0.0/0` for cloud deployment).
  3. Set `MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority` in `backend/.env`.
- **In-Memory Fallback (Zero Config)**: If MongoDB is unavailable or unreachable within 1.5 seconds, RouteWise AI automatically activates its in-memory storage manager. Route search, scoring, authentication, and saved trips remain fully functional without installing MongoDB.

---

## Obtaining & Configuring External Credentials

### 1. OpenAI Integration (Optional)
By default, `AI_PROVIDER=mock` provides instantaneous, deterministic, and free travel recommendations and multi-day itineraries. To use real OpenAI models:
1. Create an account at [platform.openai.com](https://platform.openai.com).
2. Generate an API Key under **API Keys**.
3. In `backend/.env`:
   ```env
   AI_PROVIDER=openai
   OPENAI_API_KEY=sk-proj-your-actual-openai-api-key
   ```

### 2. Email OTP Service (Optional)
By default, when `SMTP_HOST` is empty, verification OTP codes are logged directly to the backend terminal console for immediate development login without email configuration. To deliver real emails via Gmail:
1. Enable **2-Step Verification** on your Google Account.
2. Visit [Google App Passwords](https://myaccount.google.com/apppasswords) and create an App Password named `RouteWise`.
3. In `backend/.env`:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_email@gmail.com
   SMTP_PASSWORD=your_16_digit_app_password
   SMTP_FROM_EMAIL=your_email@gmail.com
   SMTP_FROM_NAME="RouteWise AI"
   SMTP_TLS=true
   ```

### 3. Session Secret
For production deployments, generate a cryptographically strong session secret:
```bash
openssl rand -hex 32
```
Paste this value into `SESSION_SECRET` in `backend/.env`.

---

## API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | System health check and service identifier. |
| `POST` | `/api/v1/routes/search` | Computes multi-modal routes across rail, air, bus, and mixed modes. |
| `POST` | `/api/v1/recommendation` | Evaluates options using multi-criteria Pareto scoring and AI narrative. |
| `POST` | `/api/v1/itinerary/generate`| Generates day-by-day contextual itinerary with weather and packing tips. |
| `POST` | `/api/v1/auth/send-otp` | Issues a rate-limited 6-digit one-time password to an email address. |
| `POST` | `/api/v1/auth/verify-otp` | Validates OTP and returns a secure bearer session token and profile. |
| `GET` | `/api/v1/auth/me` | Fetches authenticated user profile (requires `Authorization: Bearer <token>`). |
| `PUT` | `/api/v1/auth/profile` | Updates user display name. |
| `POST` | `/api/v1/auth/saved-trips` | Persists a route or custom itinerary to the user profile. |
| `GET` | `/api/v1/auth/saved-trips` | Retrieves all saved trips for the authenticated user. |
| `DELETE`| `/api/v1/auth/saved-trips/{id}` | Deletes a saved trip from the user profile. |
| `POST` | `/api/v1/auth/logout` | Terminates active session. |

---

## Verification & Testing

### Backend Tests
```bash
cd backend
source .venv/bin/activate
python -m pytest tests/
```

### Frontend Build
```bash
cd frontend
npm run build
```

---

## Notes & Extensibility

- Real train, flight, and bus providers can be plugged into `backend/app/services/providers/` by extending `BaseRouteProvider`.
- OpenAI integration hooks are pre-structured in `backend/app/services/ai_service.py`.
- MongoDB is optional in local development because the application falls back gracefully to in-memory repositories.
- Static assets (About Us images, team member portraits, brand logos, and UI graphics) are preserved directly under `frontend/public/`, `frontend/Pixelated Hover/`, and `UI:UX/`.

---

## License and Attribution

**RouteWise AI** is open-source software licensed under the **Apache License, Version 2.0** (Copyright 2026 Srikanth J.). See [`LICENSE`](./LICENSE) and [`NOTICE`](./NOTICE) for the full terms and notices.

Under the Apache License 2.0, you are free to use, modify, fork, contribute to, and commercially redistribute this project, provided you comply with the license conditions (including preserving copyright, license, and `NOTICE` attributions and marking modified files).

**Requested Attribution:** If you create a fork or derivative project, we strongly request that you prominently acknowledge **RouteWise AI** as the original source or inspiration in your repository's `README`, documentation, or an equivalent visible location. This is a community attribution request and does not add legally enforceable restrictions beyond the standard Apache License 2.0 terms.

For third-party dependencies, external runtime services, and asset licensing status, see [`THIRD_PARTY_LICENSES.md`](./THIRD_PARTY_LICENSES.md).
