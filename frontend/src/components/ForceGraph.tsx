/**
 * ForceGraph Component
 *
 * Visualizes citation network as force-directed graph
 *
 * Design Philosophy: Dieter Rams Principle 3 - "Good design is aesthetic"
 * - Simple geometric shapes (circles for nodes)
 * - Muted grayscale colors for communities
 * - No visual clutter or decoration
 * - Functional clarity over visual flair
 *
 * Technical Details:
 * - Uses react-force-graph-2d for visualization
 * - Dynamic import to avoid SSR issues
 * - Node size: logarithmic scaling based on citations (3-12px)
 * - Node color: grayscale palette by community
 * - Background: pure white (#FFFFFF)
 */

'use client'

import { useCallback, useMemo } from 'react'
import dynamic from 'next/dynamic'
import type { GraphResponse, Node as GraphNode } from '@/types/api'
import styles from './ForceGraph.module.css'

// Dynamic import to avoid SSR issues with canvas-based libraries
const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), { ssr: false })

export interface ForceGraphProps {
  /** Graph data from backend API */
  data: GraphResponse
  /** Callback when node is clicked */
  onNodeClick?: (node: GraphNode) => void
  /** Width of graph canvas */
  width?: number
  /** Height of graph canvas */
  height?: number
}

/**
 * Community color palette - Rams-compliant
 * ONLY grayscale colors, no saturation
 * Ordered from dark to light for visual hierarchy
 */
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
  // Convert backend graph data to react-force-graph-2d format
  const graphData = useMemo(() => {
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

  /**
   * Node size calculation - logarithmic scaling
   * Min: 3px, Max: 12px
   * Formula: log(citations + 1) * 2
   */
  const getNodeSize = useCallback((node: unknown) => {
    const graphNode = node as GraphNode
    const citedBy = graphNode.cited_by_count || 0
    return Math.max(3, Math.min(12, Math.log(citedBy + 1) * 2))
  }, [])

  /**
   * Node color - by community
   * Grayscale palette only (Rams-compliant)
   */
  const getNodeColor = useCallback((node: unknown) => {
    const graphNode = node as GraphNode
    const communityId = graphNode.community || 0
    return COMMUNITY_COLORS[communityId % COMMUNITY_COLORS.length]
  }, [])

  /**
   * Node label - shown on hover
   * Format: Title + Citations + Year
   */
  const getNodeLabel = useCallback((node: unknown) => {
    const graphNode = node as GraphNode
    return `${graphNode.title}\nCitations: ${graphNode.cited_by_count}\nYear: ${graphNode.publication_year}`
  }, [])

  /**
   * Handle node click event
   */
  const handleNodeClick = useCallback((node: unknown) => {
    const graphNode = node as GraphNode
    if (onNodeClick) {
      onNodeClick(graphNode)
    }
  }, [onNodeClick])

  return (
    <div className={styles.graphContainer}>
      <ForceGraph2D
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
        enableZoomInteraction={true}
        enableNodeDrag={true}
      />
    </div>
  )
}
