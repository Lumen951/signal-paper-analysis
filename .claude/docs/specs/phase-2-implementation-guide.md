# Phase 2 Implementation Guide - Frontend Visualization

**Version**: 1.0.0
**Date**: 2025-12-27
**Author**: Architecture Planner Agent
**Status**: Ready for Execution

---

## Executive Summary

This guide provides comprehensive, executable specifications for implementing Phase 2 of the Academic Paper Analysis Tool. Phase 2 focuses exclusively on frontend development: Rams-style UI components, force-directed graph visualization, and API integration with transparent error handling.

**Duration**: 2-3 weeks
**Primary Agent**: frontend-dev
**Supporting Agents**: planner (design review), reviewer (code quality)

**Core Principles (Non-negotiable)**:
- Test-Driven Development (TDD): Write tests first
- Dieter Rams Design: Strict adherence to 10 principles
- Transparent Error Handling: No silent failures, show users what happened
- DRY: Zero component duplication
- KISS: Simplest viable UI patterns

**Design Constraints**:
- Colors: ONLY white (#FFFFFF, #F5F5F5), dark gray (#333333, #666666, #999999), orange (#FF4400)
- Zero gradients
- Zero shadows (box-shadow, drop-shadow, text-shadow)
- Grid-based layout with generous whitespace
- Simple geometric shapes (rectangles, circles)

---

## Epic 2.1: Rams-Style UI Components (TDD)

**Goal**: Build minimalist, functional UI components that strictly follow Dieter Rams' design principles

**Duration**: 4-5 days
**Test Coverage Target**: ≥ 80%

---

### Task 2.1.1: SearchBar Component (TDD)

**Assigned**: frontend-dev
**Priority**: CRITICAL
**Estimated Effort**: 6-8 hours
**Dependencies**: Phase 0 complete (Next.js skeleton)

#### Component Design Specification

**Philosophy**: "Less but better" - The search bar must be the primary interaction point, immediately understandable, unobtrusive.

**Visual Requirements**:
- Clean white rectangle with subtle 1px gray border
- No rounded corners (max border-radius: 0)
- No placeholder text (use label above)
- No search icon decoration (text only)
- Focused state: orange 2px border (#FF4400)
- Font: System font stack, 16px
- Padding: 12px horizontal, 8px vertical
- Width: 100% max-width 600px, centered

#### Implementation

**File**: `frontend/src/components/SearchBar.tsx`

```typescript
/**
 * SearchBar Component
 *
 * Design Philosophy: Dieter Rams' Principle 3 - "Good design is aesthetic"
 * - Minimalist, industrial aesthetic
 * - Only essential elements
 * - Color only on interaction (orange focus state)
 *
 * Accessibility:
 * - Keyboard shortcuts (Cmd+K / Ctrl+K)
 * - ARIA labels
 * - Focus management
 */

'use client'

import { useState, useEffect, useRef } from 'react'
import styles from './SearchBar.module.css'

export interface SearchBarProps {
  /** Callback when search is submitted */
  onSearch: (query: string) => void
  /** Initial query value */
  initialValue?: string
  /** Whether search is in progress */
  isLoading?: boolean
  /** Placeholder text (avoid if possible per Rams) */
  placeholder?: string
  /** Accessibility label */
  ariaLabel?: string
}

export default function SearchBar({
  onSearch,
  initialValue = '',
  isLoading = false,
  placeholder = '',
  ariaLabel = 'Search academic papers'
}: SearchBarProps) {
  const [query, setQuery] = useState(initialValue)
  const inputRef = useRef<HTMLInputElement>(null)

  // Keyboard shortcut: Cmd+K (Mac) or Ctrl+K (Windows/Linux)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()

    // Validate non-empty query
    if (!query.trim()) {
      return
    }

    onSearch(query.trim())
  }

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={styles.searchForm}
      role="search"
    >
      <label htmlFor="paper-search" className={styles.label}>
        Search Academic Papers
      </label>

      <div className={styles.inputWrapper}>
        <input
          id="paper-search"
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleChange}
          className={styles.input}
          placeholder={placeholder}
          aria-label={ariaLabel}
          disabled={isLoading}
          autoComplete="off"
          spellCheck="false"
        />

        <button
          type="submit"
          className={styles.submitButton}
          disabled={isLoading || !query.trim()}
          aria-label="Search"
        >
          {isLoading ? 'Searching...' : 'Search'}
        </button>
      </div>

      {/* Keyboard hint */}
      <p className={styles.hint}>
        Press <kbd className={styles.kbd}>⌘ K</kbd> or <kbd className={styles.kbd}>Ctrl K</kbd> to focus
      </p>
    </form>
  )
}
```

**File**: `frontend/src/components/SearchBar.module.css`

```css
/**
 * SearchBar Styles - Rams-compliant
 *
 * Design Rules:
 * - Colors: White (#FFF), Gray (#333, #666, #999), Orange (#FF4400)
 * - No gradients
 * - No shadows
 * - Grid-based layout (8px base unit)
 * - Generous whitespace
 */

.searchForm {
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  padding: 24px 16px;
}

/* Label: Clear hierarchy */
.label {
  display: block;
  font-size: 14px;
  font-weight: 400;
  color: #666666;
  margin-bottom: 8px;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

/* Input wrapper: Flexbox for input + button */
.inputWrapper {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

/* Input: Clean, minimal */
.input {
  flex: 1;
  padding: 12px 16px;
  font-size: 16px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
  color: #333333;
  background-color: #FFFFFF;
  border: 1px solid #CCCCCC;
  border-radius: 0; /* No rounded corners */
  outline: none;
  transition: border-color 0.15s ease;
}

/* Input focus: Orange accent (ONLY active state) */
.input:focus {
  border-color: #FF4400;
  border-width: 2px;
  padding: 11px 15px; /* Adjust for thicker border */
}

/* Input disabled: Subtle indication */
.input:disabled {
  background-color: #F5F5F5;
  color: #999999;
  cursor: not-allowed;
}

/* Submit button: Minimal, tool-like */
.submitButton {
  padding: 12px 24px;
  font-size: 14px;
  font-weight: 500;
  color: #FFFFFF;
  background-color: #333333;
  border: none;
  border-radius: 0;
  cursor: pointer;
  transition: background-color 0.15s ease;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

/* Button hover: Slight lightening */
.submitButton:hover:not(:disabled) {
  background-color: #555555;
}

/* Button active: Orange accent */
.submitButton:active:not(:disabled) {
  background-color: #FF4400;
}

/* Button disabled */
.submitButton:disabled {
  background-color: #CCCCCC;
  cursor: not-allowed;
}

/* Keyboard hint: Subtle, unobtrusive */
.hint {
  font-size: 12px;
  color: #999999;
  text-align: center;
  margin: 0;
}

/* Kbd tag: Minimal key indication */
.kbd {
  display: inline-block;
  padding: 2px 6px;
  font-family: monospace;
  font-size: 11px;
  color: #666666;
  background-color: #F5F5F5;
  border: 1px solid #CCCCCC;
  border-radius: 0;
  margin: 0 2px;
}
```

#### TDD Test Plan

**File**: `frontend/__tests__/SearchBar.test.tsx`

```typescript
/**
 * SearchBar Component Tests - TDD Approach
 *
 * Coverage Target: ≥ 80%
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SearchBar from '@/components/SearchBar'

// ============================================================================
// Test 1: Renders Search Input
// ============================================================================

describe('SearchBar Component', () => {
  it('renders search input with label', () => {
    // Arrange
    const mockOnSearch = jest.fn()

    // Act
    render(<SearchBar onSearch={mockOnSearch} />)

    // Assert
    const label = screen.getByText('Search Academic Papers')
    const input = screen.getByLabelText('Search academic papers')
    const button = screen.getByRole('button', { name: 'Search' })

    expect(label).toBeInTheDocument()
    expect(input).toBeInTheDocument()
    expect(button).toBeInTheDocument()
  })

  // ==========================================================================
  // Test 2: Handles User Input
  // ==========================================================================

  it('updates input value when user types', async () => {
    const mockOnSearch = jest.fn()
    const user = userEvent.setup()

    render(<SearchBar onSearch={mockOnSearch} />)

    const input = screen.getByLabelText('Search academic papers') as HTMLInputElement

    // Type query
    await user.type(input, 'machine learning')

    expect(input.value).toBe('machine learning')
  })

  // ==========================================================================
  // Test 3: Calls onSearch on Submit
  // ==========================================================================

  it('calls onSearch with query when form is submitted', async () => {
    const mockOnSearch = jest.fn()
    const user = userEvent.setup()

    render(<SearchBar onSearch={mockOnSearch} />)

    const input = screen.getByLabelText('Search academic papers')
    const button = screen.getByRole('button', { name: 'Search' })

    // Type and submit
    await user.type(input, 'neural networks')
    await user.click(button)

    expect(mockOnSearch).toHaveBeenCalledWith('neural networks')
    expect(mockOnSearch).toHaveBeenCalledTimes(1)
  })

  // ==========================================================================
  // Test 4: Prevents Empty Query Submission
  // ==========================================================================

  it('does not call onSearch for empty query', async () => {
    const mockOnSearch = jest.fn()
    const user = userEvent.setup()

    render(<SearchBar onSearch={mockOnSearch} />)

    const button = screen.getByRole('button', { name: 'Search' })

    // Try to submit empty
    await user.click(button)

    expect(mockOnSearch).not.toHaveBeenCalled()
  })

  // ==========================================================================
  // Test 5: Trims Whitespace
  // ==========================================================================

  it('trims whitespace from query', async () => {
    const mockOnSearch = jest.fn()
    const user = userEvent.setup()

    render(<SearchBar onSearch={mockOnSearch} />)

    const input = screen.getByLabelText('Search academic papers')
    const button = screen.getByRole('button', { name: 'Search' })

    await user.type(input, '  deep learning  ')
    await user.click(button)

    expect(mockOnSearch).toHaveBeenCalledWith('deep learning')
  })

  // ==========================================================================
  // Test 6: Keyboard Shortcut (Cmd+K)
  // ==========================================================================

  it('focuses input on Cmd+K / Ctrl+K', () => {
    const mockOnSearch = jest.fn()

    render(<SearchBar onSearch={mockOnSearch} />)

    const input = screen.getByLabelText('Search academic papers')

    // Simulate Cmd+K (Mac)
    fireEvent.keyDown(window, { key: 'k', metaKey: true })

    expect(document.activeElement).toBe(input)
  })

  // ==========================================================================
  // Test 7: Loading State
  // ==========================================================================

  it('disables input and button when loading', () => {
    const mockOnSearch = jest.fn()

    render(<SearchBar onSearch={mockOnSearch} isLoading={true} />)

    const input = screen.getByLabelText('Search academic papers') as HTMLInputElement
    const button = screen.getByRole('button', { name: /Searching/i })

    expect(input.disabled).toBe(true)
    expect(button.disabled).toBe(true)
    expect(button).toHaveTextContent('Searching...')
  })

  // ==========================================================================
  // Test 8: Initial Value
  // ==========================================================================

  it('renders with initial value', () => {
    const mockOnSearch = jest.fn()

    render(<SearchBar onSearch={mockOnSearch} initialValue="quantum computing" />)

    const input = screen.getByLabelText('Search academic papers') as HTMLInputElement

    expect(input.value).toBe('quantum computing')
  })

  // ==========================================================================
  // Test 9: Accessibility (ARIA)
  // ==========================================================================

  it('has proper ARIA labels', () => {
    const mockOnSearch = jest.fn()

    render(<SearchBar onSearch={mockOnSearch} />)

    const form = screen.getByRole('search')
    const input = screen.getByLabelText('Search academic papers')

    expect(form).toBeInTheDocument()
    expect(input).toHaveAttribute('aria-label', 'Search academic papers')
  })
})
```

#### Design Review Checklist

**File**: `.claude/docs/reviews/searchbar-design-review.md`

**Rams Principles Compliance**:

- [ ] **Principle 1: Innovative** - Uses keyboard shortcuts (Cmd+K)
- [ ] **Principle 2: Useful** - Clear search functionality
- [ ] **Principle 3: Aesthetic** - Minimalist, no decoration
- [ ] **Principle 4: Understandable** - Obvious purpose (search bar)
- [ ] **Principle 5: Unobtrusive** - No visual noise, clean layout
- [ ] **Principle 6: Honest** - Shows real states (loading, disabled)
- [ ] **Principle 7: Long-lasting** - Timeless design, no trends
- [ ] **Principle 8: Detailed** - Proper spacing, typography
- [ ] **Principle 9: Environmentally-friendly** - Minimal CSS, efficient
- [ ] **Principle 10: Less but better** - Only essential elements

**Color Audit**:
- [ ] Background: White (#FFFFFF) ✅
- [ ] Border: Gray (#CCCCCC) ✅
- [ ] Text: Dark gray (#333333) ✅
- [ ] Label: Medium gray (#666666) ✅
- [ ] Focus border: Orange (#FF4400) ✅
- [ ] Button: Dark gray (#333333) ✅
- [ ] Button active: Orange (#FF4400) ✅
- [ ] NO gradients ✅
- [ ] NO shadows ✅

#### Acceptance Criteria

- [ ] All 9 tests pass (100% pass rate)
- [ ] Test coverage ≥ 80%
- [ ] Rams design review passes (all 10 principles)
- [ ] Color audit passes (only white/gray/orange)
- [ ] No gradients, no shadows
- [ ] Keyboard shortcut works (Cmd+K / Ctrl+K)
- [ ] Accessibility: ARIA labels, focus management
- [ ] Loading state displays correctly
- [ ] Empty query validation works

---

### Task 2.1.2: Loading Component

**File**: `frontend/src/components/Loading.tsx`

```typescript
/**
 * Loading Component
 *
 * Design: Minimal loading indicator
 * - No spinners or complex animations
 * - Simple text indication (Rams Principle 10: Less but better)
 */

'use client'

import styles from './Loading.module.css'

export interface LoadingProps {
  message?: string
}

export default function Loading({ message = 'Loading...' }: LoadingProps) {
  return (
    <div className={styles.loading} role="status" aria-live="polite">
      <p className={styles.message}>{message}</p>
    </div>
  )
}
```

**File**: `frontend/src/components/Loading.module.css`

```css
.loading {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  padding: 40px;
}

.message {
  font-size: 14px;
  color: #666666;
  margin: 0;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}
```

**Test**: `frontend/__tests__/Loading.test.tsx`

```typescript
import { render, screen } from '@testing-library/react'
import Loading from '@/components/Loading'

describe('Loading Component', () => {
  it('renders default loading message', () => {
    render(<Loading />)
    expect(screen.getByText('Loading...')).toBeInTheDocument()
  })

  it('renders custom message', () => {
    render(<Loading message="Fetching papers..." />)
    expect(screen.getByText('Fetching papers...')).toBeInTheDocument()
  })

  it('has proper accessibility attributes', () => {
    render(<Loading />)
    const element = screen.getByRole('status')
    expect(element).toHaveAttribute('aria-live', 'polite')
  })
})
```

---

## Epic 2.2: Force-Directed Graph Visualization

**Goal**: Build interactive citation network visualization using react-force-graph-2d

**Duration**: 5-6 days
**Test Coverage Target**: ≥ 80%

---

### Task 2.2.1: ForceGraph Component (TDD)

**Assigned**: frontend-dev
**Priority**: CRITICAL
**Estimated Effort**: 10-12 hours
**Dependencies**: Epic 2.1

#### Component Design

**Visual Requirements**:
- Nodes: Simple circles, no gradients
- Node color: By community (muted palette)
- Node size: Proportional to cited_by_count
- Links: Thin gray lines (#CCCCCC)
- Background: White (#FFFFFF)
- No decorative elements
- Zoom/pan controls: Minimal, unobtrusive

#### Implementation

**File**: `frontend/src/components/ForceGraph.tsx`

```typescript
/**
 * ForceGraph Component
 *
 * Visualizes citation network as force-directed graph
 *
 * Design: Rams Principle 3 - Aesthetic through simplicity
 * - Simple geometric shapes (circles)
 * - Muted colors for communities
 * - No visual clutter
 */

'use client'

import { useRef, useCallback, useMemo } from 'react'
import dynamic from 'next/dynamic'
import type { GraphData, NodeObject, LinkObject } from 'react-force-graph-2d'
import type { GraphResponse, Node as GraphNode, Link as GraphLink } from '@/types/api'
import styles from './ForceGraph.module.css'

// Dynamic import to avoid SSR issues
const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), { ssr: false })

export interface ForceGraphProps {
  /** Graph data from backend */
  data: GraphResponse
  /** Callback when node is clicked */
  onNodeClick?: (node: GraphNode) => void
  /** Width of graph canvas */
  width?: number
  /** Height of graph canvas */
  height?: number
}

// Community color palette (Rams-compliant: muted, no saturation)
const COMMUNITY_COLORS = [
  '#333333', // Dark gray
  '#666666', // Medium gray
  '#999999', // Light gray
  '#555555', // Charcoal
  '#777777', // Steel gray
  '#888888', // Slate gray
]

export default function ForceGraph({
  data,
  onNodeClick,
  width = 800,
  height = 600
}: ForceGraphProps) {
  const graphRef = useRef<any>()

  // Convert backend graph data to react-force-graph format
  const graphData: GraphData = useMemo(() => {
    return {
      nodes: data.nodes.map(node => ({
        id: node.id,
        title: node.title,
        cited_by_count: node.cited_by_count,
        publication_year: node.publication_year,
        community: node.community ?? 0,
      })),
      links: data.links.map(link => ({
        source: link.source,
        target: link.target,
      }))
    }
  }, [data])

  // Node size: proportional to citation count (min 3px, max 12px)
  const getNodeSize = useCallback((node: NodeObject) => {
    const n = node as any
    const citedBy = n.cited_by_count || 0
    return Math.max(3, Math.min(12, Math.log(citedBy + 1) * 2))
  }, [])

  // Node color: by community
  const getNodeColor = useCallback((node: NodeObject) => {
    const n = node as any
    const communityId = n.community || 0
    return COMMUNITY_COLORS[communityId % COMMUNITY_COLORS.length]
  }, [])

  // Node label: title (show on hover)
  const getNodeLabel = useCallback((node: NodeObject) => {
    const n = node as any
    return `${n.title}\nCitations: ${n.cited_by_count}\nYear: ${n.publication_year}`
  }, [])

  // Handle node click
  const handleNodeClick = useCallback((node: NodeObject) => {
    if (onNodeClick) {
      onNodeClick(node as any)
    }
  }, [onNodeClick])

  return (
    <div className={styles.graphContainer}>
      <ForceGraph2D
        ref={graphRef}
        graphData={graphData}
        width={width}
        height={height}
        backgroundColor="#FFFFFF"
        nodeLabel={getNodeLabel}
        nodeVal={getNodeSize}
        nodeColor={getNodeColor}
        nodeRelSize={6}
        linkColor={() => '#CCCCCC'}
        linkWidth={1}
        onNodeClick={handleNodeClick}
        cooldownTicks={100}
        enableZoomPanInteraction={true}
        enableNodeDrag={true}
      />
    </div>
  )
}
```

**File**: `frontend/src/components/ForceGraph.module.css`

```css
.graphContainer {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #FFFFFF;
  border: 1px solid #CCCCCC;
  overflow: hidden;
}
```

#### TDD Test Plan

**File**: `frontend/__tests__/ForceGraph.test.tsx`

```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import ForceGraph from '@/components/ForceGraph'
import type { GraphResponse } from '@/types/api'

// Mock react-force-graph-2d
jest.mock('react-force-graph-2d', () => {
  return function MockForceGraph2D(props: any) {
    return (
      <div data-testid="force-graph-2d">
        <div>Nodes: {props.graphData.nodes.length}</div>
        <div>Links: {props.graphData.links.length}</div>
        <button
          onClick={() => props.onNodeClick(props.graphData.nodes[0])}
        >
          Click Node
        </button>
      </div>
    )
  }
})

describe('ForceGraph Component', () => {
  const mockData: GraphResponse = {
    nodes: [
      {
        id: 'W1',
        title: 'Paper 1',
        cited_by_count: 100,
        publication_year: 2020,
        community: 0
      },
      {
        id: 'W2',
        title: 'Paper 2',
        cited_by_count: 50,
        publication_year: 2021,
        community: 1
      }
    ],
    links: [
      { source: 'W1', target: 'W2' }
    ],
    metadata: {
      total_nodes: 2,
      total_links: 1,
      communities: 2,
      avg_clustering: 0.5
    }
  }

  it('renders graph with correct node count', () => {
    render(<ForceGraph data={mockData} />)

    expect(screen.getByText('Nodes: 2')).toBeInTheDocument()
    expect(screen.getByText('Links: 1')).toBeInTheDocument()
  })

  it('calls onNodeClick when node is clicked', () => {
    const mockOnNodeClick = jest.fn()

    render(<ForceGraph data={mockData} onNodeClick={mockOnNodeClick} />)

    fireEvent.click(screen.getByText('Click Node'))

    expect(mockOnNodeClick).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'W1',
        title: 'Paper 1'
      })
    )
  })

  it('renders empty graph when no data', () => {
    const emptyData: GraphResponse = {
      nodes: [],
      links: [],
      metadata: { total_nodes: 0, total_links: 0, communities: 0 }
    }

    render(<ForceGraph data={emptyData} />)

    expect(screen.getByText('Nodes: 0')).toBeInTheDocument()
    expect(screen.getByText('Links: 0')).toBeInTheDocument()
  })
})
```

---

## Epic 2.3: API Integration

**Goal**: Connect frontend to backend API with transparent error handling

**Duration**: 3-4 days
**Test Coverage Target**: ≥ 85%

---

### Task 2.3.1: usePaperSearch Custom Hook

**File**: `frontend/src/hooks/usePaperSearch.ts`

```typescript
/**
 * usePaperSearch Hook
 *
 * Manages paper search state and API calls
 *
 * Error Handling Philosophy:
 * - All errors are surfaced to UI
 * - No silent failures
 * - Clear, actionable error messages
 */

import { useState, useCallback } from 'react'
import { searchPapers, APIError } from '@/lib/api-client'
import type { GraphResponse } from '@/types/api'

export interface UsePaperSearchResult {
  /** Search query */
  query: string
  /** Loading state */
  isLoading: boolean
  /** Error state (null if no error) */
  error: string | null
  /** Graph data (null if no data) */
  data: GraphResponse | null
  /** Execute search */
  search: (query: string, limit?: number) => Promise<void>
  /** Clear results */
  clear: () => void
}

export function usePaperSearch(): UsePaperSearchResult {
  const [query, setQuery] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<GraphResponse | null>(null)

  const search = useCallback(async (searchQuery: string, limit: number = 50) => {
    // Reset state
    setQuery(searchQuery)
    setIsLoading(true)
    setError(null)
    setData(null)

    try {
      const response = await searchPapers(searchQuery, limit)
      setData(response)
    } catch (err) {
      // Transparent error handling
      if (err instanceof APIError) {
        setError(err.message)
      } else if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('An unexpected error occurred. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  const clear = useCallback(() => {
    setQuery('')
    setError(null)
    setData(null)
  }, [])

  return {
    query,
    isLoading,
    error,
    data,
    search,
    clear
  }
}
```

**File**: `frontend/src/lib/api-client.ts` (extend from Phase 0)

```typescript
/**
 * API Client - Search Papers
 */

export async function searchPapers(
  query: string,
  limit: number = 50
): Promise<GraphResponse> {
  try {
    const params = new URLSearchParams({
      query,
      limit: limit.toString()
    })

    const response = await fetch(`${API_BASE_URL}/api/search?${params}`)

    if (!response.ok) {
      const errorText = await response.text()
      throw new APIError(
        `Search failed: ${response.statusText}`,
        response.status,
        errorText
      )
    }

    return await response.json()
  } catch (error) {
    if (error instanceof APIError) {
      throw error
    }

    throw new APIError(
      'Failed to search papers. Check if backend is running.',
      0,
      error
    )
  }
}
```

**Test**: `frontend/__tests__/usePaperSearch.test.ts`

```typescript
import { renderHook, waitFor } from '@testing-library/react'
import { usePaperSearch } from '@/hooks/usePaperSearch'
import * as apiClient from '@/lib/api-client'

jest.mock('@/lib/api-client')

describe('usePaperSearch Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('initializes with empty state', () => {
    const { result } = renderHook(() => usePaperSearch())

    expect(result.current.query).toBe('')
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeNull()
    expect(result.current.data).toBeNull()
  })

  it('fetches data successfully', async () => {
    const mockData = {
      nodes: [],
      links: [],
      metadata: { total_nodes: 0, total_links: 0, communities: 0 }
    }

    jest.spyOn(apiClient, 'searchPapers').mockResolvedValue(mockData)

    const { result } = renderHook(() => usePaperSearch())

    await result.current.search('test query')

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.data).toEqual(mockData)
    expect(result.current.error).toBeNull()
    expect(result.current.query).toBe('test query')
  })

  it('handles API errors transparently', async () => {
    const mockError = new apiClient.APIError('Network error', 0)

    jest.spyOn(apiClient, 'searchPapers').mockRejectedValue(mockError)

    const { result } = renderHook(() => usePaperSearch())

    await result.current.search('test')

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.error).toBe('Network error')
    expect(result.current.data).toBeNull()
  })

  it('clears results', async () => {
    const { result } = renderHook(() => usePaperSearch())

    result.current.clear()

    expect(result.current.query).toBe('')
    expect(result.current.error).toBeNull()
    expect(result.current.data).toBeNull()
  })
})
```

---

### Task 2.3.2: Error Display Component

**File**: `frontend/src/components/ErrorMessage.tsx`

```typescript
/**
 * ErrorMessage Component
 *
 * Displays errors transparently to users
 * Principle: Never hide errors, always show actionable information
 */

'use client'

import styles from './ErrorMessage.module.css'

export interface ErrorMessageProps {
  /** Error message to display */
  message: string
  /** Callback to retry action */
  onRetry?: () => void
  /** Callback to dismiss error */
  onDismiss?: () => void
}

export default function ErrorMessage({
  message,
  onRetry,
  onDismiss
}: ErrorMessageProps) {
  return (
    <div className={styles.error} role="alert">
      <p className={styles.message}>{message}</p>

      <div className={styles.actions}>
        {onRetry && (
          <button onClick={onRetry} className={styles.button}>
            Retry
          </button>
        )}
        {onDismiss && (
          <button onClick={onDismiss} className={styles.buttonSecondary}>
            Dismiss
          </button>
        )}
      </div>
    </div>
  )
}
```

**File**: `frontend/src/components/ErrorMessage.module.css`

```css
.error {
  max-width: 600px;
  margin: 24px auto;
  padding: 16px 24px;
  background-color: #F5F5F5;
  border-left: 4px solid #FF4400; /* Orange accent for errors */
}

.message {
  font-size: 14px;
  color: #333333;
  margin: 0 0 12px 0;
  line-height: 1.6;
}

.actions {
  display: flex;
  gap: 8px;
}

.button {
  padding: 8px 16px;
  font-size: 12px;
  font-weight: 500;
  color: #FFFFFF;
  background-color: #333333;
  border: none;
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.button:hover {
  background-color: #555555;
}

.buttonSecondary {
  padding: 8px 16px;
  font-size: 12px;
  font-weight: 500;
  color: #666666;
  background-color: transparent;
  border: 1px solid #CCCCCC;
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.buttonSecondary:hover {
  border-color: #999999;
  color: #333333;
}
```

---

## Epic 2.4: Main Page Integration

**Goal**: Integrate all components into cohesive user experience

**File**: `frontend/src/app/page.tsx`

```typescript
/**
 * Main Page - Academic Paper Analysis
 *
 * Integrates: SearchBar + ForceGraph + Error Handling
 */

'use client'

import { usePaperSearch } from '@/hooks/usePaperSearch'
import SearchBar from '@/components/SearchBar'
import ForceGraph from '@/components/ForceGraph'
import Loading from '@/components/Loading'
import ErrorMessage from '@/components/ErrorMessage'
import styles from './page.module.css'

export default function Home() {
  const { query, isLoading, error, data, search, clear } = usePaperSearch()

  const handleSearch = (searchQuery: string) => {
    search(searchQuery, 50)
  }

  const handleRetry = () => {
    if (query) {
      search(query, 50)
    }
  }

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <h1 className={styles.title}>Academic Paper Analysis</h1>
        <p className={styles.subtitle}>
          Visualize citation networks through force-directed graphs
        </p>
      </header>

      <SearchBar
        onSearch={handleSearch}
        initialValue={query}
        isLoading={isLoading}
      />

      {isLoading && <Loading message="Fetching papers..." />}

      {error && (
        <ErrorMessage
          message={error}
          onRetry={handleRetry}
          onDismiss={clear}
        />
      )}

      {data && data.metadata.total_nodes > 0 && (
        <section className={styles.graphSection}>
          <div className={styles.graphMeta}>
            <p className={styles.metaText}>
              {data.metadata.total_nodes} papers · {data.metadata.total_links} citations · {data.metadata.communities} communities
            </p>
          </div>

          <ForceGraph
            data={data}
            width={window.innerWidth * 0.9}
            height={600}
          />
        </section>
      )}

      {data && data.metadata.total_nodes === 0 && (
        <div className={styles.emptyState}>
          <p className={styles.emptyText}>
            No papers found for "{query}". Try a different search term.
          </p>
        </div>
      )}
    </main>
  )
}
```

**File**: `frontend/src/app/page.module.css`

```css
.main {
  min-height: 100vh;
  padding: 40px 20px;
  background-color: #FFFFFF;
}

.header {
  max-width: 800px;
  margin: 0 auto 40px auto;
  text-align: center;
}

.title {
  font-size: 32px;
  font-weight: 400;
  color: #333333;
  margin: 0 0 8px 0;
  letter-spacing: -0.5px;
}

.subtitle {
  font-size: 16px;
  font-weight: 300;
  color: #666666;
  margin: 0;
}

.graphSection {
  margin-top: 40px;
}

.graphMeta {
  max-width: 800px;
  margin: 0 auto 16px auto;
  text-align: center;
}

.metaText {
  font-size: 12px;
  color: #999999;
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.emptyState {
  max-width: 600px;
  margin: 60px auto;
  padding: 40px;
  text-align: center;
  background-color: #F5F5F5;
}

.emptyText {
  font-size: 14px;
  color: #666666;
  margin: 0;
}
```

---

## Phase 2 Completion Checklist

Before proceeding to Phase 3, verify:

- [ ] ✅ Epic 2.1 complete (UI Components)
  - [ ] SearchBar component with Rams design
  - [ ] Keyboard shortcuts work (Cmd+K)
  - [ ] Loading component
  - [ ] All tests pass, coverage ≥ 80%

- [ ] ✅ Epic 2.2 complete (Graph Visualization)
  - [ ] ForceGraph renders correctly
  - [ ] Node colors by community
  - [ ] Node sizes proportional to citations
  - [ ] Zoom/pan interactions work

- [ ] ✅ Epic 2.3 complete (API Integration)
  - [ ] usePaperSearch hook functional
  - [ ] Transparent error handling
  - [ ] ErrorMessage component displays errors

- [ ] ✅ Epic 2.4 complete (Main Page)
  - [ ] All components integrated
  - [ ] Loading states work
  - [ ] Empty states work
  - [ ] Error states work

- [ ] ✅ Rams Design Review
  - [ ] Zero gradients
  - [ ] Zero shadows
  - [ ] Only white/gray/orange colors
  - [ ] All 10 principles validated

---

## Document Metadata

**Version**: 1.0.0
**Last Updated**: 2025-12-27
**Author**: Architecture Planner Agent
**Status**: ✅ Ready for Execution
**Next Document**: `git-workflow-and-cicd.md`

---

**End of Phase 2 Implementation Guide**
