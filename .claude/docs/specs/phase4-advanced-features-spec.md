# Phase 4+: Advanced Features & Progressive Enhancement - Design Specification

## Feature Overview

With Phases 1-3 delivering a functional MVP (OpenAlex integration, citation network visualization, Docker deployment), Phase 4+ focuses on progressive enhancement to elevate the tool from functional to indispensable for academic researchers.

**Strategic Goal**: Transform a working prototype into a production-grade research tool while maintaining strict Rams design principles ("Less but better").

**Business Value**:
- **User Retention**: Enhanced interactivity keeps researchers engaged
- **Research Depth**: Advanced analysis features enable deeper insights
- **Performance at Scale**: Optimized for large citation networks (1000+ papers)
- **Data Persistence**: Cached results reduce API costs and improve UX

**Current State**:
- Phase 1-2: Complete (all tests passing, 85%+ coverage)
- Phase 3: Specification ready (Docker, E2E testing)
- Phase 4+: Planning stage

---

## Feature Prioritization Matrix

### Methodology

Features evaluated on:
1. **User Value** (1-10): Direct impact on research workflow
2. **Technical Complexity** (1-10): Implementation difficulty
3. **Rams Compliance** (1-10): Alignment with "Less but better" philosophy
4. **Dependency Level**: Standalone vs. requires other features

### Priority Ranking

| Rank | Feature | User Value | Complexity | Rams Score | Phase | Rationale |
|------|---------|-----------|------------|------------|-------|-----------|
| P0 | Performance Optimization (Large Graphs) | 10 | 7 | 10 | 4.1 | Blocks usability for real-world datasets |
| P0 | Interactive Graph Filters | 9 | 5 | 9 | 4.2 | Core analytical capability |
| P0 | Node/Edge Detail Panel | 9 | 4 | 10 | 4.2 | Essential context for analysis |
| P1 | Data Caching Layer (Redis) | 8 | 6 | 10 | 4.3 | Reduces API costs, improves speed |
| P1 | Graph Export (PNG/SVG/JSON) | 8 | 4 | 9 | 4.4 | Enables sharing and reporting |
| P1 | Search Suggestions (Autocomplete) | 7 | 5 | 8 | 4.5 | Improves discoverability |
| P2 | Time-Series Analysis | 7 | 8 | 7 | 5.1 | Requires UI complexity, risks Rams violations |
| P2 | Multi-Layer Network (Author-Paper) | 6 | 9 | 6 | 5.2 | High complexity, moderate value |
| P2 | Dark Mode | 6 | 3 | 10 | 5.3 | Rams-compliant if done minimally |
| P3 | PDF Report Generation | 5 | 7 | 5 | 6.1 | Low urgency, risks feature creep |
| P3 | User Authentication | 4 | 8 | 8 | 6.2 | Not needed for MVP launch |

---

## Phase 4: Core Enhancements (Critical Path to Production)

**Duration**: 10 days (2 weeks)
**Goal**: Elevate MVP to production-ready with essential UX improvements

### Phase 4.1: Performance Optimization for Large Graphs

**Problem**: Current implementation may struggle with 500+ node graphs (frame drops, long load times)

**Solution**: Multi-tiered optimization strategy

#### Technical Implementation

**Backend Optimizations**:
```python
# app/services/citation_network.py - Enhanced

class CitationNetworkBuilder:
    def __init__(self, max_nodes: int = 500):
        """
        Performance constraints:
        - Limit node count to prevent client overload
        - Pre-compute expensive metrics server-side
        """
        self.max_nodes = max_nodes

    async def build_network_optimized(
        self,
        papers: list[Paper],
        layout_algorithm: str = "force-directed"
    ) -> NetworkGraph:
        """
        Optimized network construction:
        1. Limit graph size (top N by centrality)
        2. Pre-compute node positions server-side
        3. Include only essential edge data
        """
        # Build full graph
        G = self._construct_networkx_graph(papers)

        # Prune to top nodes by degree centrality
        if len(G.nodes) > self.max_nodes:
            centrality = nx.degree_centrality(G)
            top_nodes = sorted(
                centrality,
                key=centrality.get,
                reverse=True
            )[:self.max_nodes]
            G = G.subgraph(top_nodes).copy()

        # Pre-compute layout positions (reduces client CPU)
        positions = self._compute_layout(G, layout_algorithm)

        # Serialize with positions
        return self._to_graph_response(G, positions)

    def _compute_layout(
        self,
        G: nx.Graph,
        algorithm: str
    ) -> dict[str, tuple[float, float]]:
        """
        Server-side layout computation algorithms:
        - force-directed: Spring layout (Fruchterman-Reingold)
        - hierarchical: Layered layout for citation hierarchy
        - circular: Simple circular layout for overview
        """
        if algorithm == "force-directed":
            return nx.spring_layout(G, iterations=50, seed=42)
        elif algorithm == "hierarchical":
            return nx.kamada_kawai_layout(G)
        elif algorithm == "circular":
            return nx.circular_layout(G)
        else:
            raise ValueError(f"Unknown layout: {algorithm}")
```

**Frontend Optimizations**:
```typescript
// components/ForceGraph.tsx - Performance Enhanced

import { ForceGraph2D } from 'react-force-graph-2d';
import { useMemo, useCallback, useRef } from 'react';

interface OptimizedForceGraphProps {
  data: GraphData;
  onNodeClick?: (node: Node) => void;
}

export default function OptimizedForceGraph({
  data,
  onNodeClick
}: OptimizedForceGraphProps) {
  const graphRef = useRef<any>();

  // Memoize expensive node rendering
  const nodeCanvasObject = useCallback((
    node: Node,
    ctx: CanvasRenderingContext2D
  ) => {
    // Use Canvas API instead of DOM (10x faster)
    const radius = Math.sqrt(node.citation_count) * 2;
    ctx.beginPath();
    ctx.arc(node.x!, node.y!, radius, 0, 2 * Math.PI);
    ctx.fillStyle = getCommunityColor(node.community);
    ctx.fill();
  }, []);

  // Throttle re-renders during zoom/pan
  const onZoom = useMemo(
    () => throttle((transform: Transform) => {
      // Update visible region only
    }, 100),
    []
  );

  // Use server-provided positions (skip force simulation)
  const graphData = useMemo(() => {
    if (data.layout_positions) {
      return {
        nodes: data.nodes.map(n => ({
          ...n,
          fx: data.layout_positions[n.id][0],
          fy: data.layout_positions[n.id][1],
        })),
        links: data.links,
      };
    }
    return data;
  }, [data]);

  return (
    <ForceGraph2D
      ref={graphRef}
      graphData={graphData}
      nodeCanvasObject={nodeCanvasObject}
      onZoom={onZoom}
      enableNodeDrag={false} // Disable for performance
      cooldownTicks={0} // Skip simulation if positions provided
      d3VelocityDecay={0.3} // Faster stabilization
    />
  );
}
```

**Acceptance Criteria**:
- ✅ Render 500 nodes at 60 FPS on standard laptop
- ✅ Initial graph load < 3 seconds (including API fetch)
- ✅ Zoom/pan interactions remain smooth (no jank)
- ✅ Backend position computation < 2 seconds for 500 nodes
- ✅ Test coverage maintained at 80%+

---

### Phase 4.2: Interactive Graph Filters & Detail Panel

**Problem**: Users need to explore subsets of the network and inspect individual papers

**Solution**: Minimalist filter controls + slide-out detail panel

#### Technical Implementation

**Data Models**:
```typescript
// types/filters.ts

export interface GraphFilters {
  yearRange: [number, number] | null;       // e.g., [2015, 2023]
  minCitations: number;                     // Minimum citation count
  communities: string[];                    // Selected community IDs
  searchTerm: string;                       // Fuzzy search on titles
}

export interface FilterState {
  filters: GraphFilters;
  activeFilters: Set<keyof GraphFilters>;  // Track which filters are active
  filteredData: GraphData;                 // Memoized filtered graph
}
```

**Component Design**:

**FilterPanel Component**:
```tsx
// components/FilterPanel.tsx (Rams-compliant minimalist design)

import styles from './FilterPanel.module.css';

interface FilterPanelProps {
  filters: GraphFilters;
  onChange: (filters: GraphFilters) => void;
  metadata: {
    yearRange: [number, number];
    maxCitations: number;
    communities: Array<{ id: string; name: string; count: number }>;
  };
}

export default function FilterPanel({
  filters,
  onChange,
  metadata
}: FilterPanelProps) {
  return (
    <aside className={styles.panel}>
      {/* Year Range Slider */}
      <section className={styles.filterGroup}>
        <label>Publication Year</label>
        <RangeSlider
          min={metadata.yearRange[0]}
          max={metadata.yearRange[1]}
          value={filters.yearRange || metadata.yearRange}
          onChange={(range) => onChange({ ...filters, yearRange: range })}
        />
      </section>

      {/* Citation Threshold */}
      <section className={styles.filterGroup}>
        <label>Min Citations</label>
        <input
          type="number"
          min={0}
          max={metadata.maxCitations}
          value={filters.minCitations}
          onChange={(e) => onChange({
            ...filters,
            minCitations: parseInt(e.target.value)
          })}
        />
      </section>

      {/* Community Selector */}
      <section className={styles.filterGroup}>
        <label>Communities</label>
        {metadata.communities.map(c => (
          <label key={c.id} className={styles.checkbox}>
            <input
              type="checkbox"
              checked={filters.communities.includes(c.id)}
              onChange={(e) => {
                const updated = e.target.checked
                  ? [...filters.communities, c.id]
                  : filters.communities.filter(id => id !== c.id);
                onChange({ ...filters, communities: updated });
              }}
            />
            <span>{c.name} ({c.count})</span>
          </label>
        ))}
      </section>
    </aside>
  );
}
```

**CSS (Rams-compliant)**:
```css
/* FilterPanel.module.css */

.panel {
  position: fixed;
  left: 20px;
  top: 120px; /* Below search bar */
  width: 240px;
  background: #FFFFFF;
  border: 1px solid #CCCCCC;
  padding: 20px;
  font-family: 'Helvetica Neue', Arial, sans-serif;
}

.filterGroup {
  margin-bottom: 24px;
}

.filterGroup label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #333333;
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.checkbox {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-size: 14px;
  color: #333333;
  cursor: pointer;
}

.checkbox input {
  margin-right: 8px;
  accent-color: #FF4400; /* Orange for active states */
}

.checkbox:hover {
  color: #FF4400;
}
```

**DetailPanel Component**:
```tsx
// components/DetailPanel.tsx

import styles from './DetailPanel.module.css';

interface DetailPanelProps {
  node: Node | null;
  onClose: () => void;
}

export default function DetailPanel({ node, onClose }: DetailPanelProps) {
  if (!node) return null;

  return (
    <aside className={styles.panel}>
      <button className={styles.closeBtn} onClick={onClose}>×</button>

      <h2 className={styles.title}>{node.title}</h2>

      <dl className={styles.metadata}>
        <dt>Authors</dt>
        <dd>{node.authors.join(', ')}</dd>

        <dt>Publication Year</dt>
        <dd>{node.publication_year}</dd>

        <dt>Citations</dt>
        <dd>{node.citation_count}</dd>

        <dt>Community</dt>
        <dd>Cluster {node.community}</dd>

        <dt>Centrality</dt>
        <dd>{(node.centrality * 100).toFixed(1)}%</dd>
      </dl>

      {node.doi && (
        <a
          href={`https://doi.org/${node.doi}`}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.link}
        >
          View Paper →
        </a>
      )}
    </aside>
  );
}
```

**CSS (Rams-compliant slide-out)**:
```css
/* DetailPanel.module.css */

.panel {
  position: fixed;
  right: 0;
  top: 0;
  width: 400px;
  height: 100vh;
  background: #F5F5F5;
  border-left: 1px solid #CCCCCC;
  padding: 40px;
  overflow-y: auto;
  animation: slideIn 0.2s ease-out;
}

@keyframes slideIn {
  from { transform: translateX(100%); }
  to { transform: translateX(0); }
}

.closeBtn {
  position: absolute;
  top: 20px;
  right: 20px;
  font-size: 32px;
  color: #333333;
  background: none;
  border: none;
  cursor: pointer;
  line-height: 1;
}

.closeBtn:hover {
  color: #FF4400;
}

.title {
  font-size: 20px;
  font-weight: 600;
  color: #333333;
  margin-bottom: 24px;
  line-height: 1.4;
}

.metadata {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 12px 16px;
  font-size: 14px;
}

.metadata dt {
  font-weight: 600;
  color: #666666;
  text-transform: uppercase;
  font-size: 11px;
  letter-spacing: 0.5px;
}

.metadata dd {
  color: #333333;
  margin: 0;
}

.link {
  display: inline-block;
  margin-top: 24px;
  padding: 12px 20px;
  background: #FFFFFF;
  color: #333333;
  border: 1px solid #333333;
  text-decoration: none;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.15s;
}

.link:hover {
  background: #FF4400;
  color: #FFFFFF;
  border-color: #FF4400;
}
```

**State Management Hook**:
```typescript
// hooks/useGraphFilters.ts

import { useState, useMemo } from 'react';

export function useGraphFilters(initialData: GraphData) {
  const [filters, setFilters] = useState<GraphFilters>({
    yearRange: null,
    minCitations: 0,
    communities: [],
    searchTerm: '',
  });

  const filteredData = useMemo(() => {
    let nodes = initialData.nodes;
    let links = initialData.links;

    // Apply year filter
    if (filters.yearRange) {
      const [min, max] = filters.yearRange;
      nodes = nodes.filter(n =>
        n.publication_year >= min && n.publication_year <= max
      );
    }

    // Apply citation threshold
    if (filters.minCitations > 0) {
      nodes = nodes.filter(n => n.citation_count >= filters.minCitations);
    }

    // Apply community filter
    if (filters.communities.length > 0) {
      nodes = nodes.filter(n => filters.communities.includes(n.community));
    }

    // Apply search term (fuzzy match on title)
    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase();
      nodes = nodes.filter(n => n.title.toLowerCase().includes(term));
    }

    // Filter links to only include visible nodes
    const nodeIds = new Set(nodes.map(n => n.id));
    links = links.filter(l =>
      nodeIds.has(l.source) && nodeIds.has(l.target)
    );

    return { nodes, links };
  }, [initialData, filters]);

  return { filters, setFilters, filteredData };
}
```

**Acceptance Criteria**:
- ✅ Filter panel positioned left, non-intrusive (Rams principle: unobtrusive)
- ✅ Filters apply in real-time with < 100ms lag
- ✅ Detail panel slides from right on node click
- ✅ All interactive elements use orange (#FF4400) only for active states
- ✅ No gradients, shadows, or decorative elements
- ✅ Test coverage: filter logic 100%, UI components 80%+
- ✅ Keyboard shortcuts: Escape to close panels

---

### Phase 4.3: Data Caching Layer (Redis)

**Problem**: Repeated searches hit OpenAlex API unnecessarily (slow, costly, rate-limited)

**Solution**: Redis-based caching with intelligent invalidation

#### Technical Implementation

**Backend Architecture Changes**:

```python
# app/services/cache.py - NEW

import redis.asyncio as redis
import json
from typing import Optional
from app.models.schemas import GraphResponse

class CacheService:
    """
    Redis-based cache for OpenAlex API responses and computed graphs.

    Cache Strategy:
    - Key: SHA256 hash of (query, limit, layout_algorithm)
    - TTL: 24 hours (OpenAlex data rarely changes daily)
    - Eviction: LRU (least recently used)
    """

    def __init__(self, redis_url: str = "redis://localhost:6379"):
        self.redis = redis.from_url(redis_url, decode_responses=True)
        self.ttl = 86400  # 24 hours

    async def get_cached_graph(self, cache_key: str) -> Optional[GraphResponse]:
        """Retrieve cached graph data"""
        cached = await self.redis.get(cache_key)
        if cached:
            data = json.loads(cached)
            return GraphResponse(**data)
        return None

    async def set_cached_graph(
        self,
        cache_key: str,
        graph: GraphResponse
    ) -> None:
        """Store graph in cache with TTL"""
        await self.redis.setex(
            cache_key,
            self.ttl,
            graph.model_dump_json()
        )

    async def invalidate_query(self, query: str) -> None:
        """Invalidate all cached results for a query"""
        pattern = f"graph:{self._hash_query(query)}:*"
        keys = await self.redis.keys(pattern)
        if keys:
            await self.redis.delete(*keys)

    def _hash_query(self, query: str) -> str:
        """Generate cache key from query"""
        import hashlib
        return hashlib.sha256(query.encode()).hexdigest()[:16]
```

**Updated API Endpoint**:
```python
# app/api/routes.py - Enhanced with caching

from app.services.cache import CacheService

cache_service = CacheService()

@router.get("/search", response_model=GraphResponse)
async def search_papers(
    query: str = Query(..., min_length=1),
    limit: int = Query(50, ge=10, le=500),
    layout: str = Query("force-directed", regex="^(force-directed|hierarchical|circular)$")
):
    """
    Search papers with caching.

    Cache Strategy:
    1. Generate cache key from (query, limit, layout)
    2. Check Redis for cached result
    3. If miss: fetch from OpenAlex, compute graph, cache result
    4. Return cached or fresh data
    """
    # Generate cache key
    cache_key = f"graph:{hash(query)}:{limit}:{layout}"

    # Try cache first
    cached = await cache_service.get_cached_graph(cache_key)
    if cached:
        logger.info(f"Cache HIT for query: {query}")
        return cached

    # Cache miss - compute fresh data
    logger.info(f"Cache MISS for query: {query}")

    try:
        # Fetch papers from OpenAlex
        papers = await openalex_client.search_papers(query, limit)

        # Build citation network
        graph = await network_builder.build_network_optimized(
            papers,
            layout_algorithm=layout
        )

        # Cache result
        await cache_service.set_cached_graph(cache_key, graph)

        return graph

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch papers: {str(e)}"
        )
```

**Docker Compose Integration**:
```yaml
# docker-compose.yml - Add Redis service

services:
  backend:
    # ... existing backend config
    environment:
      - REDIS_URL=redis://redis:6379
    depends_on:
      - redis

  frontend:
    # ... existing frontend config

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

**Acceptance Criteria**:
- ✅ Cache hit rate > 80% for repeated queries
- ✅ Cache hit response time < 200ms
- ✅ Cache miss response time same as uncached (no overhead)
- ✅ Redis memory limit enforced (256MB max)
- ✅ LRU eviction works correctly
- ✅ Test coverage: cache logic 100%
- ✅ Docker Compose includes Redis service

---

### Phase 4.4: Graph Export (PNG/SVG/JSON)

**Problem**: Researchers need to export graphs for papers, presentations, reports

**Solution**: Multi-format export with minimal UI clutter

#### Technical Implementation

**Component Design**:

```tsx
// components/ExportMenu.tsx (Rams-compliant minimalist)

import styles from './ExportMenu.module.css';
import { useState } from 'react';

interface ExportMenuProps {
  graphRef: React.RefObject<any>;  // ForceGraph ref
  graphData: GraphData;
}

export default function ExportMenu({ graphRef, graphData }: ExportMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  const exportPNG = () => {
    const canvas = graphRef.current?.getCanvas();
    if (!canvas) return;

    const link = document.createElement('a');
    link.download = `citation-network-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const exportSVG = () => {
    // Convert canvas to SVG using dom-to-image or similar
    // (Implementation details omitted for brevity)
  };

  const exportJSON = () => {
    const dataStr = JSON.stringify(graphData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.download = `citation-network-${Date.now()}.json`;
    link.href = url;
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.menu}>
      <button
        className={styles.trigger}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Export graph"
      >
        ⤓ Export
      </button>

      {isOpen && (
        <div className={styles.dropdown}>
          <button onClick={exportPNG}>PNG Image</button>
          <button onClick={exportSVG}>SVG Vector</button>
          <button onClick={exportJSON}>JSON Data</button>
        </div>
      )}
    </div>
  );
}
```

**CSS (Minimalist dropdown)**:
```css
/* ExportMenu.module.css */

.menu {
  position: fixed;
  top: 20px;
  right: 20px;
}

.trigger {
  padding: 10px 16px;
  background: #FFFFFF;
  border: 1px solid #333333;
  color: #333333;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.trigger:hover {
  background: #FF4400;
  color: #FFFFFF;
  border-color: #FF4400;
}

.dropdown {
  position: absolute;
  top: 48px;
  right: 0;
  background: #FFFFFF;
  border: 1px solid #CCCCCC;
  min-width: 160px;
}

.dropdown button {
  display: block;
  width: 100%;
  padding: 12px 16px;
  background: none;
  border: none;
  text-align: left;
  font-size: 14px;
  color: #333333;
  cursor: pointer;
  border-bottom: 1px solid #F5F5F5;
}

.dropdown button:last-child {
  border-bottom: none;
}

.dropdown button:hover {
  background: #F5F5F5;
  color: #FF4400;
}
```

**Acceptance Criteria**:
- ✅ PNG export: Full graph at current zoom level
- ✅ SVG export: Vector format for high-quality prints
- ✅ JSON export: Complete graph data for external tools
- ✅ Export menu positioned top-right (non-intrusive)
- ✅ No more than 3 export options (avoid feature creep)
- ✅ Rams compliance: Minimal UI, orange accents only on hover
- ✅ Test coverage: Export functions 80%+

---

### Phase 4.5: Search Suggestions (Autocomplete)

**Problem**: Users don't know what research topics have enough OpenAlex data

**Solution**: Debounced autocomplete with popular/recent searches

#### Technical Implementation

**Backend Endpoint**:
```python
# app/api/routes.py - NEW

@router.get("/suggestions", response_model=list[str])
async def get_search_suggestions(
    q: str = Query(..., min_length=2),
    limit: int = Query(10, ge=5, le=20)
):
    """
    Provide search suggestions based on:
    1. Popular OpenAlex concepts
    2. Recent successful searches (from cache keys)

    Returns: List of suggested query strings
    """
    suggestions = []

    # Get popular OpenAlex concepts matching query
    # (Simplified - real implementation would query OpenAlex concepts API)
    popular_concepts = [
        "machine learning",
        "neural networks",
        "deep learning",
        "natural language processing",
        "computer vision"
    ]

    suggestions = [
        c for c in popular_concepts
        if q.lower() in c.lower()
    ][:limit]

    return suggestions
```

**Frontend Component**:
```tsx
// components/Autocomplete.tsx

import { useState, useEffect } from 'react';
import { useDebouncedValue } from '@/hooks/useDebounce';
import styles from './Autocomplete.module.css';

interface AutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (value: string) => void;
}

export default function Autocomplete({
  value,
  onChange,
  onSelect
}: AutocompleteProps) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debouncedValue = useDebouncedValue(value, 300);

  useEffect(() => {
    if (debouncedValue.length < 2) {
      setSuggestions([]);
      return;
    }

    fetch(`/api/suggestions?q=${encodeURIComponent(debouncedValue)}`)
      .then(res => res.json())
      .then(data => {
        setSuggestions(data);
        setShowSuggestions(true);
      });
  }, [debouncedValue]);

  return (
    <div className={styles.container}>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setShowSuggestions(true)}
        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
        placeholder="Search research topics..."
      />

      {showSuggestions && suggestions.length > 0 && (
        <ul className={styles.suggestions}>
          {suggestions.map((s, i) => (
            <li
              key={i}
              onClick={() => {
                onSelect(s);
                setShowSuggestions(false);
              }}
            >
              {s}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

**Acceptance Criteria**:
- ✅ Suggestions appear after 300ms debounce
- ✅ Maximum 10 suggestions shown
- ✅ Keyboard navigation (arrow keys, Enter to select)
- ✅ Suggestions list styled minimally (no drop shadows)
- ✅ API endpoint response time < 100ms
- ✅ Test coverage: autocomplete logic 85%+

---

## Task Breakdown - Phase 4

### Phase 4.1: Performance Optimization (3 days)

**Backend Tasks**:
- [ ] **Task 4.1.1**: Implement server-side layout computation
  - Add layout algorithms (spring, hierarchical, circular)
  - Pre-compute node positions in `CitationNetworkBuilder`
  - Add `layout_algorithm` parameter to `/search` endpoint
  - **Assigned**: backend-dev
  - **Test**: Layout computation < 2s for 500 nodes
  - **Duration**: 1 day

- [ ] **Task 4.1.2**: Implement graph pruning logic
  - Add centrality-based node filtering
  - Limit max nodes to 500 by default
  - Add configurable `max_nodes` parameter
  - **Assigned**: backend-dev
  - **Test**: Pruning maintains top N most central nodes
  - **Duration**: 0.5 days

**Frontend Tasks**:
- [ ] **Task 4.1.3**: Optimize ForceGraph rendering
  - Replace DOM rendering with Canvas API
  - Implement `nodeCanvasObject` for faster draws
  - Add zoom/pan throttling
  - **Assigned**: frontend-dev
  - **Test**: 60 FPS with 500 nodes
  - **Duration**: 1 day

- [ ] **Task 4.1.4**: Performance benchmarking suite
  - Add Lighthouse CI to measure load times
  - Add FPS monitoring for graph interactions
  - Document performance baselines
  - **Assigned**: frontend-dev
  - **Test**: All benchmarks pass
  - **Duration**: 0.5 days

**Checkpoint 4.1**: Graph renders 500 nodes smoothly (60 FPS), load time < 3s

---

### Phase 4.2: Interactive Filters & Detail Panel (3 days)

**Frontend Tasks**:
- [ ] **Task 4.2.1**: Implement FilterPanel component
  - Year range slider (Rams-styled)
  - Citation threshold input
  - Community checkboxes
  - **Assigned**: frontend-dev
  - **Test**: All filters work independently and combined
  - **Duration**: 1 day

- [ ] **Task 4.2.2**: Implement DetailPanel component
  - Slide-out animation (right side)
  - Display paper metadata
  - Link to DOI/OpenAlex page
  - **Assigned**: frontend-dev
  - **Test**: Panel appears on node click, closes on X or Escape
  - **Duration**: 1 day

- [ ] **Task 4.2.3**: Create `useGraphFilters` hook
  - Filter logic (year, citations, communities, search)
  - Memoized filtering for performance
  - Filter state management
  - **Assigned**: frontend-dev
  - **Test**: Filter logic 100% coverage
  - **Duration**: 0.5 days

- [ ] **Task 4.2.4**: Rams design review
  - Verify colors (white/gray/orange only)
  - Ensure no gradients or shadows
  - Check spacing and alignment
  - **Assigned**: reviewer
  - **Test**: Design audit passes
  - **Duration**: 0.5 days

**Checkpoint 4.2**: Users can filter graph and inspect nodes without UI clutter

---

### Phase 4.3: Redis Caching Layer (2 days)

**Backend Tasks**:
- [ ] **Task 4.3.1**: Implement CacheService
  - Redis connection management
  - Get/set/invalidate methods
  - Cache key generation (hash-based)
  - **Assigned**: backend-dev
  - **Test**: Cache CRUD operations work
  - **Duration**: 0.5 days

- [ ] **Task 4.3.2**: Integrate caching into `/search` endpoint
  - Add cache check before OpenAlex fetch
  - Store computed graphs in cache
  - Set TTL to 24 hours
  - **Assigned**: backend-dev
  - **Test**: Cache hit/miss logged correctly
  - **Duration**: 0.5 days

- [ ] **Task 4.3.3**: Add Redis to Docker Compose
  - Define Redis service
  - Configure memory limits (256MB)
  - Set LRU eviction policy
  - **Assigned**: backend-dev
  - **Test**: `docker-compose up` includes Redis
  - **Duration**: 0.5 days

- [ ] **Task 4.3.4**: Cache performance testing
  - Measure cache hit rate
  - Benchmark cache hit vs miss latency
  - Verify eviction works under memory pressure
  - **Assigned**: backend-dev
  - **Test**: Cache hit < 200ms, hit rate > 80%
  - **Duration**: 0.5 days

**Checkpoint 4.3**: Repeated searches return instantly from cache

---

### Phase 4.4: Graph Export (1 day)

**Frontend Tasks**:
- [ ] **Task 4.4.1**: Implement ExportMenu component
  - PNG export (canvas.toDataURL)
  - JSON export (download blob)
  - SVG export (optional, if time permits)
  - **Assigned**: frontend-dev
  - **Test**: All export formats download correctly
  - **Duration**: 0.75 days

- [ ] **Task 4.4.2**: Design review for export UI
  - Verify minimalist dropdown styling
  - Ensure positioned top-right (non-intrusive)
  - Check Rams compliance
  - **Assigned**: reviewer
  - **Test**: Design audit passes
  - **Duration**: 0.25 days

**Checkpoint 4.4**: Users can export graphs in PNG and JSON formats

---

### Phase 4.5: Search Suggestions (1 day)

**Backend Tasks**:
- [ ] **Task 4.5.1**: Implement `/suggestions` endpoint
  - Query OpenAlex concepts API
  - Return top 10 matching suggestions
  - Add response caching (Redis)
  - **Assigned**: backend-dev
  - **Test**: Suggestions return < 100ms
  - **Duration**: 0.5 days

**Frontend Tasks**:
- [ ] **Task 4.5.2**: Implement Autocomplete component
  - Debounced API calls (300ms)
  - Keyboard navigation
  - Rams-styled suggestions list
  - **Assigned**: frontend-dev
  - **Test**: Autocomplete works, no excessive API calls
  - **Duration**: 0.5 days

**Checkpoint 4.5**: Search box provides helpful suggestions

---

## Phase 5: Advanced Analysis Features (Future Scope)

**Duration**: 8 days
**Priority**: P2 (Post-MVP launch)

### Phase 5.1: Time-Series Evolution Analysis (3 days)

**Feature**: Visualize how citation networks evolve over time

**Technical Approach**:
- Backend: Generate snapshots of graph at different time windows
- Frontend: Timeline slider to scrub through years
- Animation: Smooth transitions between graph states

**Rams Concern**: Risk of UI clutter with timeline controls
**Mitigation**: Minimal timeline scrubber, hide when not in use

---

### Phase 5.2: Multi-Layer Network (Author-Paper-Institution) (3 days)

**Feature**: Analyze author collaboration networks alongside paper citations

**Technical Approach**:
- Backend: Build multi-partite graph with NetworkX
- Frontend: Toggle between layer views
- Filtering: Show authors with > N papers

**Rams Concern**: Complexity may confuse users
**Mitigation**: Simple toggle, clear visual distinction between layers

---

### Phase 5.3: Dark Mode (2 days)

**Feature**: Rams-compliant dark color scheme

**Technical Approach**:
- Color palette: Dark gray (#1A1A1A) background, light gray (#CCCCCC) text, same orange accent
- CSS variables for theming
- User preference saved to localStorage

**Rams Compliance**: ✅ Maintains minimalism, just inverts light/dark values

---

## Phase 6: Reporting & Collaboration (Future Scope)

**Duration**: 10 days
**Priority**: P3 (Long-term roadmap)

### Phase 6.1: PDF Report Generation (4 days)

**Feature**: Export analysis as formatted PDF report

**Concerns**:
- Risk of feature creep (many customization requests)
- Rams principle violation if over-designed

**Mitigation**: Fixed template, no customization

---

### Phase 6.2: User Authentication & Saved Searches (6 days)

**Feature**: User accounts to save favorite searches

**Concerns**:
- Not needed for MVP academic tool
- Adds complexity without proportional value

**Decision**: Defer until user demand is proven

---

## Architecture Evolution Diagram

```mermaid
graph TB
    subgraph "Phase 3: Docker Integration"
        Backend[FastAPI Backend]
        Frontend[Next.js Frontend]
        Backend -->|HTTP| Frontend
    end

    subgraph "Phase 4: Core Enhancements"
        Backend --> Redis[Redis Cache]
        Backend --> Layout[Server-side Layout Engine]
        Frontend --> Filters[Filter Panel]
        Frontend --> Details[Detail Panel]
        Frontend --> Export[Export Menu]
        Frontend --> Autocomplete[Search Suggestions]
    end

    subgraph "Phase 5: Advanced Features"
        Backend --> TimeSeries[Time-Series Analysis]
        Backend --> MultiLayer[Multi-Layer Graphs]
        Frontend --> DarkMode[Dark Mode Theme]
    end

    subgraph "Phase 6: Reporting (Future)"
        Backend --> PDF[PDF Generator]
        Backend --> Auth[User Auth System]
    end

    style Redis fill:#FF4400,color:#FFF
    style Layout fill:#FF4400,color:#FFF
    style Filters fill:#FF4400,color:#FFF
    style Details fill:#FF4400,color:#FFF
    style Export fill:#FF4400,color:#FFF
    style Autocomplete fill:#FF4400,color:#FFF
```

---

## Technical Risks and Mitigation

### Phase 4 Risks

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| **R4.1**: Server-side layout computation too slow (> 5s) | High | Medium | Use faster algorithms (KK instead of spring), limit graph size |
| **R4.2**: Redis memory overflow crashes service | High | Low | Enforce 256MB limit, LRU eviction, monitoring alerts |
| **R4.3**: Canvas rendering breaks on certain browsers | Medium | Low | Feature detection, fallback to DOM rendering |
| **R4.4**: Filter combinations produce empty graphs | Medium | Medium | Show "No results" message, suggest relaxing filters |
| **R4.5**: Export PNG quality too low for publications | Medium | Medium | Add high-DPI export option (2x, 3x scaling) |
| **R4.6**: Autocomplete suggestions irrelevant | Low | Medium | Improve suggestion algorithm with user feedback |

---

## Testing Strategy

### Phase 4 Testing Requirements

**Unit Tests** (Coverage target: 85%+):
- CacheService: Get/set/invalidate operations
- Filter logic: All combinations of filters
- Export functions: PNG/SVG/JSON generation
- Layout algorithms: Correct position computation

**Integration Tests**:
- Backend + Redis: Cache hit/miss scenarios
- Frontend filters + graph rendering: Filtered data displays correctly
- Export menu + graph ref: Exports capture correct data

**End-to-End Tests** (Playwright):
- E2E-7: Search → Apply filters → Graph updates
- E2E-8: Click node → Detail panel opens → External link works
- E2E-9: Export PNG → File downloads successfully
- E2E-10: Type in search → Suggestions appear → Select suggestion

**Performance Tests**:
- Benchmark: 500-node graph renders at 60 FPS
- Benchmark: Cache hit response < 200ms
- Benchmark: Filter application < 100ms

---

## Performance Considerations

### Phase 4 Performance Targets

| Metric | Target | Measurement Method |
|--------|--------|--------------------|
| Graph render (500 nodes) | 60 FPS | Chrome DevTools FPS meter |
| Initial load time | < 3s | Lighthouse CI |
| Cache hit latency | < 200ms | Backend logging |
| Filter application | < 100ms | React Profiler |
| Export PNG generation | < 2s | User-facing timer |
| Autocomplete response | < 100ms | Network tab |

### Optimization Techniques

1. **Memoization**: Filter results, graph data transformations
2. **Debouncing**: Autocomplete API calls, filter updates
3. **Throttling**: Zoom/pan event handlers
4. **Code Splitting**: Lazy-load export functionality
5. **Server-side Computation**: Layout positions, graph pruning

---

## Rams Design Compliance Checklist

### Phase 4 Design Principles Verification

For each new component, verify:

- [ ] **Innovative**: Adds functional value, not just visual novelty
- [ ] **Useful**: Solves real user problem (filters, exports, caching)
- [ ] **Aesthetic**: Clean lines, no decoration, grid-based layout
- [ ] **Understandable**: Purpose clear at a glance
- [ ] **Unobtrusive**: Doesn't distract from graph visualization
- [ ] **Honest**: UI elements reflect actual functionality
- [ ] **Long-lasting**: Avoids trendy design (timeless minimalism)
- [ ] **Thorough**: Attention to spacing, alignment, typography
- [ ] **Environmentally-friendly**: Resource-efficient (caching reduces API calls)
- [ ] **Minimal**: Every element justified ("Less but better")

### Color Palette Enforcement

**Allowed**:
- Background: `#FFFFFF`, `#F5F5F5`
- Text: `#333333`, `#666666` (secondary)
- Borders: `#CCCCCC`
- Active states: `#FF4400` (orange)

**Forbidden**:
- Gradients
- Drop shadows
- Multiple accent colors
- Decorative patterns

---

## Acceptance Criteria - Phase 4 Complete

### Functional Criteria

- ✅ F4.1: Graph with 500 nodes renders at 60 FPS
- ✅ F4.2: Users can filter by year, citations, community
- ✅ F4.3: Clicking a node opens detail panel with metadata
- ✅ F4.4: Users can export graph as PNG and JSON
- ✅ F4.5: Search box provides autocomplete suggestions
- ✅ F4.6: Repeated searches load from cache (< 200ms)
- ✅ F4.7: All filters can be combined without errors
- ✅ F4.8: Export menu positioned top-right, non-intrusive

### Technical Criteria

- ✅ T4.1: Backend test coverage ≥ 85%
- ✅ T4.2: Frontend test coverage ≥ 80%
- ✅ T4.3: E2E tests cover all new features (4 new scenarios)
- ✅ T4.4: Redis integrated into Docker Compose
- ✅ T4.5: Server-side layout computation < 2s for 500 nodes
- ✅ T4.6: No DRY violations (code duplication)
- ✅ T4.7: No KISS violations (over-engineering)
- ✅ T4.8: Zero silent failures (all errors surfaced)

### Design Criteria

- ✅ D4.1: All new components use only white/gray/orange palette
- ✅ D4.2: No gradients or drop shadows anywhere
- ✅ D4.3: FilterPanel left-aligned, minimal visual weight
- ✅ D4.4: DetailPanel slide animation smooth (0.2s)
- ✅ D4.5: Export menu dropdown styled minimally
- ✅ D4.6: Autocomplete suggestions list has no decoration
- ✅ D4.7: All interactive elements use orange only on hover/active
- ✅ D4.8: Rams design audit passes with 0 violations

---

## Migration Path from Phase 3 → Phase 4

### Prerequisites

Before starting Phase 4:
1. ✅ Phase 3 complete (Docker, E2E tests, production config)
2. ✅ All Phase 1-3 tests passing
3. ✅ Docker Compose successfully runs full stack
4. ✅ No open bugs or blockers

### Implementation Order

**Week 1**:
- Day 1-3: Phase 4.1 (Performance Optimization)
- Day 4-5: Phase 4.2 Part 1 (FilterPanel)

**Week 2**:
- Day 1: Phase 4.2 Part 2 (DetailPanel)
- Day 2-3: Phase 4.3 (Redis Caching)
- Day 4: Phase 4.4 (Graph Export)
- Day 5: Phase 4.5 (Autocomplete)

### Rollout Strategy

1. **Development**: Implement in feature branches
2. **Testing**: Merge to `develop` branch, run E2E suite
3. **Staging**: Deploy to staging environment, manual QA
4. **Production**: Deploy to production after 24h soak test

---

## References

### Technical Documentation
- [NetworkX Layout Algorithms](https://networkx.org/documentation/stable/reference/drawing.html)
- [Redis Caching Best Practices](https://redis.io/docs/manual/patterns/caching/)
- [Canvas API Performance Guide](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas)
- [React Force Graph Documentation](https://github.com/vasturiano/react-force-graph)

### Design References
- [Dieter Rams: Less but Better](https://www.vitsoe.com/us/about/dieter-rams)
- [Minimalist UI Patterns](https://www.nngroup.com/articles/minimalism-simplicity/)

### Project Context
- `.claude/docs/specs/phase3-integration-docker-deployment-spec.md` - Docker architecture
- `docs/diagrams/phase3-integration-architecture.mermaid` - System diagram
- `.claude/progress/PROGRESS.md` - Current project status

---

## Next Steps After Phase 4

### Phase 5 Prerequisites
- ✅ Phase 4 complete and deployed to production
- ✅ User feedback collected (2+ weeks of usage)
- ✅ Performance baselines documented
- ✅ No critical bugs in Phase 4 features

### Decision Point: Phase 5 Go/No-Go
- **Evaluate**: User demand for advanced features (time-series, multi-layer)
- **Measure**: Usage metrics (which features used most?)
- **Decide**: Prioritize Phase 5 features based on actual user needs

---

**Document Version**: 1.0
**Author**: planner agent
**Date**: 2025-12-28
**Status**: Ready for Review
**Next Action**: Assign Phase 4.1 to backend-dev agent
