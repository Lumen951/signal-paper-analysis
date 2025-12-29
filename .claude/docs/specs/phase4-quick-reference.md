# Phase 4+ Quick Reference - Implementation Checklist

> Fast lookup guide for implementing Phase 4 advanced features

---

## Phase 4 Overview

**Duration**: 10 days (2 weeks)
**Goal**: Production-ready enhancement with essential UX improvements
**Priority**: P0 (Critical Path)

---

## Sub-Phase Summary

| Phase | Focus | Duration | Agent | Key Deliverables |
|-------|-------|----------|-------|------------------|
| 4.1 | Performance Optimization | 3 days | backend-dev, frontend-dev | Server-side layout, Canvas rendering, 60 FPS @ 500 nodes |
| 4.2 | Interactive Filters & Details | 3 days | frontend-dev, reviewer | FilterPanel, DetailPanel, useGraphFilters hook |
| 4.3 | Redis Caching Layer | 2 days | backend-dev | CacheService, Docker Compose Redis, 80%+ cache hit rate |
| 4.4 | Graph Export | 1 day | frontend-dev, reviewer | ExportMenu, PNG/JSON/SVG download |
| 4.5 | Search Suggestions | 1 day | backend-dev, frontend-dev | /suggestions endpoint, Autocomplete component |

---

## Task Assignments

### Backend Tasks (backend-dev)

1. **Task 4.1.1**: Server-side layout computation (1 day)
   - Algorithms: spring, hierarchical, circular
   - Target: < 2s for 500 nodes
   - File: `backend/app/services/citation_network.py`

2. **Task 4.1.2**: Graph pruning logic (0.5 day)
   - Centrality-based filtering
   - Max 500 nodes by default
   - File: `backend/app/services/citation_network.py`

3. **Task 4.3.1**: CacheService implementation (0.5 day)
   - Redis get/set/invalidate
   - 24h TTL, hash-based keys
   - File: `backend/app/services/cache.py` (NEW)

4. **Task 4.3.2**: /search endpoint caching (0.5 day)
   - Cache check before OpenAlex fetch
   - File: `backend/app/api/routes.py`

5. **Task 4.3.3**: Redis Docker config (0.5 day)
   - 256MB memory limit, LRU eviction
   - File: `docker-compose.yml`

6. **Task 4.3.4**: Cache performance tests (0.5 day)
   - Measure hit rate, latency
   - File: `backend/tests/test_cache.py` (NEW)

7. **Task 4.5.1**: /suggestions endpoint (0.5 day)
   - OpenAlex concepts API
   - File: `backend/app/api/routes.py`

**Total Backend**: 4 days

---

### Frontend Tasks (frontend-dev)

1. **Task 4.1.3**: Canvas rendering optimization (1 day)
   - Replace DOM with Canvas API
   - File: `frontend/src/components/ForceGraph.tsx`

2. **Task 4.1.4**: Performance benchmarks (0.5 day)
   - Lighthouse CI, FPS monitoring
   - File: `frontend/tests/performance.spec.ts` (NEW)

3. **Task 4.2.1**: FilterPanel component (1 day)
   - Year slider, citation threshold, communities
   - File: `frontend/src/components/FilterPanel.tsx` (NEW)

4. **Task 4.2.2**: DetailPanel component (1 day)
   - Slide-out, paper metadata
   - File: `frontend/src/components/DetailPanel.tsx` (NEW)

5. **Task 4.2.3**: useGraphFilters hook (0.5 day)
   - Memoized filtering logic
   - File: `frontend/src/hooks/useGraphFilters.ts` (NEW)

6. **Task 4.4.1**: ExportMenu component (0.75 day)
   - PNG/JSON/SVG export
   - File: `frontend/src/components/ExportMenu.tsx` (NEW)

7. **Task 4.5.2**: Autocomplete component (0.5 day)
   - Debounced, keyboard nav
   - File: `frontend/src/components/Autocomplete.tsx` (NEW)

**Total Frontend**: 5.25 days

---

### Reviewer Tasks (reviewer)

1. **Task 4.2.4**: Rams design review (0.5 day)
   - Filter/Detail panel compliance check
   - Colors, spacing, minimalism

2. **Task 4.4.2**: Export UI design review (0.25 day)
   - ExportMenu positioning, styling

**Total Reviewer**: 0.75 days

---

## Critical Acceptance Criteria

### Functional (Must Pass)

- [ ] F4.1: 500-node graph renders at 60 FPS
- [ ] F4.2: Filters apply in real-time (< 100ms lag)
- [ ] F4.3: Detail panel opens on node click
- [ ] F4.4: PNG export downloads successfully
- [ ] F4.5: Autocomplete shows suggestions < 100ms
- [ ] F4.6: Cache hit response < 200ms
- [ ] F4.7: All filter combinations work without errors
- [ ] F4.8: Keyboard shortcuts work (Escape closes panels)

### Technical (Must Pass)

- [ ] T4.1: Backend test coverage ≥ 85%
- [ ] T4.2: Frontend test coverage ≥ 80%
- [ ] T4.3: E2E tests cover all Phase 4 features
- [ ] T4.4: Redis integrated in Docker Compose
- [ ] T4.5: Server layout computation < 2s
- [ ] T4.6: Zero DRY violations
- [ ] T4.7: Zero KISS violations
- [ ] T4.8: Zero silent failures

### Design (Must Pass)

- [ ] D4.1: Color palette: white/gray/orange only
- [ ] D4.2: No gradients or shadows
- [ ] D4.3: FilterPanel left-aligned, minimal
- [ ] D4.4: DetailPanel slide animation smooth (0.2s)
- [ ] D4.5: ExportMenu dropdown minimalist
- [ ] D4.6: Autocomplete list has no decoration
- [ ] D4.7: Orange (#FF4400) used only on hover/active
- [ ] D4.8: Rams audit passes (0 violations)

---

## Performance Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| Graph render (500 nodes) | 60 FPS | Chrome DevTools FPS meter |
| Initial load time | < 3s | Lighthouse CI |
| Cache hit latency | < 200ms | Backend logging |
| Filter application | < 100ms | React Profiler |
| Export PNG generation | < 2s | User-facing timer |
| Autocomplete response | < 100ms | Network tab |

---

## Rams Design Decision Matrix

### Quick Checklist for New Features

Before implementing any new component, verify:

1. Does it solve a real user problem? (No = REJECT)
2. Can it be done with LESS design? (No = REJECT)
3. Does it add UI complexity? (Yes = justify value)
4. Does it use only white/gray/orange? (No = REJECT)
5. Does it use gradients/shadows? (Yes = REJECT)
6. Is it immediately understandable? (No = REJECT)
7. Will it look good in 5 years? (No = REJECT)
8. Is every detail considered? (No = REJECT)
9. Is it resource efficient? (No = REJECT)
10. Is it as minimal as possible? (No = REJECT)

**If all checks pass → APPROVE → Implement**

---

## New Files to Create

### Backend

```
backend/
  app/
    services/
      cache.py          # NEW - Redis caching service
  tests/
    test_cache.py       # NEW - Cache unit tests
docker-compose.yml      # EDIT - Add Redis service
```

### Frontend

```
frontend/
  src/
    components/
      FilterPanel.tsx          # NEW - Filter controls
      FilterPanel.module.css   # NEW - Rams-styled
      DetailPanel.tsx          # NEW - Node details
      DetailPanel.module.css   # NEW - Rams-styled
      ExportMenu.tsx           # NEW - Export dropdown
      ExportMenu.module.css    # NEW - Rams-styled
      Autocomplete.tsx         # NEW - Search suggestions
      Autocomplete.module.css  # NEW - Rams-styled
    hooks/
      useGraphFilters.ts       # NEW - Filter logic
      useDebounce.ts           # NEW - Debounce utility
  tests/
    performance.spec.ts        # NEW - Playwright perf tests
```

---

## Dependencies to Add

### Backend

```bash
# Add to requirements.txt
redis==5.0.0
```

### Frontend

```bash
# Add to package.json
npm install --save @types/dom-to-image  # For SVG export
```

---

## Docker Compose Redis Service

```yaml
# Add to docker-compose.yml

services:
  # ... existing backend/frontend

  redis:
    image: redis:7-alpine
    container_name: paper-analysis-redis
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
    command: redis-server --appendonly yes --maxmemory 256mb --maxmemory-policy allkeys-lru
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 3

volumes:
  redis-data:
```

---

## Testing Commands

### Backend

```bash
# Run cache tests
pytest backend/tests/test_cache.py -v

# Check coverage
pytest backend/tests/ --cov=app/services/cache --cov-report=term-missing

# Verify Redis connection
docker exec paper-analysis-redis redis-cli ping
# Expected: PONG
```

### Frontend

```bash
# Run performance tests
npm run test:e2e -- performance.spec.ts

# Check FPS
# Open Chrome DevTools → Performance → Record during graph interaction

# Run Lighthouse CI
npm run lighthouse
```

---

## Checkpoints

### Checkpoint 4.1 (Day 3)
- [ ] 500 nodes render at 60 FPS
- [ ] Server-side layout works for all 3 algorithms
- [ ] Canvas rendering implemented
- [ ] Performance benchmarks pass

### Checkpoint 4.2 (Day 6)
- [ ] FilterPanel functional
- [ ] DetailPanel functional
- [ ] All filters work independently and combined
- [ ] Rams design review passed

### Checkpoint 4.3 (Day 8)
- [ ] Redis integrated in Docker Compose
- [ ] Cache hit rate > 80%
- [ ] Cache hit latency < 200ms
- [ ] Cache tests pass

### Checkpoint 4.4 (Day 9)
- [ ] PNG export works
- [ ] JSON export works
- [ ] Export UI positioned correctly
- [ ] Design review passed

### Checkpoint 4.5 (Day 10)
- [ ] Autocomplete shows suggestions
- [ ] Debouncing works (no excessive API calls)
- [ ] Keyboard navigation works
- [ ] All Phase 4 acceptance criteria met

---

## Common Pitfalls to Avoid

### Backend

1. **DON'T** use generic cache keys (use hash of query + params)
2. **DON'T** forget to set Redis TTL (24h)
3. **DON'T** skip layout algorithm validation
4. **DON'T** return unpruned graphs > 500 nodes

### Frontend

1. **DON'T** use DOM rendering for large graphs (use Canvas)
2. **DON'T** forget to memoize filtered data
3. **DON'T** add decorative elements (gradients, shadows)
4. **DON'T** use colors outside white/gray/orange
5. **DON'T** forget debouncing for autocomplete
6. **DON'T** skip keyboard shortcuts (Escape to close)

---

## Phase 5+ Preview

### P1 Features (Post-Phase 4)

- Time-Series Analysis (3 days)
- Multi-Layer Network (3 days)
- Dark Mode (2 days)

**Decision Point**: Evaluate after Phase 4 launch + 2 weeks user feedback

### P2-P3 Features (Long-term)

- PDF Report Generation (4 days) - P3
- User Authentication (6 days) - P3

**Decision**: Defer until proven user demand

---

## References

- **Specification**: `.claude/docs/specs/phase4-advanced-features-spec.md`
- **Architecture**: `docs/diagrams/phase4-architecture-evolution.mermaid`
- **Task Dependencies**: `docs/diagrams/phase4-task-dependencies.mermaid`
- **Rams Matrix**: `docs/diagrams/phase4-rams-decision-matrix.mermaid`
- **Progress Tracking**: `.claude/progress/PROGRESS.md`

---

**Last Updated**: 2025-12-28
**Status**: Ready for Implementation
**Next Action**: Complete Phase 3 → Start Phase 4.1
