# Phase 3: Integration, Docker & Deployment Preparation - Design Specification

## Feature Overview

Phase 3 focuses on system integration, containerization, and production deployment preparation for the Academic Paper Analysis Tool. With Phases 1-2 complete (backend core services, frontend UI components), this phase ensures the entire stack runs cohesively in Docker containers, passes end-to-end testing, and is production-ready.

**Business Value**:
- Seamless deployment to any environment (development, staging, production)
- Automated quality gates prevent regressions
- Reliable end-to-end user experience validated before launch

**Current State**: Phase 2 Complete - All unit/integration tests passing, Docker Compose pending

## Technical Solution

### Architecture Design

Phase 3 transforms individually tested components into a unified, containerized system:

**Integration Layers**:
1. **Docker Layer**: Multi-stage builds for backend/frontend, orchestrated via Docker Compose
2. **Network Layer**: Internal bridge network for service communication, exposed ports for external access
3. **Testing Layer**: End-to-end tests validate complete user journeys across services
4. **Deployment Layer**: Production-ready configuration with environment management

**Workflow** (see Mermaid diagram: `docs/diagrams/phase3-integration-architecture.mermaid`):
```
Development → Docker Build → Docker Compose Up → E2E Tests → Staging Deploy → Production
```

### Data Models

#### Docker Compose Services

**Backend Service** (`paper-analysis-backend`):
```yaml
service:
  name: backend
  image: paper-analysis-backend:latest
  build:
    context: ./backend
    dockerfile: Dockerfile
  ports:
    - "8000:8000"
  environment:
    - LOG_LEVEL=info
    - OPENALEX_USER_AGENT=AcademicPaperAnalysis/1.0
  healthcheck:
    test: ["CMD", "curl", "-f", "http://localhost:8000/api/health"]
    interval: 10s
    timeout: 5s
    retries: 3
```

**Frontend Service** (`paper-analysis-frontend`):
```yaml
service:
  name: frontend
  image: paper-analysis-frontend:latest
  build:
    context: ./frontend
    dockerfile: Dockerfile
  ports:
    - "3000:3000"
  environment:
    - NEXT_PUBLIC_API_URL=http://backend:8000
  depends_on:
    backend:
      condition: service_healthy
```

#### Environment Configuration

**Development** (`.env.development`):
```env
NODE_ENV=development
LOG_LEVEL=debug
BACKEND_PORT=8000
FRONTEND_PORT=3000
OPENALEX_USER_AGENT=AcademicPaperAnalysis/1.0 (dev)
```

**Production** (`.env.production`):
```env
NODE_ENV=production
LOG_LEVEL=info
BACKEND_PORT=8000
FRONTEND_PORT=80
OPENALEX_USER_AGENT=AcademicPaperAnalysis/1.0 (mailto:your@email.com)
```

### Docker Architecture

#### Backend Dockerfile (Multi-Stage)

```dockerfile
# Stage 1: Builder
FROM python:3.10-slim as builder

WORKDIR /app

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install dependencies
COPY requirements.txt .
RUN pip wheel --no-cache-dir --wheel-dir /app/wheels -r requirements.txt

# Stage 2: Runtime
FROM python:3.10-slim

WORKDIR /app

# Install runtime dependencies
COPY --from=builder /app/wheels /wheels
RUN pip install --no-cache /wheels/*

# Copy application code
COPY app/ ./app/

# Create non-root user
RUN useradd -m -u 1000 appuser && chown -R appuser:appuser /app
USER appuser

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD python -c "import httpx; httpx.get('http://localhost:8000/api/health')" || exit 1

# Start application
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

**Image Size Target**: < 200 MB (optimized via slim base, multi-stage build)

#### Frontend Dockerfile (Multi-Stage)

```dockerfile
# Stage 1: Dependencies
FROM node:18-alpine as deps

WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci --only=production

# Stage 2: Builder
FROM node:18-alpine as builder

WORKDIR /app

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy source code
COPY . .

# Build Next.js app
RUN npm run build

# Stage 3: Runtime
FROM node:18-alpine

WORKDIR /app

# Copy built app and dependencies
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs && \
    chown -R nextjs:nodejs /app
USER nextjs

# Expose port
EXPOSE 3000

# Start application
CMD ["node", "server.js"]
```

**Image Size Target**: < 150 MB (optimized via alpine, standalone output)

#### Docker Compose Configuration

**File**: `docker-compose.yml`

```yaml
version: '3.8'

services:
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: paper-analysis-backend
    image: paper-analysis-backend:latest
    ports:
      - "${BACKEND_PORT:-8000}:8000"
    environment:
      - LOG_LEVEL=${LOG_LEVEL:-info}
      - OPENALEX_USER_AGENT=${OPENALEX_USER_AGENT:-AcademicPaperAnalysis/1.0}
    healthcheck:
      test: ["CMD-SHELL", "curl -f http://localhost:8000/api/health || exit 1"]
      interval: 10s
      timeout: 5s
      retries: 3
      start_period: 10s
    networks:
      - app-network
    restart: unless-stopped

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
      args:
        - NEXT_PUBLIC_API_URL=http://backend:8000
    container_name: paper-analysis-frontend
    image: paper-analysis-frontend:latest
    ports:
      - "${FRONTEND_PORT:-3000}:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://backend:8000
    depends_on:
      backend:
        condition: service_healthy
    networks:
      - app-network
    restart: unless-stopped

networks:
  app-network:
    driver: bridge
```

**Volume Mounts for Development** (optional `docker-compose.dev.yml` override):
```yaml
version: '3.8'

services:
  backend:
    volumes:
      - ./backend/app:/app/app:ro
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

  frontend:
    volumes:
      - ./frontend/src:/app/src:ro
    command: npm run dev
```

### API Design

No new API endpoints in Phase 3. Focus is on integration of existing endpoints:
- **Backend**: `/api/health`, `/api/search` (from Phase 1)
- **Frontend**: Consumes backend via `NEXT_PUBLIC_API_URL`

### Error Handling Strategy

#### Docker Health Check Failures

**Scenario**: Backend container fails health check
- **Detection**: Docker marks container as unhealthy after 3 failed retries
- **Message**: "Backend service unhealthy - health check failed 3 times"
- **User Action**: Check backend logs `docker-compose logs backend`
- **Mitigation**: Increase `start_period` to 30s if cold start is slow

**Scenario**: Frontend cannot reach backend
- **Detection**: Frontend API calls timeout or return network errors
- **Message**: "Failed to connect to backend API at http://backend:8000. Check service status."
- **User Action**: Verify `docker-compose ps` shows both services running
- **Mitigation**: Ensure `depends_on` with `condition: service_healthy` is configured

#### Environment Variable Missing

**Scenario**: Required environment variable not set
- **Detection**: Service fails to start, logs show error
- **Message**: "Missing environment variable: OPENALEX_USER_AGENT. Set in .env file."
- **User Action**: Create `.env` file with required variables
- **Mitigation**: Provide `.env.example` template with all required variables

### Component Design (E2E Testing)

#### Playwright Test Suite

**Test Structure**:
```
e2e/
├── fixtures/
│   ├── test-data.ts         # Mock paper data
│   └── api-mocks.ts         # OpenAlex API mocks
├── tests/
│   ├── search-flow.spec.ts  # Complete search flow
│   ├── error-handling.spec.ts # Error scenarios
│   └── performance.spec.ts  # Performance benchmarks
├── playwright.config.ts
└── README.md
```

**Test Scenarios** (see section below for detailed specs)

## Acceptance Criteria

### Functional Requirements

1. `docker-compose up -d` starts all services within 60 seconds
2. Backend health check passes within 10 seconds of container start
3. Frontend can successfully call backend `/api/health` endpoint
4. Complete search flow works end-to-end (frontend → backend → OpenAlex → graph rendering)
5. Stopping containers (`docker-compose down`) cleanly shuts down all services within 30 seconds
6. Rebuilding images (`docker-compose build`) completes in < 5 minutes

### Docker Requirements

7. Backend Docker image size < 200 MB
8. Frontend Docker image size < 150 MB
9. No security vulnerabilities in base images (verified via `docker scan`)
10. Containers run as non-root users (security best practice)
11. Health checks configured for all critical services
12. Container logs accessible via `docker-compose logs`

### E2E Testing Requirements

13. All E2E test scenarios pass (see Test Strategy section)
14. E2E test suite completes in < 3 minutes
15. Tests run in headless mode (CI-compatible)
16. Test coverage includes happy path, error scenarios, and edge cases

### Production Readiness

17. Environment-specific configuration (dev, staging, production)
18. Secrets not hardcoded (use environment variables)
19. Logging configured (JSON format for production)
20. Graceful shutdown handling (SIGTERM)
21. Resource limits defined (CPU/memory)
22. Restart policy configured (`unless-stopped`)

## Task Breakdown

### Phase 3.1: Docker Configuration (2 days)

#### Task 3.1.1: Backend Dockerfile
- Create multi-stage Dockerfile (assigned to: **backend-dev**)
  - Stage 1: Install build dependencies (gcc for Python packages)
  - Stage 2: Copy wheels and install runtime dependencies
  - Stage 3: Copy application code, create non-root user
  - Add health check using `curl` or Python httpx
  - **Target**: Image size < 200 MB
  - **Checkpoint**: `docker build -t paper-analysis-backend backend/` succeeds

#### Task 3.1.2: Frontend Dockerfile
- Create multi-stage Dockerfile (assigned to: **frontend-dev**)
  - Stage 1: Install dependencies (`npm ci`)
  - Stage 2: Build Next.js app (`npm run build`)
  - Stage 3: Copy standalone output, create non-root user
  - Use Alpine Linux for minimal image size
  - **Target**: Image size < 150 MB
  - **Checkpoint**: `docker build -t paper-analysis-frontend frontend/` succeeds

#### Task 3.1.3: Docker Compose Orchestration
- Create `docker-compose.yml` (assigned to: **backend-dev**)
  - Define backend service (port 8000, health check)
  - Define frontend service (port 3000, depends_on backend)
  - Configure bridge network
  - Add environment variable support via `.env`
  - Add restart policies
  - **Checkpoint**: `docker-compose up -d` starts both services

- Create `.env.example` template (assigned to: **backend-dev**)
  - Document all required environment variables
  - Provide safe default values
  - **Checkpoint**: Developers can copy to `.env` and run immediately

#### Task 3.1.4: Development Docker Compose Override
- Create `docker-compose.dev.yml` (assigned to: **backend-dev**)
  - Add volume mounts for hot-reload
  - Override commands to use dev servers
  - **Checkpoint**: `docker-compose -f docker-compose.yml -f docker-compose.dev.yml up` enables live reloading

---

### Phase 3.2: Integration Testing (2 days)

#### Task 3.2.1: Playwright Setup
- Install Playwright (assigned to: **frontend-dev**)
  ```bash
  cd frontend
  npm install --save-dev @playwright/test
  npx playwright install
  ```
  - Create `playwright.config.ts`
  - Configure browsers (chromium, firefox, webkit)
  - Set base URL to `http://localhost:3000`
  - **Checkpoint**: `npx playwright test --list` shows test files

#### Task 3.2.2: E2E Test - Happy Path
- Write search flow test (assigned to: **frontend-dev**)
  ```typescript
  // e2e/tests/search-flow.spec.ts
  test('complete search flow', async ({ page }) => {
    // 1. Navigate to app
    await page.goto('/')

    // 2. Enter search query
    await page.fill('[aria-label="Search academic papers"]', 'machine learning')
    await page.click('button:has-text("Search")')

    // 3. Wait for loading to finish
    await page.waitForSelector('[data-testid="force-graph"]')

    // 4. Verify graph rendered
    const nodeCount = await page.locator('[data-testid="metadata"] >> text=/\\d+ papers/').textContent()
    expect(nodeCount).toMatch(/\d+ papers/)

    // 5. Hover node to see tooltip
    await page.locator('canvas').hover({ position: { x: 100, y: 100 } })
    await page.waitForSelector('[data-testid="node-tooltip"]')
  })
  ```
  - **Checkpoint**: Test passes with real backend and OpenAlex API

#### Task 3.2.3: E2E Test - Error Handling
- Write error scenario tests (assigned to: **frontend-dev**)
  ```typescript
  test('displays error when backend is down', async ({ page }) => {
    // Stop backend container
    await exec('docker-compose stop backend')

    await page.goto('/')
    await page.fill('[aria-label="Search academic papers"]', 'test')
    await page.click('button:has-text("Search")')

    // Verify error message displayed
    await page.waitForSelector('text=/Failed to connect to backend/')

    // Restart backend
    await exec('docker-compose start backend')
  })

  test('displays error for invalid query', async ({ page }) => {
    await page.goto('/')
    await page.fill('[aria-label="Search academic papers"]', '')
    await page.click('button:has-text("Search")')

    // Verify validation error
    await page.waitForSelector('text=/Query cannot be empty/')
  })
  ```
  - **Checkpoint**: All error scenarios pass

#### Task 3.2.4: E2E Test - Performance
- Write performance benchmark tests (assigned to: **frontend-dev**)
  ```typescript
  test('search completes within 10 seconds', async ({ page }) => {
    const startTime = Date.now()

    await page.goto('/')
    await page.fill('[aria-label="Search academic papers"]', 'neural networks')
    await page.click('button:has-text("Search")')
    await page.waitForSelector('[data-testid="force-graph"]')

    const duration = Date.now() - startTime
    expect(duration).toBeLessThan(10000) // 10 seconds
  })

  test('graph renders 100 nodes smoothly', async ({ page }) => {
    // Mock API to return 100 papers
    await page.route('**/api/search*', route => {
      route.fulfill({ json: mock100Papers })
    })

    await page.goto('/')
    await page.fill('[aria-label="Search academic papers"]', 'test')
    await page.click('button:has-text("Search")')

    // Measure frame rate during interaction
    const fps = await page.evaluate(() => {
      // Measure FPS for 3 seconds
      return measureFPS(3000)
    })

    expect(fps).toBeGreaterThan(30) // At least 30 FPS
  })
  ```
  - **Checkpoint**: Performance targets met

---

### Phase 3.3: Production Configuration (1 day)

#### Task 3.3.1: Environment Management
- Create environment-specific configs (assigned to: **backend-dev**)
  - `.env.development` (debug logging, relaxed CORS)
  - `.env.staging` (info logging, restricted CORS)
  - `.env.production` (warn logging, strict CORS, performance optimized)
  - **Checkpoint**: Can switch environments by loading different .env files

#### Task 3.3.2: Logging Configuration
- Implement structured logging (assigned to: **backend-dev**)
  ```python
  # backend/app/utils/logger.py
  import logging
  import json
  from datetime import datetime

  class JSONFormatter(logging.Formatter):
      def format(self, record):
          log_entry = {
              "timestamp": datetime.utcnow().isoformat(),
              "level": record.levelname,
              "message": record.getMessage(),
              "module": record.module,
              "function": record.funcName,
          }
          if record.exc_info:
              log_entry["exception"] = self.formatException(record.exc_info)
          return json.dumps(log_entry)
  ```
  - Configure in `main.py`
  - **Checkpoint**: Logs output in JSON format (production) or human-readable (dev)

#### Task 3.3.3: Resource Limits
- Add Docker resource constraints (assigned to: **backend-dev**)
  ```yaml
  # docker-compose.yml
  services:
    backend:
      deploy:
        resources:
          limits:
            cpus: '1.0'
            memory: 512M
          reservations:
            cpus: '0.5'
            memory: 256M

    frontend:
      deploy:
        resources:
          limits:
            cpus: '0.5'
            memory: 256M
          reservations:
            cpus: '0.25'
            memory: 128M
  ```
  - **Checkpoint**: Containers respect resource limits

#### Task 3.3.4: Security Hardening
- Apply security best practices (assigned to: **reviewer**)
  - Scan images for vulnerabilities: `docker scan paper-analysis-backend`
  - Verify non-root user in containers
  - Check for exposed secrets (use `trufflehog` or similar)
  - Review CORS configuration (whitelist production domains only)
  - **Checkpoint**: Zero high-severity vulnerabilities, security audit passes

---

### Phase 3.4: Code Review & Documentation (1 day)

#### Task 3.4.1: Docker Review
- Review all Docker configurations (assigned to: **reviewer**)
  - Verify multi-stage builds optimize image size
  - Check health checks are configured correctly
  - Ensure environment variables are not hardcoded
  - Validate network configuration
  - **Checkpoint**: Generate review report to `.claude/docs/reviews/phase3-docker-review.md`

#### Task 3.4.2: E2E Test Review
- Review E2E test coverage (assigned to: **reviewer**)
  - Verify all critical user paths tested
  - Check error scenarios are comprehensive
  - Validate performance benchmarks are realistic
  - **Checkpoint**: E2E coverage meets 100% of critical paths

#### Task 3.4.3: Deployment Documentation
- Create deployment guide (assigned to: **backend-dev**)
  - Write `docs/deployment/docker-deployment.md`
  - Include step-by-step deployment instructions
  - Document environment variable configuration
  - Add troubleshooting section (common errors and solutions)
  - **Checkpoint**: New team member can deploy to staging using docs only

#### Task 3.4.4: Update Project README
- Update root README.md (assigned to: **backend-dev**)
  - Add Docker quick start section
  - Include architecture diagram
  - Document all npm/pytest commands
  - Add contribution guidelines
  - **Checkpoint**: README is comprehensive and accurate

---

## Technical Risks and Mitigation

### Risk 1: Docker Image Build Failures
**Impact**: Cannot deploy if images fail to build

**Mitigation**:
- Use proven base images (python:3.10-slim, node:18-alpine)
- Pin all dependency versions in requirements.txt and package-lock.json
- Test builds in CI pipeline before merging
- Use multi-stage builds to isolate build failures

**Trigger**: Build fails 2+ times → investigate dependency conflicts

### Risk 2: Health Check False Positives/Negatives
**Impact**: Containers restart unnecessarily or remain unhealthy without detection

**Mitigation**:
- Set appropriate `start_period` (10-30s) to allow cold start
- Use reliable health check endpoints (`/api/health`)
- Test health checks manually: `docker exec <container> curl http://localhost:8000/api/health`
- Monitor health check logs: `docker-compose logs | grep health`

**Trigger**: Health check fails 3 times → increase `interval` or `timeout`

### Risk 3: E2E Tests Flake Due to Timing
**Impact**: CI pipeline randomly fails despite code being correct

**Mitigation**:
- Use Playwright's auto-wait (waitForSelector with explicit timeouts)
- Avoid hard-coded sleep() calls
- Mock slow external APIs (OpenAlex) for consistent test performance
- Run tests multiple times to identify flakiness: `npx playwright test --repeat-each=5`

**Trigger**: Test fails 1 out of 10 runs → add explicit waits or increase timeouts

### Risk 4: Container Network Isolation Issues
**Impact**: Frontend cannot reach backend despite both containers running

**Mitigation**:
- Use service names (e.g., `http://backend:8000`) not `localhost`
- Verify both services are on same network: `docker network inspect app-network`
- Test connectivity: `docker exec frontend curl http://backend:8000/api/health`
- Ensure `depends_on` with `condition: service_healthy` is set

**Trigger**: Frontend shows "Network error" → check Docker network configuration

### Risk 5: Environment Variables Not Loaded
**Impact**: Services fail to start or behave incorrectly

**Mitigation**:
- Provide `.env.example` template with all required variables
- Validate environment variables on app startup (fail fast if missing)
- Document all variables in README and deployment guide
- Use default values where safe (e.g., `LOG_LEVEL=${LOG_LEVEL:-info}`)

**Trigger**: Service crashes with "KeyError" → add variable to `.env`

### Risk 6: Production Performance Degradation
**Impact**: System runs slower in Docker than local development

**Mitigation**:
- Profile application in Docker: `docker stats`
- Set appropriate resource limits (don't over-constrain)
- Use production build mode (not dev mode): `NODE_ENV=production`
- Optimize Dockerfile layers to leverage caching

**Trigger**: Response time > 10s in Docker → profile and optimize

## Testing Strategy

### Unit Tests (Existing from Phase 1-2)
- **Backend**: 50 tests, 85%+ coverage (already passing)
- **Frontend**: 6 test suites, 80%+ coverage (already passing)
- **Checkpoint**: All unit tests must pass before Docker build

### Integration Tests (Existing from Phase 1-2)
- Backend API tests with mocked OpenAlex
- Frontend component integration tests
- **Checkpoint**: All integration tests must pass before E2E

### End-to-End Tests (New in Phase 3)

**Test Scenarios**:

**E2E-1: Complete Search Flow** (Priority: P0)
1. User opens app → Sees search bar
2. User enters "machine learning" → Clicks search
3. Backend fetches 50 papers from OpenAlex
4. Backend builds citation network with NetworkX
5. Frontend displays force-directed graph with nodes and links
6. User hovers node → Sees paper title and citation count
7. User verifies metadata: "50 papers, 120 citations, 5 communities"

**Expected**: All steps complete without errors, graph renders within 10 seconds

**E2E-2: Error Handling - Backend Down** (Priority: P0)
1. Stop backend container: `docker-compose stop backend`
2. User enters query and clicks search
3. Frontend displays error: "Failed to connect to backend API"
4. User clicks "Retry" button
5. Error persists (backend still down)
6. User clicks "Dismiss"
7. Restart backend: `docker-compose start backend`
8. User retries search → Success

**Expected**: Errors are transparent and actionable

**E2E-3: Error Handling - Invalid Query** (Priority: P1)
1. User enters empty query
2. User clicks search
3. Frontend displays validation error: "Query cannot be empty"
4. User enters valid query → Success

**Expected**: Client-side validation prevents invalid requests

**E2E-4: Empty Results** (Priority: P1)
1. User searches for gibberish: "xyzabc12345"
2. Backend returns empty results from OpenAlex
3. Frontend displays: "No papers found for 'xyzabc12345'"
4. User searches for valid query → Success

**Expected**: Empty state is user-friendly

**E2E-5: Performance - 50 Papers** (Priority: P0)
1. User searches for "neural networks"
2. Measure time from click to graph render
3. **Target**: < 10 seconds (95th percentile)

**Expected**: Performance target met consistently

**E2E-6: Performance - Graph Rendering** (Priority: P1)
1. Mock backend to return 100 papers
2. Measure frame rate during pan/zoom
3. **Target**: > 30 FPS

**Expected**: Smooth interaction with reasonable paper counts

### Performance Tests

**Backend Benchmarks** (from Phase 1):
- `fetch_papers(50)` < 5 seconds
- `build_network(50 papers)` < 5 seconds
- `/api/search` end-to-end < 10 seconds

**Frontend Benchmarks** (from Phase 2):
- Initial page load < 3 seconds (Lighthouse score > 90)
- ForceGraph render 100 nodes in < 1 second
- Graph interaction (pan/zoom) > 30 FPS

**Docker Benchmarks** (New in Phase 3):
- `docker-compose up -d` < 60 seconds
- Backend health check passes < 10 seconds after start
- `docker-compose build` < 5 minutes
- Image sizes: backend < 200MB, frontend < 150MB

### Test Execution

**Local Development**:
```bash
# Run all tests
npm run test:all

# Run E2E tests only
npx playwright test

# Run E2E tests in UI mode (debugging)
npx playwright test --ui

# Run specific test
npx playwright test search-flow.spec.ts
```

**CI/CD Pipeline** (GitHub Actions):
```yaml
# .github/workflows/e2e-tests.yml
name: E2E Tests
on: [pull_request]

jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Start services
        run: docker-compose up -d --wait
      - name: Run E2E tests
        run: npx playwright test
      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: playwright-report
          path: playwright-report/
```

## Performance Considerations

### Expected Load
- **Concurrent Users**: 10-100 (initial launch)
- **Requests per Minute**: 10-50 searches
- **Docker Resource Usage**:
  - Backend: 256-512 MB RAM, 0.5-1 CPU
  - Frontend: 128-256 MB RAM, 0.25-0.5 CPU

### Response Time Targets
- **Docker Compose startup**: < 60 seconds (all services healthy)
- **Backend API response**: < 10 seconds (95th percentile)
- **Frontend initial load**: < 3 seconds (Lighthouse score > 90)
- **E2E test suite**: < 3 minutes (CI-friendly)

### Resource Optimization

**Docker Image Size**:
- Use multi-stage builds (reduce by 50-70%)
- Use Alpine Linux for frontend (reduce by 60%)
- Remove dev dependencies in production stage
- Leverage layer caching (rebuild only changed layers)

**Container Performance**:
- Set appropriate resource limits (prevent OOM)
- Use host network for development (faster than bridge)
- Enable Docker BuildKit for faster builds
- Use volume mounts for development (avoid rebuilds)

**Network Performance**:
- Use internal network for service-to-service communication
- Minimize port exposure (only necessary ports)
- Enable connection pooling in httpx (backend)
- Configure proper timeout values (30s for OpenAlex)

## References

### Docker Documentation
- [Docker Multi-Stage Builds](https://docs.docker.com/build/building/multi-stage/)
- [Docker Compose Networking](https://docs.docker.com/compose/networking/)
- [Docker Health Checks](https://docs.docker.com/engine/reference/builder/#healthcheck)
- [Docker Security Best Practices](https://docs.docker.com/develop/security-best-practices/)

### Testing Frameworks
- [Playwright Documentation](https://playwright.dev/)
- [Playwright Test Runners](https://playwright.dev/docs/test-runners)
- [Playwright CI/CD](https://playwright.dev/docs/ci)

### Production Deployment
- [12-Factor App Methodology](https://12factor.net/)
- [Docker Production Best Practices](https://docs.docker.com/develop/dev-best-practices/)
- [Next.js Production Deployment](https://nextjs.org/docs/deployment)
- [FastAPI Deployment](https://fastapi.tiangolo.com/deployment/)

---

**Document Version**: 1.0
**Last Updated**: 2025-12-28
**Status**: Ready for Implementation
**Estimated Timeline**: 6 days (1.5 weeks)
**Prerequisites**: Phase 1 and Phase 2 must be complete (all unit/integration tests passing)
