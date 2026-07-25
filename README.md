# GitHub Analyzer — AI-Powered Developer Profile Analysis

A full-stack application that fetches a GitHub developer's profile, repositories, and public events, then uses Claude AI to generate in-depth analysis including charts, resume summaries, and skill timelines.

## Features

- **Parallel GitHub API Calls** for high-performance data fetching (profile, repos, events)
- **Claude AI Analysis** (claude-sonnet-4) generating developer archetypes, strengths, risks, and recommendations
- **Interactive Data Visualization** with Recharts (language distribution, activity timelines, repo stats)
- **Resume Generation** with AI-powered professional summaries, key skills, and career highlights
- **PDF Export** for downloadable developer analysis reports via jsPDF
- **Zod Schema Validation** ensuring consistent API responses between frontend and backend
- **In-Memory Caching** for repeated analysis requests
- **Response Compression** for optimized API payload sizes
- **Loading Skeletons** and comprehensive error states in the UI
- **Shared Analysis Schema** (`shared/analysisSchema.json`) for type safety across the stack

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite 5, Recharts, jsPDF |
| Backend | Express.js 5, Axios, Zod, Compression |
| AI Engine | Anthropic Claude (claude-sonnet-4-20250514) |
| API | GitHub REST API |
| Validation | Zod (shared schema) |

## Project Structure

```
GITHUB_ANALYZER/
├── backend/                  # Express.js proxy server
│   ├── src/
│   │   ├── server.js         # Express app entry
│   │   ├── routes/
│   │   │   ├── analyze.js    # Analysis endpoint
│   │   │   └── compare.js    # Developer comparison
│   │   ├── services/
│   │   │   ├── githubService.js     # GitHub API integration
│   │   │   ├── claudeService.js     # Claude AI analysis
│   │   │   ├── analysisService.js   # Analysis orchestration
│   │   │   ├── metricsService.js    # Metrics extraction
│   │   │   └── cacheService.js      # In-memory caching
│   │   ├── validators/
│   │   │   └── analysisSchema.js    # Zod validation schemas
│   │   └── tests/
│   │       └── metrics.test.js      # Unit tests
│   └── .env.example
├── frontend/                 # React 19 + Vite dashboard
│   ├── src/
│   │   ├── App.jsx           # Main application
│   │   ├── api.js            # API client
│   │   └── assets/           # Static assets
│   ├── vite.config.js
│   └── .env.example
├── shared/
│   └── analysisSchema.json   # Shared JSON Schema definition
├── package.json              # Root monorepo config
└── README.md
```

## Quick Start

### Prerequisites
- Node.js 18+
- Anthropic API key
- GitHub token (optional, for higher rate limits)

### 1) Install Dependencies
```bash
npm install
```

### 2) Configure Environment
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Add your API keys to the .env files
```

### 3) Start Development
```bash
npm run dev
```
- **Frontend:** http://localhost:5173
- **Backend:** http://localhost:8787

### 4) Health Check
```bash
curl http://localhost:8787/health
```

## Pipeline

```
Enter GitHub Username → Fetch Profile/Repos/Events → Extract Metrics → Claude AI Analysis → JSON Parse + Schema Validation → Render Charts/Resume/Timeline
```

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description | Required |
|----------|-------------|----------|
| `PORT` | Server port (default: 8787) | No |
| `CORS_ORIGIN` | Frontend URL for CORS (default: http://localhost:5173) | No |
| `GITHUB_TOKEN` | GitHub personal access token | Optional |
| `ANTHROPIC_API_KEY` | Anthropic API key for Claude | Yes |

### Frontend (`frontend/.env`)
| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_BACKEND_URL` | Backend API URL (default: http://localhost:8787) | No |
