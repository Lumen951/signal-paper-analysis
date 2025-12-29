# Phase 0 Completion & Phase 1 Implementation Plan

**Version**: 1.0.0
**Date**: 2025-12-27
**Status**: Planning
**Planner**: Architecture Planner Agent

---

## Executive Summary

This specification outlines the detailed technical plan for completing Phase 0 (Project Setup) and initiating Phase 1 (Core Backend Development) of the Academic Paper Analysis Tool. The plan strictly adheres to the project constitution (CLAUDE.md) with mandatory DRY, KISS, TDD, and transparent error handling principles.

**Current State**:
- Phase 0: 90% complete (5/9 tasks done)
- Backend/Frontend directories: Not yet created
- Core infrastructure: ✅ Ready (.claude/, docs/, ROADMAP.md)

**Immediate Goals**:
1. Complete remaining 4 tasks in Phase 0 (10%)
2. Establish detailed Phase 1 implementation plan
3. Define multi-agent workflow and file communication protocol

---

## 1. Phase 0 Completion Plan

### Overview
Phase 0 establishes the foundational development environment. Remaining tasks focus on creating executable scaffolding for both backend and frontend applications.

---

### Task 0.1: Mermaid Diagram Templates

**Status**: ✅ Already Complete

**Verification**:
```bash
D:\University\Junior\1st\code\signal-paper-analysis\docs\diagrams\
├── citation-network-construction.mermaid
├── frontend-components.mermaid
├── multi-agent-workflow.mermaid
├── search-flow.mermaid
├── system-architecture.mermaid
└── tdd-cycle.mermaid
```

**Outcome**: 6 Mermaid templates already exist. No action required.

---

### Task 0.2: Docker & Docker Compose Configuration

**Assigned**: backend-dev agent
**Priority**: HIGH
**Estimated Effort**: 2 hours

#### Technical Design

**File Structure**:
```
D:\University\Junior\1st\code\signal-paper-analysis\
├── docker-compose.yml              # Main orchestration file
├── backend/
│   └── Dockerfile                  # Multi-stage Python build
└── frontend/
    └── Dockerfile                  # Optimized Next.js build
```

#### docker-compose.yml Specification

```yaml
version: '3.8'

services:
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: paper-analysis-backend
    ports:
      - "8000:8000"
    environment:
      - ENVIRONMENT=development
      - OPENALEX_API_BASE=https://api.openalex.org
      - CORS_ORIGINS=http://localhost:3000
    volumes:
      - ./backend:/app
      - /app/__pycache__
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: paper-analysis-frontend
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://localhost:8000
    volumes:
      - ./frontend:/app
      - /app/node_modules
      - /app/.next
    command: npm run dev
    depends_on:
      - backend
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

networks:
  default:
    name: paper-analysis-network
```

#### backend/Dockerfile Specification

```dockerfile
# Multi-stage build for production optimization
FROM python:3.11-slim as base

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements first (Docker layer caching)
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:8000/api/health || exit 1

# Run application
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

#### frontend/Dockerfile Specification

```dockerfile
# Development stage
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy application code
COPY . .

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000 || exit 1

# Run development server
CMD ["npm", "run", "dev"]
```

#### Acceptance Criteria
- ✅ `docker-compose up -d` successfully starts both services
- ✅ Backend accessible at http://localhost:8000
- ✅ Frontend accessible at http://localhost:3000
- ✅ Health checks pass for both services
- ✅ Hot-reload works for both services (volume mounts)
- ✅ Backend can communicate with frontend (CORS configured)

#### Verification Commands
```bash
# Start services
docker-compose up -d

# Check services are running
docker-compose ps

# Check health
curl http://localhost:8000/api/health
curl http://localhost:3000

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

---

### Task 0.3: Backend Skeleton (FastAPI)

**Assigned**: backend-dev agent
**Priority**: CRITICAL
**Estimated Effort**: 3 hours

#### Technical Design

**Directory Structure**:
```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                    # FastAPI application entry
│   ├── api/
│   │   ├── __init__.py
│   │   └── routes.py              # API endpoints
│   ├── services/
│   │   ├── __init__.py
│   │   ├── openalex_client.py     # OpenAlex integration (stub)
│   │   └── citation_network.py    # NetworkX graph builder (stub)
│   ├── models/
│   │   ├── __init__.py
│   │   └── schemas.py             # Pydantic models
│   └── utils/
│       ├── __init__.py
│       └── errors.py              # Custom exceptions
├── tests/
│   ├── __init__.py
│   ├── conftest.py                # pytest fixtures
│   └── test_health.py             # Basic health check test
├── Dockerfile
├── requirements.txt
├── .env.example
└── pytest.ini
```

#### requirements.txt

```txt
# Core Framework
fastapi==0.109.0
uvicorn[standard]==0.27.0
pydantic==2.5.3

# HTTP Client
httpx==0.26.0

# Graph Analysis
networkx==3.2.1

# Testing
pytest==7.4.4
pytest-asyncio==0.23.3
pytest-cov==4.1.0

# Code Quality
black==24.1.1
isort==5.13.2
mypy==1.8.0

# CORS
python-multipart==0.0.6
```

#### app/main.py

```python
"""
FastAPI application entry point.
Academic Paper Analysis Tool - Backend
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.utils.errors import setup_exception_handlers

# Application metadata
app = FastAPI(
    title="Academic Paper Analysis API",
    description="REST API for analyzing academic papers and building citation networks",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS configuration (development)
origins = [
    "http://localhost:3000",
    "http://frontend:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(router, prefix="/api")

# Setup custom exception handlers
setup_exception_handlers(app)


@app.on_event("startup")
async def startup_event():
    """Application startup event."""
    print("🚀 Academic Paper Analysis API starting...")


@app.on_event("shutdown")
async def shutdown_event():
    """Application shutdown event."""
    print("🛑 Academic Paper Analysis API shutting down...")
```

#### app/api/routes.py

```python
"""
API route definitions.
"""
from fastapi import APIRouter, HTTPException

from app.models.schemas import HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """
    Health check endpoint.

    Returns:
        HealthResponse: API health status
    """
    return HealthResponse(status="ok", version="1.0.0")


@router.get("/search")
async def search_papers():
    """
    Search papers and build citation network (stub).

    TODO: Implement in Phase 1
    """
    raise HTTPException(
        status_code=501,
        detail="Search endpoint not yet implemented. Coming in Phase 1."
    )
```

#### app/models/schemas.py

```python
"""
Pydantic models for request/response validation.
"""
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Health check response."""
    status: str = Field(..., description="API status")
    version: str = Field(..., description="API version")


class SearchRequest(BaseModel):
    """Search request parameters (future use)."""
    query: str = Field(..., min_length=1, description="Search query")
    limit: int = Field(default=50, ge=1, le=100, description="Number of papers")


class Node(BaseModel):
    """Graph node representing a paper."""
    id: str
    title: str
    cited_by_count: int
    publication_year: int
    community: int | None = None


class Link(BaseModel):
    """Graph edge representing a citation."""
    source: str
    target: str


class GraphMetadata(BaseModel):
    """Graph metadata."""
    total_nodes: int
    total_links: int
    communities: int


class GraphResponse(BaseModel):
    """Citation network graph response."""
    nodes: list[Node]
    links: list[Link]
    metadata: GraphMetadata
```

#### app/utils/errors.py

```python
"""
Custom exceptions and error handlers.
Implements transparent error handling philosophy.
"""
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse


class PaperAnalysisError(Exception):
    """Base exception for paper analysis errors."""
    def __init__(self, message: str, details: str | None = None):
        self.message = message
        self.details = details
        super().__init__(self.message)


class OpenAlexAPIError(PaperAnalysisError):
    """OpenAlex API communication error."""
    pass


class GraphConstructionError(PaperAnalysisError):
    """Graph construction error."""
    pass


def setup_exception_handlers(app: FastAPI):
    """
    Setup custom exception handlers for transparent error reporting.

    Philosophy: NEVER hide errors. Always surface them with clear context.
    """

    @app.exception_handler(PaperAnalysisError)
    async def paper_analysis_error_handler(
        request: Request,
        exc: PaperAnalysisError
    ):
        """Handle custom application errors transparently."""
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error": exc.__class__.__name__,
                "message": exc.message,
                "details": exc.details,
                "path": str(request.url),
            },
        )

    @app.exception_handler(Exception)
    async def general_exception_handler(request: Request, exc: Exception):
        """Handle unexpected errors transparently."""
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error": "InternalServerError",
                "message": "An unexpected error occurred",
                "details": str(exc),
                "path": str(request.url),
            },
        )
```

#### tests/conftest.py

```python
"""
pytest configuration and fixtures.
"""
import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def client():
    """FastAPI test client fixture."""
    return TestClient(app)
```

#### tests/test_health.py

```python
"""
Health check endpoint tests.
TDD: Red → Green → Refactor
"""
import pytest


def test_health_endpoint_returns_ok(client):
    """
    Test health check endpoint returns status 200 and correct response.
    """
    response = client.get("/api/health")

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["version"] == "1.0.0"


def test_health_endpoint_has_correct_schema(client):
    """
    Test health check response matches expected schema.
    """
    response = client.get("/api/health")
    data = response.json()

    assert "status" in data
    assert "version" in data
    assert isinstance(data["status"], str)
    assert isinstance(data["version"], str)
```

#### pytest.ini

```ini
[pytest]
testpaths = tests
python_files = test_*.py
python_classes = Test*
python_functions = test_*
addopts =
    -v
    --cov=app
    --cov-report=term-missing
    --cov-report=html
    --cov-fail-under=80
asyncio_mode = auto
```

#### .env.example

```bash
# Environment Configuration
ENVIRONMENT=development

# OpenAlex API
OPENALEX_API_BASE=https://api.openalex.org

# CORS
CORS_ORIGINS=http://localhost:3000

# Logging
LOG_LEVEL=INFO
```

#### Acceptance Criteria
- ✅ Directory structure matches specification
- ✅ FastAPI app starts successfully (`uvicorn app.main:app --reload`)
- ✅ `/api/health` endpoint returns 200 with correct JSON
- ✅ `/api/search` returns 501 (not implemented) with message
- ✅ Swagger UI accessible at http://localhost:8000/docs
- ✅ ReDoc accessible at http://localhost:8000/redoc
- ✅ All tests pass: `pytest tests/`
- ✅ Test coverage ≥ 80%
- ✅ Code formatted: `black app/ tests/ && isort app/ tests/`

---

### Task 0.4: Frontend Skeleton (Next.js)

**Assigned**: frontend-dev agent
**Priority**: CRITICAL
**Estimated Effort**: 3 hours

#### Technical Design

**Directory Structure**:
```
frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Root layout
│   │   ├── page.tsx               # Home page
│   │   └── globals.css            # Global styles (Rams-compliant)
│   ├── components/
│   │   └── .gitkeep
│   ├── types/
│   │   └── api.ts                 # TypeScript API types
│   └── lib/
│       └── api-client.ts          # API client (stub)
├── __tests__/
│   └── page.test.tsx              # Basic page test
├── public/
│   └── .gitkeep
├── Dockerfile
├── package.json
├── tsconfig.json
├── next.config.js
├── jest.config.js
└── .env.local.example
```

#### package.json

```json
{
  "name": "paper-analysis-frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  },
  "dependencies": {
    "next": "^14.1.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-force-graph-2d": "^1.25.4"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.1.5",
    "@testing-library/react": "^14.1.2",
    "@types/node": "^20.10.6",
    "@types/react": "^18.2.46",
    "@types/react-dom": "^18.2.18",
    "eslint": "^8.56.0",
    "eslint-config-next": "^14.1.0",
    "jest": "^29.7.0",
    "jest-environment-jsdom": "^29.7.0",
    "typescript": "^5.3.3"
  }
}
```

#### src/app/layout.tsx

```typescript
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Academic Paper Analysis',
  description: 'Visualize academic paper citation networks',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
```

#### src/app/page.tsx

```typescript
/**
 * Home page - Academic Paper Analysis Tool
 *
 * Design Philosophy: Dieter Rams' 10 Principles
 * - Less but better
 * - High functional intelligibility
 * - No decoration, no gradients, no shadows
 * - Colors: White/Grey/Orange (active state only)
 */

import styles from './page.module.css'

export default function Home() {
  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <h1 className={styles.title}>Academic Paper Analysis</h1>
        <p className={styles.subtitle}>
          Visualize citation networks through force-directed graphs
        </p>

        <div className={styles.placeholder}>
          <p className={styles.placeholderText}>
            Search functionality coming in Phase 1
          </p>
        </div>
      </div>
    </main>
  )
}
```

#### src/app/page.module.css

```css
/**
 * Rams-compliant styles
 *
 * Colors:
 * - White: #FFFFFF, #F5F5F5
 * - Text: #333333
 * - Accent: #FF4400 (active states only)
 *
 * Constraints:
 * - No gradients
 * - No shadows
 * - Simple geometric shapes
 * - Grid-based layout
 */

.main {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #FFFFFF;
}

.container {
  max-width: 800px;
  width: 100%;
  padding: 40px;
  text-align: center;
}

.title {
  font-size: 32px;
  font-weight: 400;
  color: #333333;
  margin: 0 0 16px 0;
  letter-spacing: -0.5px;
}

.subtitle {
  font-size: 16px;
  font-weight: 300;
  color: #666666;
  margin: 0 0 48px 0;
}

.placeholder {
  padding: 80px 40px;
  border: 1px solid #CCCCCC;
  background-color: #F5F5F5;
}

.placeholderText {
  font-size: 14px;
  color: #999999;
  margin: 0;
}
```

#### src/app/globals.css

```css
/**
 * Global styles - Rams design system
 */

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

html,
body {
  max-width: 100vw;
  overflow-x: hidden;
}

body {
  color: #333333;
  background: #FFFFFF;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
  font-size: 16px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

a {
  color: inherit;
  text-decoration: none;
}

a:hover {
  color: #FF4400;
}
```

#### src/types/api.ts

```typescript
/**
 * TypeScript types for API communication
 */

export interface Node {
  id: string
  title: string
  cited_by_count: number
  publication_year: number
  community?: number
}

export interface Link {
  source: string
  target: string
}

export interface GraphMetadata {
  total_nodes: number
  total_links: number
  communities: number
}

export interface GraphResponse {
  nodes: Node[]
  links: Link[]
  metadata: GraphMetadata
}

export interface HealthResponse {
  status: string
  version: string
}
```

#### src/lib/api-client.ts

```typescript
/**
 * API client for backend communication
 *
 * Error Handling Philosophy: Transparent, never silent
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export class APIError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public details?: unknown
  ) {
    super(message)
    this.name = 'APIError'
  }
}

/**
 * Fetch health status from backend
 */
export async function getHealth(): Promise<{ status: string; version: string }> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`)

    if (!response.ok) {
      throw new APIError(
        'Health check failed',
        response.status,
        await response.text()
      )
    }

    return await response.json()
  } catch (error) {
    if (error instanceof APIError) {
      throw error
    }

    throw new APIError(
      'Failed to connect to backend. Check if the server is running.',
      0,
      error
    )
  }
}

/**
 * Search papers (stub for Phase 1)
 */
export async function searchPapers(query: string, limit: number = 50): Promise<unknown> {
  throw new Error('Search not implemented yet. Coming in Phase 1.')
}
```

#### __tests__/page.test.tsx

```typescript
/**
 * Home page tests
 * TDD: Red → Green → Refactor
 */

import { render, screen } from '@testing-library/react'
import Home from '@/app/page'

describe('Home Page', () => {
  it('renders the title', () => {
    render(<Home />)
    const title = screen.getByText('Academic Paper Analysis')
    expect(title).toBeInTheDocument()
  })

  it('renders the subtitle', () => {
    render(<Home />)
    const subtitle = screen.getByText(/Visualize citation networks/i)
    expect(subtitle).toBeInTheDocument()
  })

  it('shows placeholder for search functionality', () => {
    render(<Home />)
    const placeholder = screen.getByText(/Search functionality coming in Phase 1/i)
    expect(placeholder).toBeInTheDocument()
  })
})
```

#### jest.config.js

```javascript
const nextJest = require('next/jest')

const createJestConfig = nextJest({
  dir: './',
})

const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.stories.{js,jsx,ts,tsx}',
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
}

module.exports = createJestConfig(customJestConfig)
```

#### jest.setup.js

```javascript
import '@testing-library/jest-dom'
```

#### next.config.js

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
}

module.exports = nextConfig
```

#### tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

#### .env.local.example

```bash
# Frontend Environment Configuration
NEXT_PUBLIC_API_URL=http://localhost:8000
```

#### Acceptance Criteria
- ✅ Directory structure matches specification
- ✅ Next.js app starts successfully (`npm run dev`)
- ✅ Home page renders at http://localhost:3000
- ✅ Design strictly follows Rams principles:
  - Colors: White (#FFFFFF), Grey (#333333), Orange (#FF4400) for active states
  - No gradients or shadows
  - Clean grid layout
  - High functional intelligibility
- ✅ All tests pass: `npm test`
- ✅ Test coverage ≥ 80%
- ✅ TypeScript compilation passes: `tsc --noEmit`
- ✅ Linting passes: `npm run lint`

---

### Task 0.5: Integration Verification

**Assigned**: All agents (orchestrated verification)
**Priority**: CRITICAL
**Estimated Effort**: 1 hour

#### Verification Checklist

1. **Docker Compose Verification**
   ```bash
   # Start all services
   docker-compose up -d

   # Verify both containers are running
   docker-compose ps
   # Expected: backend (port 8000) and frontend (port 3000) both "Up"

   # Check health
   curl http://localhost:8000/api/health
   # Expected: {"status": "ok", "version": "1.0.0"}

   curl http://localhost:3000
   # Expected: HTTP 200
   ```

2. **Backend Verification**
   ```bash
   cd backend
   pytest tests/ -v --cov=app --cov-report=term-missing
   # Expected: All tests pass, coverage ≥ 80%

   black --check app/ tests/
   isort --check app/ tests/
   # Expected: No formatting issues
   ```

3. **Frontend Verification**
   ```bash
   cd frontend
   npm test -- --coverage
   # Expected: All tests pass, coverage ≥ 80%

   npm run lint
   # Expected: No linting errors

   npm run build
   # Expected: Build succeeds
   ```

4. **End-to-End Verification**
   - Open http://localhost:3000 in browser
   - Verify page displays "Academic Paper Analysis" title
   - Verify Rams-compliant design (no gradients, no shadows)
   - Open http://localhost:8000/docs
   - Verify Swagger UI displays API documentation
   - Test `/api/health` endpoint in Swagger UI

#### Acceptance Criteria
- ✅ All Docker containers start successfully
- ✅ Backend health check returns 200
- ✅ Frontend page loads correctly
- ✅ All backend tests pass (coverage ≥ 80%)
- ✅ All frontend tests pass (coverage ≥ 80%)
- ✅ No linting or formatting errors
- ✅ Swagger UI accessible and functional
- ✅ Design passes Rams compliance check (no violations)

---

## 2. Phase 1 Detailed Plan - Core Backend Development

### Overview

Phase 1 focuses on building the core backend functionality for the Academic Paper Analysis Tool. This phase implements the OpenAlex API integration, citation network construction using NetworkX, and FastAPI endpoints with comprehensive TDD coverage.

**Duration**: 2-3 weeks
**Primary Agent**: backend-dev
**Supporting Agents**: planner (architecture), reviewer (code review)

---

### Epic 1.1: OpenAlex API Integration

**Goal**: Build a robust, async HTTP client for fetching papers and references from OpenAlex API.

---

#### Task 1.1.1: OpenAlex API Client (TDD)

**Assigned**: backend-dev agent
**Priority**: CRITICAL
**Estimated Effort**: 8 hours
**Dependencies**: None

##### Technical Design

**File**: `backend/app/services/openalex_client.py`

##### Architecture

```mermaid
classDiagram
    class OpenAlexClient {
        -httpx.AsyncClient client
        -str base_url
        -int max_retries
        +fetch_papers(query: str, limit: int) List[Paper]
        +fetch_references(work_id: str) List[Reference]
        -_retry_request(url: str, params: dict) Response
        -_parse_work(data: dict) Paper
    }

    class Paper {
        +str id
        +str title
        +int cited_by_count
        +int publication_year
        +List[str] reference_ids
    }

    class OpenAlexAPIError {
        +str message
        +int status_code
        +dict details
    }

    OpenAlexClient --> Paper : creates
    OpenAlexClient ..> OpenAlexAPIError : raises
```

##### Data Model

**File**: `backend/app/models/schemas.py` (extend)

```python
from pydantic import BaseModel, Field


class Paper(BaseModel):
    """Paper data from OpenAlex."""
    id: str = Field(..., description="OpenAlex Work ID")
    title: str = Field(..., description="Paper title")
    cited_by_count: int = Field(default=0, description="Citation count")
    publication_year: int = Field(..., description="Publication year")
    reference_ids: list[str] = Field(default_factory=list, description="Reference Work IDs")


class OpenAlexResponse(BaseModel):
    """Raw OpenAlex API response."""
    results: list[dict]
    meta: dict
```

##### Implementation Specification

**Key Requirements**:
1. **Async HTTP client** using httpx
2. **Exponential backoff retry** for rate limiting (max 3 retries)
3. **Transparent error handling** - surface all API errors
4. **Pagination support** for large result sets
5. **Request timeout** - 30 seconds default
6. **Rate limiting** - max 10 req/s (polite pool)

**API Endpoints to Use**:
- Search: `GET https://api.openalex.org/works?search={query}&per-page={limit}`
- References: `GET https://api.openalex.org/works/{work_id}?select=referenced_works`

**Error Handling**:
```python
# ✅ Transparent error handling
try:
    response = await client.get(url, timeout=30.0)
    response.raise_for_status()
except httpx.TimeoutException as e:
    raise OpenAlexAPIError(
        f"Request timeout after 30s for query '{query}'. "
        f"OpenAlex may be experiencing high load.",
        status_code=0,
        details=str(e)
    )
except httpx.HTTPStatusError as e:
    raise OpenAlexAPIError(
        f"OpenAlex API returned error {e.response.status_code} for query '{query}'. "
        f"Message: {e.response.text}",
        status_code=e.response.status_code,
        details=e.response.json() if e.response.text else None
    )
```

##### TDD Test Plan

**File**: `backend/tests/test_openalex_client.py`

**Test Cases** (write in order):
1. ✅ `test_fetch_papers_returns_valid_papers()`
   - Given: Query "machine learning", limit 10
   - When: `fetch_papers()` is called
   - Then: Returns list of 10 Paper objects with valid data

2. ✅ `test_fetch_papers_handles_timeout()`
   - Given: Mock timeout exception
   - When: `fetch_papers()` is called
   - Then: Raises OpenAlexAPIError with clear message

3. ✅ `test_fetch_papers_handles_http_error()`
   - Given: Mock 503 Service Unavailable
   - When: `fetch_papers()` is called
   - Then: Raises OpenAlexAPIError with status code and details

4. ✅ `test_fetch_papers_retries_on_rate_limit()`
   - Given: Mock 429 Too Many Requests (first 2 tries), 200 (3rd try)
   - When: `fetch_papers()` is called
   - Then: Successfully returns papers after retries

5. ✅ `test_fetch_references_returns_valid_ids()`
   - Given: Valid work_id
   - When: `fetch_references()` is called
   - Then: Returns list of reference Work IDs

6. ✅ `test_fetch_papers_validates_empty_query()`
   - Given: Empty string query
   - When: `fetch_papers()` is called
   - Then: Raises ValueError with clear message

##### Acceptance Criteria
- ✅ All 6 tests pass
- ✅ Test coverage ≥ 85%
- ✅ Can fetch 50 papers in < 5 seconds
- ✅ Handles rate limiting gracefully (retries with backoff)
- ✅ All errors are transparent (no silent failures)
- ✅ Code passes black, isort, mypy checks

---

#### Task 1.1.2: Reference Fetching with Parallel Async

**Assigned**: backend-dev agent
**Priority**: HIGH
**Estimated Effort**: 6 hours
**Dependencies**: Task 1.1.1

##### Technical Design

**Goal**: Efficiently fetch references for multiple papers in parallel using asyncio.

**File**: `backend/app/services/openalex_client.py` (extend)

##### Implementation Specification

```python
async def fetch_all_references(
    self,
    work_ids: list[str],
    max_concurrent: int = 10
) -> dict[str, list[str]]:
    """
    Fetch references for multiple works in parallel.

    Args:
        work_ids: List of OpenAlex Work IDs
        max_concurrent: Max concurrent requests (rate limiting)

    Returns:
        Dict mapping work_id -> list of reference_ids

    Raises:
        OpenAlexAPIError: If fetching fails
    """
    semaphore = asyncio.Semaphore(max_concurrent)

    async def fetch_with_semaphore(work_id: str):
        async with semaphore:
            return work_id, await self.fetch_references(work_id)

    tasks = [fetch_with_semaphore(wid) for wid in work_ids]
    results = await asyncio.gather(*tasks, return_exceptions=True)

    # Transparent error handling
    references_map = {}
    errors = []

    for result in results:
        if isinstance(result, Exception):
            errors.append(result)
        else:
            work_id, refs = result
            references_map[work_id] = refs

    if errors:
        # Surface all errors, don't hide them
        raise OpenAlexAPIError(
            f"Failed to fetch references for {len(errors)} papers. "
            f"Errors: {', '.join(str(e) for e in errors)}",
            status_code=0,
            details={"errors": [str(e) for e in errors]}
        )

    return references_map
```

##### TDD Test Plan

**File**: `backend/tests/test_openalex_client.py` (extend)

**Additional Test Cases**:
1. ✅ `test_fetch_all_references_parallel_success()`
   - Given: 20 work IDs
   - When: `fetch_all_references()` is called
   - Then: Returns dict with all 20 mappings, completes in < 3 seconds

2. ✅ `test_fetch_all_references_handles_partial_failure()`
   - Given: 10 work IDs, 2 fail with API error
   - When: `fetch_all_references()` is called
   - Then: Raises OpenAlexAPIError listing all failures transparently

3. ✅ `test_fetch_all_references_respects_rate_limit()`
   - Given: 50 work IDs, max_concurrent=10
   - When: `fetch_all_references()` is called
   - Then: Never exceeds 10 concurrent requests (verify with mock)

##### Acceptance Criteria
- ✅ All tests pass (including new tests)
- ✅ Can fetch references for 50 papers in < 10 seconds
- ✅ Respects rate limiting (max_concurrent parameter)
- ✅ Transparent error reporting (lists all failures)
- ✅ Test coverage ≥ 85%

---

### Epic 1.2: Citation Network Construction (NetworkX)

**Goal**: Build citation graph from papers and compute community structure.

---

#### Task 1.2.1: Graph Builder (TDD)

**Assigned**: backend-dev agent
**Priority**: CRITICAL
**Estimated Effort**: 8 hours
**Dependencies**: Epic 1.1

##### Technical Design

**File**: `backend/app/services/citation_network.py`

##### Architecture

```mermaid
classDiagram
    class CitationNetworkBuilder {
        -nx.DiGraph graph
        +build_network(papers: List[Paper]) Graph
        +add_paper(paper: Paper) void
        +add_citation(source_id: str, target_id: str) void
        +calculate_communities() dict
        +to_graph_response() GraphResponse
    }

    class Graph {
        +List[Node] nodes
        +List[Link] links
        +GraphMetadata metadata
    }

    CitationNetworkBuilder --> Graph : produces
```

##### Data Flow

```mermaid
sequenceDiagram
    participant Service
    participant Builder as CitationNetworkBuilder
    participant NetworkX

    Service->>Builder: build_network(papers)

    loop For each paper
        Builder->>NetworkX: add_node(paper_id, attrs)
    end

    loop For each citation
        Builder->>NetworkX: add_edge(source, target)
    end

    Builder->>NetworkX: community.louvain_communities()
    NetworkX-->>Builder: community_sets

    Builder->>Builder: to_graph_response()
    Builder-->>Service: GraphResponse
```

##### Implementation Specification

**Key Requirements**:
1. **Directed graph** (citations have direction: A cites B)
2. **Node attributes**: title, cited_by_count, publication_year
3. **Community detection**: Louvain algorithm (best for large graphs)
4. **Validation**: Ensure graph is valid before returning
5. **Performance**: Handle 1000+ nodes efficiently

**Graph Structure**:
```python
# Node: paper_id (str)
# Node attributes: {
#     "title": str,
#     "cited_by_count": int,
#     "publication_year": int,
#     "community": int | None
# }

# Edge: (source_id, target_id)
# Represents: source cites target
```

**Community Detection**:
```python
import networkx as nx
from networkx.algorithms import community

# Convert directed to undirected for community detection
undirected = graph.to_undirected()

# Louvain algorithm (best for citation networks)
communities = community.louvain_communities(undirected)

# Map nodes to community IDs
community_map = {}
for comm_id, nodes in enumerate(communities):
    for node in nodes:
        community_map[node] = comm_id
```

##### TDD Test Plan

**File**: `backend/tests/test_citation_network.py`

**Test Cases**:
1. ✅ `test_build_network_creates_valid_graph()`
   - Given: 10 papers with references
   - When: `build_network()` is called
   - Then: Returns GraphResponse with correct node/link counts

2. ✅ `test_build_network_assigns_communities()`
   - Given: Papers with clear clusters
   - When: `build_network()` is called
   - Then: All nodes have community assignments

3. ✅ `test_build_network_handles_isolated_nodes()`
   - Given: Papers with no references
   - When: `build_network()` is called
   - Then: Includes isolated nodes with community=0

4. ✅ `test_build_network_validates_citation_direction()`
   - Given: Paper A cites Paper B
   - When: Graph is built
   - Then: Edge points from A to B (not B to A)

5. ✅ `test_build_network_handles_empty_input()`
   - Given: Empty list of papers
   - When: `build_network()` is called
   - Then: Raises GraphConstructionError with clear message

6. ✅ `test_build_network_performance_large_graph()`
   - Given: 500 papers with 1000+ citations
   - When: `build_network()` is called
   - Then: Completes in < 5 seconds

##### Acceptance Criteria
- ✅ All 6 tests pass
- ✅ Test coverage ≥ 85%
- ✅ Correctly detects communities (verified with known test data)
- ✅ Handles graphs with 1000+ nodes in < 10 seconds
- ✅ All errors are transparent
- ✅ Code passes black, isort, mypy checks

---

#### Task 1.2.2: Graph Analysis Metrics

**Assigned**: backend-dev agent
**Priority**: MEDIUM
**Estimated Effort**: 4 hours
**Dependencies**: Task 1.2.1

##### Technical Design

**Goal**: Add optional graph analysis metrics (centrality, clustering).

**File**: `backend/app/services/citation_network.py` (extend)

##### Implementation Specification

```python
def calculate_metrics(self) -> dict:
    """
    Calculate graph analysis metrics.

    Returns:
        dict with:
        - degree_centrality: dict[str, float]
        - betweenness_centrality: dict[str, float]
        - clustering_coefficient: float
    """
    return {
        "degree_centrality": nx.degree_centrality(self.graph),
        "betweenness_centrality": nx.betweenness_centrality(self.graph),
        "clustering_coefficient": nx.average_clustering(self.graph.to_undirected()),
    }
```

##### TDD Test Plan

**Additional Test Cases**:
1. ✅ `test_calculate_metrics_returns_valid_centralities()`
2. ✅ `test_calculate_metrics_performance()`

##### Acceptance Criteria
- ✅ Tests pass, coverage maintained ≥ 85%
- ✅ Metrics calculated correctly (verify with known test graph)

---

### Epic 1.3: FastAPI Endpoints Implementation

**Goal**: Implement `/api/search` endpoint with full request/response validation.

---

#### Task 1.3.1: /search Endpoint (TDD)

**Assigned**: backend-dev agent
**Priority**: CRITICAL
**Estimated Effort**: 6 hours
**Dependencies**: Epic 1.1, Epic 1.2

##### Technical Design

**File**: `backend/app/api/routes.py` (replace stub)

##### API Specification

**Endpoint**: `GET /api/search`

**Query Parameters**:
| Parameter | Type | Required | Default | Validation |
|-----------|------|----------|---------|------------|
| query | string | Yes | - | min_length=1, max_length=200 |
| limit | integer | No | 50 | 1 ≤ limit ≤ 100 |

**Success Response** (200):
```json
{
  "nodes": [...],
  "links": [...],
  "metadata": {
    "total_nodes": 50,
    "total_links": 120,
    "communities": 5
  }
}
```

**Error Responses**:
- **400 Bad Request**: Invalid query parameter
- **503 Service Unavailable**: OpenAlex API error
- **500 Internal Server Error**: Graph construction error

##### Implementation Specification

```python
from fastapi import APIRouter, HTTPException, Query

from app.models.schemas import GraphResponse
from app.services.openalex_client import OpenAlexClient, OpenAlexAPIError
from app.services.citation_network import CitationNetworkBuilder, GraphConstructionError

router = APIRouter()


@router.get("/search", response_model=GraphResponse)
async def search_papers(
    query: str = Query(..., min_length=1, max_length=200, description="Search query"),
    limit: int = Query(50, ge=1, le=100, description="Number of papers to return")
):
    """
    Search academic papers and build citation network.

    Process:
    1. Fetch top N papers from OpenAlex
    2. Fetch references for each paper
    3. Build citation graph with NetworkX
    4. Detect communities (Louvain algorithm)
    5. Return graph data

    Raises:
        HTTPException: 400 (invalid params), 503 (API error), 500 (internal error)
    """
    try:
        # 1. Fetch papers
        client = OpenAlexClient()
        papers = await client.fetch_papers(query, limit)

        if not papers:
            return GraphResponse(
                nodes=[],
                links=[],
                metadata={"total_nodes": 0, "total_links": 0, "communities": 0}
            )

        # 2. Build citation network
        builder = CitationNetworkBuilder()
        graph_response = builder.build_network(papers)

        return graph_response

    except OpenAlexAPIError as e:
        # Transparent API error
        raise HTTPException(
            status_code=503,
            detail=f"Failed to fetch papers from OpenAlex: {e.message}. {e.details or ''}"
        )
    except GraphConstructionError as e:
        # Transparent graph error
        raise HTTPException(
            status_code=500,
            detail=f"Failed to build citation network: {e.message}. {e.details or ''}"
        )
    except Exception as e:
        # Unexpected error (still transparent)
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )
```

##### TDD Test Plan

**File**: `backend/tests/test_api_search.py`

**Test Cases**:
1. ✅ `test_search_returns_valid_graph()`
   - Given: Query "deep learning", limit 10
   - When: GET /api/search?query=deep%20learning&limit=10
   - Then: Returns 200 with valid GraphResponse

2. ✅ `test_search_validates_query_required()`
   - Given: No query parameter
   - When: GET /api/search
   - Then: Returns 422 (Unprocessable Entity)

3. ✅ `test_search_validates_limit_range()`
   - Given: limit=150 (exceeds max)
   - When: GET /api/search?query=test&limit=150
   - Then: Returns 422

4. ✅ `test_search_handles_openalex_error()`
   - Given: Mock OpenAlexAPIError
   - When: GET /api/search?query=test
   - Then: Returns 503 with transparent error message

5. ✅ `test_search_handles_empty_results()`
   - Given: Query returns 0 papers
   - When: GET /api/search?query=nonexistent
   - Then: Returns 200 with empty graph

6. ✅ `test_search_integration_end_to_end()`
   - Given: Real OpenAlex API call (integration test)
   - When: GET /api/search?query=machine%20learning&limit=20
   - Then: Returns 200 with valid graph data in < 10 seconds

##### Acceptance Criteria
- ✅ All 6 tests pass
- ✅ Test coverage ≥ 85% (including integration test)
- ✅ Response time < 10 seconds for 50 papers
- ✅ All errors are transparent (no silent failures)
- ✅ Swagger UI documentation is complete
- ✅ Code passes black, isort, mypy checks

---

#### Task 1.3.2: API Documentation Enhancement

**Assigned**: backend-dev agent
**Priority**: MEDIUM
**Estimated Effort**: 2 hours
**Dependencies**: Task 1.3.1

##### Technical Design

**Goal**: Enhance OpenAPI/Swagger documentation with examples and descriptions.

**File**: `backend/app/api/routes.py` (enhance docstrings)

##### Implementation

```python
@router.get(
    "/search",
    response_model=GraphResponse,
    summary="Search papers and build citation network",
    description="""
    Search academic papers by query and construct a citation network graph.

    **Process**:
    1. Fetch top N papers from OpenAlex API
    2. Fetch references for each paper
    3. Build directed citation graph
    4. Detect communities using Louvain algorithm
    5. Return nodes, links, and metadata

    **Performance**: Typically completes in 3-10 seconds for 50 papers.

    **Rate Limiting**: OpenAlex polite pool (no strict limits).
    """,
    responses={
        200: {
            "description": "Citation network graph",
            "content": {
                "application/json": {
                    "example": {
                        "nodes": [
                            {
                                "id": "W2123456789",
                                "title": "Deep Learning",
                                "cited_by_count": 1500,
                                "publication_year": 2015,
                                "community": 0
                            }
                        ],
                        "links": [
                            {"source": "W2123456789", "target": "W2987654321"}
                        ],
                        "metadata": {
                            "total_nodes": 50,
                            "total_links": 120,
                            "communities": 5
                        }
                    }
                }
            }
        },
        503: {
            "description": "OpenAlex API error",
            "content": {
                "application/json": {
                    "example": {
                        "detail": "Failed to fetch papers from OpenAlex: Connection timeout"
                    }
                }
            }
        }
    }
)
async def search_papers(...):
    ...
```

##### Acceptance Criteria
- ✅ Swagger UI shows complete documentation
- ✅ Examples are accurate and helpful
- ✅ Error responses documented

---

### Epic 1.4: Code Review & Optimization

**Goal**: Comprehensive code review to ensure quality, compliance, and performance.

---

#### Task 1.4.1: Backend Code Review

**Assigned**: reviewer agent
**Priority**: CRITICAL
**Estimated Effort**: 4 hours
**Dependencies**: All previous tasks in Phase 1

##### Review Checklist

**File**: `.claude/docs/reviews/phase-1-backend-review.md`

**Review Criteria**:

1. **DRY Compliance**
   - ❌ No code duplication
   - ❌ No redundant files
   - ✅ Shared logic extracted to utilities

2. **KISS Compliance**
   - ✅ Simplest viable implementation
   - ❌ No over-engineering
   - ✅ Clear, maintainable code patterns

3. **TDD Compliance**
   - ✅ All features have tests written first
   - ✅ Test coverage ≥ 80% (target: 85%)
   - ✅ Tests follow Red → Green → Refactor

4. **Transparent Error Handling**
   - ❌ ZERO silent failures
   - ✅ All errors surfaced with clear messages
   - ✅ Error messages include context and fix suggestions

5. **Code Quality**
   - ✅ Passes black formatting
   - ✅ Passes isort import sorting
   - ✅ Passes mypy type checking
   - ✅ No security vulnerabilities (no hardcoded secrets)

6. **Performance**
   - ✅ `/api/search` completes in < 10s for 50 papers
   - ✅ Parallel async requests implemented correctly
   - ✅ No N+1 query problems

7. **Documentation**
   - ✅ All functions have docstrings
   - ✅ Complex algorithms have comments
   - ✅ API documentation complete in Swagger

##### Review Process

```mermaid
flowchart TD
    A[Start Review] --> B{DRY Check}
    B -->|Violations| C[Reject: Refactor to DRY]
    B -->|Pass| D{KISS Check}
    D -->|Over-engineered| E[Reject: Simplify]
    D -->|Pass| F{TDD Check}
    F -->|Coverage < 80%| G[Reject: Add tests]
    F -->|Pass| H{Error Handling Check}
    H -->|Silent failures| I[Reject: Fix errors]
    H -->|Pass| J{Code Quality Check}
    J -->|Linting fails| K[Reject: Fix formatting]
    J -->|Pass| L{Performance Check}
    L -->|Too slow| M[Reject: Optimize]
    L -->|Pass| N[Approve]

    C --> A
    E --> A
    G --> A
    I --> A
    K --> A
    M --> A
```

##### Acceptance Criteria
- ✅ All 7 review criteria pass
- ✅ Review report generated to `.claude/docs/reviews/phase-1-backend-review.md`
- ✅ All identified issues resolved
- ✅ Final test coverage ≥ 85%
- ✅ Ready for Phase 2 (Frontend) integration

---

## 3. Multi-Agent Workflow & Orchestration

### Agent Roles and Responsibilities

```mermaid
graph TD
    A[User Request] --> B[Main Agent]
    B --> C{Task Type?}

    C -->|Architecture Design| D[planner agent]
    C -->|Research| E[researcher agent]
    C -->|Backend Code| F[backend-dev agent]
    C -->|Frontend Code| G[frontend-dev agent]
    C -->|Code Review| H[reviewer agent]

    D --> I[.claude/docs/specs/]
    E --> J[.claude/docs/research/]
    F --> K[backend/]
    G --> L[frontend/]
    H --> M[.claude/docs/reviews/]

    I --> N[File System Communication]
    J --> N
    K --> N
    L --> N
    M --> N

    N --> O[Next Agent Reads Files]
    O --> B
```

### Workflow for Phase 0 Completion

```mermaid
sequenceDiagram
    participant User
    participant Main as Main Agent
    participant Planner
    participant BackendDev as backend-dev
    participant FrontendDev as frontend-dev
    participant Reviewer

    User->>Main: Complete Phase 0

    Main->>Planner: Create detailed plan
    Planner->>Planner: Write phase-0-completion-and-phase-1-plan.md
    Planner-->>Main: Spec ready

    Main->>BackendDev: Task 0.2: Docker config
    BackendDev->>BackendDev: Create Dockerfiles + docker-compose.yml
    BackendDev-->>Main: Docker files ready

    Main->>BackendDev: Task 0.3: Backend skeleton
    BackendDev->>BackendDev: TDD: Write test_health.py (Red)
    BackendDev->>BackendDev: Implement FastAPI app (Green)
    BackendDev->>BackendDev: Run pytest, verify coverage
    BackendDev-->>Main: Backend skeleton ready

    Main->>FrontendDev: Task 0.4: Frontend skeleton
    FrontendDev->>FrontendDev: TDD: Write page.test.tsx (Red)
    FrontendDev->>FrontendDev: Implement Next.js app (Green)
    FrontendDev->>FrontendDev: Run jest, verify Rams compliance
    FrontendDev-->>Main: Frontend skeleton ready

    Main->>Reviewer: Task 0.5: Integration review
    Reviewer->>Reviewer: Verify docker-compose up works
    Reviewer->>Reviewer: Check test coverage ≥ 80%
    Reviewer->>Reviewer: Validate Rams design
    Reviewer->>Reviewer: Write review report
    Reviewer-->>Main: Phase 0 approved ✅

    Main-->>User: Phase 0 complete, ready for Phase 1
```

### Workflow for Phase 1 Epic 1.1

```mermaid
sequenceDiagram
    participant Main as Main Agent
    participant Planner
    participant BackendDev as backend-dev
    participant Reviewer

    Main->>Planner: Epic 1.1: OpenAlex Integration
    Planner->>Planner: Read phase-1-plan.md
    Planner->>Planner: Design OpenAlexClient architecture
    Planner->>Planner: Write openalex-integration-spec.md
    Planner-->>Main: Spec ready

    Main->>BackendDev: Task 1.1.1: Implement client
    BackendDev->>BackendDev: Read openalex-integration-spec.md

    Note over BackendDev: TDD Cycle 1: fetch_papers
    BackendDev->>BackendDev: Write test_fetch_papers_returns_valid_papers (Red)
    BackendDev->>BackendDev: Run pytest → FAIL ✅
    BackendDev->>BackendDev: Implement fetch_papers() (Green)
    BackendDev->>BackendDev: Run pytest → PASS ✅
    BackendDev->>BackendDev: Refactor, optimize

    Note over BackendDev: TDD Cycle 2: error handling
    BackendDev->>BackendDev: Write test_fetch_papers_handles_timeout (Red)
    BackendDev->>BackendDev: Run pytest → FAIL ✅
    BackendDev->>BackendDev: Implement error handling (Green)
    BackendDev->>BackendDev: Run pytest → PASS ✅

    Note over BackendDev: TDD Cycle 3-6: remaining tests
    BackendDev->>BackendDev: Complete all 6 test cases
    BackendDev->>BackendDev: Run pytest --cov → 85%+ ✅
    BackendDev-->>Main: Task 1.1.1 complete

    Main->>BackendDev: Task 1.1.2: Parallel fetching
    BackendDev->>BackendDev: Write test_fetch_all_references_parallel (Red)
    BackendDev->>BackendDev: Implement with asyncio.gather (Green)
    BackendDev->>BackendDev: Run tests, verify performance
    BackendDev-->>Main: Task 1.1.2 complete

    Main->>Reviewer: Review Epic 1.1
    Reviewer->>Reviewer: Read spec + code
    Reviewer->>Reviewer: Verify DRY, KISS, transparent errors
    Reviewer->>Reviewer: Check test coverage ≥ 85%
    Reviewer->>Reviewer: Write openalex-integration-review.md
    Reviewer-->>Main: Epic 1.1 approved ✅
```

### File Communication Protocol

#### Specification Files
**Path**: `.claude/docs/specs/{feature}-spec.md`

**Purpose**: Architectural plans written by planner agent, read by implementation agents.

**Format**:
```markdown
# {Feature Name} - Design Specification

## Feature Overview
[High-level description]

## Technical Solution
[Architecture, data models, API design]

## Acceptance Criteria
[Testable, measurable criteria]

## Task Breakdown
[Specific tasks with agent assignments]
```

**Example Files**:
- `openalex-integration-spec.md`
- `citation-network-spec.md`
- `search-endpoint-spec.md`

#### Review Files
**Path**: `.claude/docs/reviews/{date}-{feature}-review.md`

**Purpose**: Code review reports written by reviewer agent.

**Format**:
```markdown
# {Feature} Code Review

**Date**: YYYY-MM-DD
**Reviewer**: reviewer agent
**Status**: ✅ Approved / ❌ Rejected

## Summary
[1-2 sentence summary]

## Review Checklist
- [ ] DRY Compliance
- [ ] KISS Compliance
- [ ] TDD Coverage ≥ 80%
- [ ] Transparent Error Handling
- [ ] Code Quality (formatting, typing)

## Findings
### ✅ Strengths
### ⚠️ Issues Found
### 📋 Action Items

## Decision
[Approve or request changes]
```

#### Communication Examples

**Example 1: Planner → Backend-dev**
```bash
# Planner writes
.claude/docs/specs/openalex-integration-spec.md

# Backend-dev reads
Read: .claude/docs/specs/openalex-integration-spec.md
Implement: backend/app/services/openalex_client.py
Write tests: backend/tests/test_openalex_client.py
```

**Example 2: Backend-dev → Reviewer**
```bash
# Backend-dev completes implementation
backend/app/services/openalex_client.py
backend/tests/test_openalex_client.py

# Reviewer reads
Read spec: .claude/docs/specs/openalex-integration-spec.md
Read code: backend/app/services/openalex_client.py
Read tests: backend/tests/test_openalex_client.py
Write review: .claude/docs/reviews/2025-12-27-openalex-integration-review.md
```

---

## 4. Acceptance Criteria & Checkpoints

### Phase 0 Completion Criteria

**Must have ALL of the following**:

1. **Docker Infrastructure** ✅
   - [ ] `docker-compose.yml` exists and is valid
   - [ ] `backend/Dockerfile` exists
   - [ ] `frontend/Dockerfile` exists
   - [ ] `docker-compose up -d` starts both services
   - [ ] Backend accessible at http://localhost:8000
   - [ ] Frontend accessible at http://localhost:3000

2. **Backend Skeleton** ✅
   - [ ] FastAPI app structure complete
   - [ ] `/api/health` endpoint returns 200
   - [ ] Swagger UI accessible at http://localhost:8000/docs
   - [ ] All tests pass: `pytest tests/ -v`
   - [ ] Test coverage ≥ 80%
   - [ ] Code formatted: `black --check app/ tests/`

3. **Frontend Skeleton** ✅
   - [ ] Next.js app structure complete
   - [ ] Home page renders correctly
   - [ ] Design follows Rams principles (no gradients, no shadows)
   - [ ] Colors: White (#FFFFFF), Grey (#333333), Orange (#FF4400)
   - [ ] All tests pass: `npm test`
   - [ ] Test coverage ≥ 80%

4. **Integration** ✅
   - [ ] Backend and frontend can communicate
   - [ ] CORS configured correctly
   - [ ] Both services pass health checks
   - [ ] No linting errors in either codebase

### Phase 1 Epic Completion Criteria

#### Epic 1.1: OpenAlex Integration ✅
- [ ] Can fetch 50 papers from OpenAlex in < 5s
- [ ] Can fetch references for 50 papers in < 10s
- [ ] All API errors are transparent (no silent failures)
- [ ] Handles rate limiting gracefully (retries)
- [ ] Test coverage ≥ 85%
- [ ] Passes reviewer agent approval

#### Epic 1.2: Citation Network ✅
- [ ] Builds valid NetworkX graph from papers
- [ ] Detects communities using Louvain algorithm
- [ ] Handles 1000+ nodes efficiently (< 10s)
- [ ] Graph structure is correct (directed edges)
- [ ] Test coverage ≥ 85%
- [ ] Passes reviewer agent approval

#### Epic 1.3: FastAPI Endpoints ✅
- [ ] `/api/search` endpoint fully functional
- [ ] Response time < 10s for 50 papers
- [ ] Input validation works (query, limit)
- [ ] Error responses are transparent
- [ ] Swagger documentation complete
- [ ] Test coverage ≥ 85%
- [ ] Passes integration tests

#### Epic 1.4: Code Review ✅
- [ ] Zero DRY violations
- [ ] Zero KISS violations
- [ ] Zero silent failures
- [ ] Overall test coverage ≥ 85%
- [ ] All code quality checks pass
- [ ] Performance targets met
- [ ] Review report approved by reviewer agent

---

## 5. Risk Analysis & Mitigation

### Technical Risks

#### Risk 1: OpenAlex API Rate Limiting
**Probability**: Medium
**Impact**: High
**Description**: OpenAlex may throttle requests if we exceed polite pool limits (recommended < 10 req/s).

**Mitigation**:
1. ✅ Implement exponential backoff retry (max 3 attempts)
2. ✅ Use asyncio.Semaphore to limit concurrent requests (max 10)
3. ✅ Add request logging to monitor rate
4. 🔮 Future: Implement Redis caching for repeat queries

**Detection**: Monitor for 429 Too Many Requests responses

---

#### Risk 2: Large Graph Performance
**Probability**: Medium
**Impact**: Medium
**Description**: Graphs with 1000+ nodes may be slow to compute or render.

**Mitigation**:
1. ✅ Optimize NetworkX community detection (Louvain is O(n log n))
2. ✅ Set hard limit of 100 papers per request
3. 🔮 Phase 2: Server-side layout computation
4. 🔮 Phase 2: WebGL rendering for large graphs

**Detection**: Performance tests with 500+ node graphs

---

#### Risk 3: Silent Failures in Error Handling
**Probability**: Low (if CLAUDE.md followed)
**Impact**: CRITICAL
**Description**: Developers might accidentally hide errors with try/except fallbacks.

**Mitigation**:
1. ✅ MANDATORY code review by reviewer agent
2. ✅ Explicit "transparent error handling" tests
3. ✅ Pre-commit hooks enforce test coverage
4. ✅ Zero tolerance policy in code reviews

**Detection**: Reviewer agent checks every try/except block

---

#### Risk 4: Docker Networking Issues
**Probability**: Low
**Impact**: Medium
**Description**: Frontend may fail to connect to backend in Docker Compose.

**Mitigation**:
1. ✅ Use Docker Compose networking (service names)
2. ✅ Configure CORS for both localhost and service names
3. ✅ Health checks in docker-compose.yml
4. ✅ Integration test in Task 0.5

**Detection**: `docker-compose up` verification step

---

#### Risk 5: Test Coverage Blind Spots
**Probability**: Medium
**Impact**: Medium
**Description**: Some edge cases may not be covered by tests.

**Mitigation**:
1. ✅ TDD enforced (tests written first)
2. ✅ Coverage threshold ≥ 80% (pytest fails below)
3. ✅ Reviewer agent validates test quality
4. ✅ Integration tests for end-to-end flows

**Detection**: pytest-cov reports

---

### Project Risks

#### Risk 6: Scope Creep
**Probability**: High
**Impact**: High
**Description**: Adding features beyond MVP scope (e.g., user auth, advanced analytics).

**Mitigation**:
1. ✅ Strict adherence to ROADMAP.md phases
2. ✅ Planner agent validates feature requests against scope
3. ✅ "Future Enhancements" section for deferred ideas
4. ✅ KISS principle prevents over-engineering

**Detection**: Any feature not in ROADMAP.md triggers warning

---

#### Risk 7: Context Overflow
**Probability**: Medium
**Impact**: Medium
**Description**: Context window exceeds 100k tokens during Phase 1.

**Mitigation**:
1. ✅ Update PROGRESS.md regularly
2. ✅ Document & Clear strategy when context > 100k
3. ✅ Keep specs concise and focused
4. ✅ Archive completed reviews to separate files

**Detection**: Monitor `/context` command

---

## 6. Testing Strategy

### Unit Testing

**Backend**:
```bash
# Run all unit tests
pytest backend/tests/ -v

# With coverage
pytest backend/tests/ --cov=app --cov-report=term-missing --cov-report=html

# Fail if coverage < 80%
pytest backend/tests/ --cov=app --cov-fail-under=80
```

**Frontend**:
```bash
# Run all unit tests
npm test

# With coverage
npm test -- --coverage

# Watch mode (development)
npm test -- --watch
```

### Integration Testing

**Backend Integration Tests**:
```python
# tests/integration/test_search_integration.py

@pytest.mark.integration
async def test_search_endpoint_real_openalex():
    """
    Integration test with real OpenAlex API.
    Verifies end-to-end flow.
    """
    client = TestClient(app)
    response = client.get("/api/search?query=machine%20learning&limit=10")

    assert response.status_code == 200
    data = response.json()
    assert len(data["nodes"]) <= 10
    assert "metadata" in data
```

Run with:
```bash
pytest backend/tests/integration/ -v -m integration
```

### End-to-End Testing

**Docker Compose E2E Test**:
```bash
#!/bin/bash
# tests/e2e/test_docker_compose.sh

# Start services
docker-compose up -d

# Wait for health
sleep 10

# Test backend
curl -f http://localhost:8000/api/health || exit 1

# Test frontend
curl -f http://localhost:3000 || exit 1

# Test search endpoint
curl -f "http://localhost:8000/api/search?query=test&limit=5" || exit 1

# Cleanup
docker-compose down

echo "✅ E2E tests passed"
```

### Performance Testing

**Backend Performance Benchmarks**:
```python
# tests/performance/test_performance.py

def test_search_performance_50_papers(benchmark):
    """Search for 50 papers should complete in < 10 seconds."""
    def search():
        client = TestClient(app)
        return client.get("/api/search?query=deep%20learning&limit=50")

    result = benchmark(search)
    assert result.elapsed_time < 10.0
```

### Test Coverage Targets

| Component | Target | Measured By |
|-----------|--------|-------------|
| Backend Services | ≥ 85% | pytest-cov |
| Backend API Routes | ≥ 80% | pytest-cov |
| Frontend Components | ≥ 80% | jest --coverage |
| Frontend Utilities | ≥ 85% | jest --coverage |
| Overall Backend | ≥ 85% | pytest-cov |
| Overall Frontend | ≥ 80% | jest --coverage |

---

## 7. Performance Considerations

### Backend Performance Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| `/api/search` (50 papers) | < 10 seconds | Integration test |
| Fetch 50 papers (OpenAlex) | < 5 seconds | Unit test |
| Fetch 50 references (parallel) | < 10 seconds | Unit test |
| Build NetworkX graph (500 nodes) | < 5 seconds | Performance test |
| Community detection (1000 nodes) | < 3 seconds | Performance test |

### Frontend Performance Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| Initial page load | < 2 seconds | Lighthouse |
| Graph rendering (100 nodes) | 60 FPS | Browser DevTools |
| Graph rendering (1000 nodes) | 30 FPS | Browser DevTools |
| Search interaction latency | < 100ms | User testing |

### Optimization Strategies

**Backend**:
1. ✅ Async HTTP requests (httpx)
2. ✅ Parallel reference fetching (asyncio.gather)
3. ✅ Efficient graph algorithms (NetworkX Louvain)
4. 🔮 Redis caching (Phase 3)
5. 🔮 Server-side layout computation (Phase 5)

**Frontend**:
1. ✅ Next.js optimizations (automatic code splitting)
2. 🔮 WebGL rendering for large graphs (Phase 2)
3. 🔮 Virtualization for node lists (Phase 2)
4. 🔮 Debounced search input (Phase 2)

---

## 8. References & Dependencies

### External APIs
- **OpenAlex API**: https://docs.openalex.org/
  - No API key required (polite pool)
  - Recommended: < 10 requests/second
  - Endpoints: `/works`, `/works/{id}`

### Python Libraries
- **FastAPI**: https://fastapi.tiangolo.com/
- **NetworkX**: https://networkx.org/documentation/stable/
- **httpx**: https://www.python-httpx.org/
- **pytest**: https://docs.pytest.org/

### JavaScript Libraries
- **Next.js**: https://nextjs.org/docs
- **React**: https://react.dev/
- **react-force-graph-2d**: https://github.com/vasturiano/react-force-graph

### Design References
- **Dieter Rams' 10 Principles**: https://www.vitsoe.com/us/about/good-design
- **Braun Design Archive**: https://www.braun.com/en-us/design

### Internal Documentation
- **CLAUDE.md**: Project constitution
- **ROADMAP.md**: Full project roadmap
- **docs/api/README.md**: API documentation
- **docs/diagrams/**: Mermaid architecture diagrams

---

## 9. Next Steps & Handoff

### Immediate Actions (Phase 0 Completion)

**For backend-dev agent**:
1. Execute Task 0.2: Create Docker configuration
   - Read this spec section 1.2
   - Create `docker-compose.yml`
   - Create `backend/Dockerfile`
   - Verify with `docker-compose up -d`

2. Execute Task 0.3: Create backend skeleton
   - Read this spec section 1.3
   - Follow TDD: write tests first
   - Implement FastAPI app
   - Verify all tests pass

**For frontend-dev agent**:
1. Execute Task 0.4: Create frontend skeleton
   - Read this spec section 1.4
   - Follow TDD: write tests first
   - Implement Next.js app with Rams-compliant design
   - Verify design compliance (no gradients, no shadows)

**For reviewer agent**:
1. Execute Task 0.5: Integration verification
   - Read this spec section 1.5
   - Verify docker-compose works
   - Check test coverage ≥ 80%
   - Validate Rams compliance
   - Write approval report

### Phase 1 Kickoff Prerequisites

**Before starting Phase 1, verify**:
- ✅ Phase 0 100% complete (all checkpoints passed)
- ✅ Docker Compose running successfully
- ✅ Backend test coverage ≥ 80%
- ✅ Frontend test coverage ≥ 80%
- ✅ Reviewer agent approval received

**Phase 1 Start Process**:
1. Main agent reads this spec (section 2)
2. Planner agent creates detailed Epic 1.1 spec
3. Backend-dev agent begins TDD implementation
4. Iterative cycles: TDD → Review → Refactor

---

## 10. Appendix

### A. TDD Workflow Diagram

```mermaid
graph TD
    A[Start Epic] --> B[Read Spec]
    B --> C[Identify Test Case]

    subgraph "Red Phase"
        C --> D[Write Failing Test]
        D --> E[Run pytest]
        E --> F{Test Fails?}
        F -->|No - Error!| G[Debug: Test should fail]
        G --> D
        F -->|Yes ✅| H[Red Phase Complete]
    end

    subgraph "Green Phase"
        H --> I[Implement Minimal Code]
        I --> J[Run pytest]
        J --> K{Test Passes?}
        K -->|No| L[Debug Implementation]
        L --> I
        K -->|Yes ✅| M[Green Phase Complete]
    end

    subgraph "Refactor Phase"
        M --> N[Optimize Code]
        N --> O[Run pytest]
        O --> P{Still Passes?}
        P -->|No| Q[Fix Regression]
        Q --> N
        P -->|Yes ✅| R[Refactor Complete]
    end

    R --> S{More Test Cases?}
    S -->|Yes| C
    S -->|No| T[Epic Complete]
```

### B. Error Handling Examples

**❌ Silent Failure (FORBIDDEN)**:
```python
try:
    papers = fetch_papers(query)
except:
    papers = []  # ERROR: Hides the problem!
```

**✅ Transparent Error Handling**:
```python
try:
    papers = await fetch_papers(query)
except httpx.TimeoutError as e:
    raise OpenAlexAPIError(
        message=f"Request timeout after 30s for query '{query}'",
        details="OpenAlex API may be experiencing high load. Try again in a few minutes.",
        status_code=0
    )
except httpx.HTTPStatusError as e:
    raise OpenAlexAPIError(
        message=f"OpenAlex API returned {e.response.status_code} for query '{query}'",
        details=f"Response: {e.response.text}",
        status_code=e.response.status_code
    )
```

### C. Rams Design Checklist

**Before approving any frontend component**:
- [ ] Colors: Only white (#FFFFFF, #F5F5F5), grey (#333333, #666666, #999999), orange (#FF4400)
- [ ] No gradients
- [ ] No shadows (box-shadow, text-shadow)
- [ ] No border-radius > 2px
- [ ] Grid-based layout (clear structure)
- [ ] Generous whitespace
- [ ] Simple geometric shapes (rectangles, circles)
- [ ] High functional intelligibility (purpose is obvious)
- [ ] No decorative elements
- [ ] Typography: System fonts, clear hierarchy

### D. Git Workflow (Future)

**Branch Strategy**:
```
main (production)
  └── develop
       ├── feature/openalex-integration
       ├── feature/citation-network
       └── feature/search-endpoint
```

**Commit Messages**:
```bash
# Format: <type>: <description>

feat: implement OpenAlex API client with retry logic
test: add integration tests for /api/search endpoint
fix: correct community detection algorithm
docs: update API documentation for /search
refactor: extract graph builder to separate service
```

---

## Document Metadata

**Version**: 1.0.0
**Last Updated**: 2025-12-27
**Author**: Architecture Planner Agent
**Reviewed By**: Pending
**Status**: ✅ Ready for Implementation

**Change Log**:
- 2025-12-27: Initial comprehensive plan created

---

**End of Specification**
