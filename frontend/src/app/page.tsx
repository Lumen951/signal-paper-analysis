/**
 * Home Page - Academic Paper Analysis Tool
 *
 * Design Philosophy: Dieter Rams' 10 Principles
 * - Less but better
 * - High functional intelligibility
 * - No decoration, no gradients, no shadows
 * - Colors: White/Grey/Orange (active state only)
 *
 * Integration:
 * - SearchBar: User input
 * - Loading: Search progress
 * - ErrorMessage: Transparent error handling
 * - ForceGraph: Citation network visualization
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { usePaperSearch } from '@/hooks/usePaperSearch'
import SearchBar from '@/components/SearchBar'
import ForceGraph from '@/components/ForceGraph'
import Loading from '@/components/Loading'
import ErrorMessage from '@/components/ErrorMessage'
import styles from './page.module.css'

export default function Home() {
  const { query, isLoading, error, data, search, clear } = usePaperSearch()

  // Handle window resize for responsive graph
  const [graphWidth, setGraphWidth] = useState(800)
  const [graphHeight, setGraphHeight] = useState(600)

  useEffect(() => {
    // Safe window access (avoid SSR issues)
    if (typeof window !== 'undefined') {
      const updateDimensions = () => {
        setGraphWidth(Math.min(window.innerWidth * 0.9, 1200))
        setGraphHeight(Math.min(window.innerHeight * 0.7, 800))
      }

      updateDimensions()
      window.addEventListener('resize', updateDimensions)

      return () => window.removeEventListener('resize', updateDimensions)
    }
  }, [])

  // Search handler
  const handleSearch = useCallback((searchQuery: string) => {
    search(searchQuery, 50)
  }, [search])

  // Retry handler
  const handleRetry = useCallback(() => {
    if (query) {
      search(query, 50)
    }
  }, [query, search])

  // Dismiss error handler
  const handleDismiss = useCallback(() => {
    clear()
  }, [clear])

  // Node click handler (future: open paper details)
  const handleNodeClick = useCallback(() => {
    // Future enhancement: show paper details modal
  }, [])

  // Determine if we have results
  const hasResults = data && data.metadata.total_nodes > 0
  const hasEmptyResults = data && data.metadata.total_nodes === 0

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        {/* Header */}
        <header className={styles.header}>
          <h1 className={styles.title}>Academic Paper Analysis</h1>
          <p className={styles.subtitle}>
            Visualize citation networks through force-directed graphs
          </p>
        </header>

        {/* Search Bar */}
        <SearchBar
          onSearch={handleSearch}
          isLoading={isLoading}
          placeholder="Enter topic or keywords..."
          ariaLabel="Search academic papers"
        />

        {/* Loading State */}
        {isLoading && (
          <div className={styles.loadingContainer}>
            <Loading message="Fetching papers and building citation network..." />
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className={styles.errorContainer}>
            <ErrorMessage
              message={error}
              onRetry={handleRetry}
              onDismiss={handleDismiss}
            />
          </div>
        )}

        {/* Results - Graph */}
        {hasResults && (
          <section className={styles.resultsSection}>
            {/* Metadata */}
            <div className={styles.metadata}>
              <span className={styles.metaText}>
                {data.metadata.total_nodes} {data.metadata.total_nodes === 1 ? 'paper' : 'papers'}
              </span>
              <span className={styles.metaSeparator}>·</span>
              <span className={styles.metaText}>
                {data.metadata.total_links} {data.metadata.total_links === 1 ? 'citation' : 'citations'}
              </span>
              {data.metadata.communities_count > 0 && (
                <>
                  <span className={styles.metaSeparator}>·</span>
                  <span className={styles.metaText}>
                    {data.metadata.communities_count} {data.metadata.communities_count === 1 ? 'community' : 'communities'}
                  </span>
                </>
              )}
            </div>

            {/* Force Graph */}
            <div className={styles.graphWrapper}>
              <ForceGraph
                data={data}
                width={graphWidth}
                height={graphHeight}
                onNodeClick={handleNodeClick}
              />
            </div>
          </section>
        )}

        {/* Empty Results State */}
        {hasEmptyResults && (
          <div className={styles.emptyState}>
            <p className={styles.emptyMessage}>
              No papers found for &quot;{query}&quot;.
            </p>
            <p className={styles.emptyHint}>
              Try a different search term or check your spelling.
            </p>
          </div>
        )}
      </div>
    </main>
  )
}
