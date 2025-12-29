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
  query: string
  communities_count: number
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
