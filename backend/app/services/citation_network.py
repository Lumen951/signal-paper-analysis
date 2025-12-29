"""
Citation Network Builder using NetworkX

Constructs directed citation graphs with community detection.

Algorithm:
1. Create directed graph (DiGraph)
2. Add nodes (papers) with attributes
3. Add edges (citations) from references
4. Detect communities using Louvain algorithm
5. Calculate graph metrics

Performance Targets:
- 500 nodes: < 5 seconds
- 1000 nodes: < 10 seconds
"""

from typing import Dict, List

import networkx as nx
from networkx.algorithms import community

from app.models.schemas import (
    GraphConstructionError,
    GraphMetadata,
    GraphResponse,
    Link,
    Node,
    Paper,
)


class CitationNetworkBuilder:
    """
    Builder for citation network graphs

    Uses NetworkX DiGraph (directed) to represent citation relationships:
    - Edge from A to B means "A cites B"
    - Community detection via Louvain algorithm
    - Supports graphs with 1000+ nodes
    """

    def __init__(self) -> None:
        """Initialize empty directed graph"""
        self._graph: nx.DiGraph = nx.DiGraph()

    def build_network(self, papers: List[Paper]) -> GraphResponse:
        """
        Build complete citation network from papers

        Process:
        1. Validate input
        2. Add all papers as nodes
        3. Add citations as directed edges
        4. Detect communities
        5. Calculate metrics
        6. Convert to GraphResponse

        Args:
            papers: List of Paper objects from OpenAlex

        Returns:
            GraphResponse with nodes, links, metadata

        Raises:
            GraphConstructionError: If construction fails

        Example:
            builder = CitationNetworkBuilder()
            graph = builder.build_network(papers)
            print(f"{graph.metadata.total_nodes} nodes, {graph.metadata.communities} communities")
        """
        # Validate input
        if not papers:
            raise GraphConstructionError(
                message="Cannot build graph from empty paper list", details={"papers_count": 0}
            )

        if not isinstance(papers, list):
            raise GraphConstructionError(
                message=f"Expected list of Paper objects, got {type(papers)}",
                details={"type": str(type(papers))},
            )

        try:
            # Step 1: Add all papers as nodes
            for paper in papers:
                self.add_paper(paper)

            # Step 2: Add citations as edges
            for paper in papers:
                for ref_id in paper.reference_ids:
                    # Only add edge if reference is in our graph
                    if self._graph.has_node(ref_id):
                        self.add_citation(paper.id, ref_id)

            # Step 3: Detect communities
            community_map = self.calculate_communities()

            # Assign communities to nodes
            for node_id, comm_id in community_map.items():
                self._graph.nodes[node_id]["community"] = comm_id

            # Step 4: Calculate metrics
            avg_clustering = self._calculate_avg_clustering()

            # Step 5: Validate graph
            self._validate_graph()

            # Step 6: Convert to response format
            return self.to_graph_response(
                num_communities=len(set(community_map.values())), avg_clustering=avg_clustering
            )

        except Exception as e:
            # Transparent error handling
            if isinstance(e, GraphConstructionError):
                raise

            raise GraphConstructionError(
                message=f"Failed to build citation network: {type(e).__name__}",
                details={
                    "error": str(e),
                    "papers_count": len(papers),
                    "nodes_added": self._graph.number_of_nodes(),
                    "edges_added": self._graph.number_of_edges(),
                },
            )

    def add_paper(self, paper: Paper) -> None:
        """
        Add paper as node to graph

        Node attributes:
        - title: Paper title
        - cited_by_count: Citation count
        - publication_year: Year
        - community: Will be set later

        Args:
            paper: Paper object
        """
        self._graph.add_node(
            paper.id,
            title=paper.title,
            cited_by_count=paper.cited_by_count,
            publication_year=paper.publication_year,
            community=None,
        )

    def add_citation(self, source_id: str, target_id: str) -> None:
        """
        Add citation as directed edge

        Edge direction: source -> target means "source cites target"

        Args:
            source_id: Paper that cites
            target_id: Paper that is cited
        """
        if not self._graph.has_node(source_id):
            raise GraphConstructionError(
                message=f"Source node '{source_id}' not in graph", details={"source_id": source_id}
            )

        if not self._graph.has_node(target_id):
            raise GraphConstructionError(
                message=f"Target node '{target_id}' not in graph", details={"target_id": target_id}
            )

        self._graph.add_edge(source_id, target_id)

    def calculate_communities(self) -> Dict[str, int]:
        """
        Detect communities using Louvain algorithm

        Algorithm: Louvain (best for citation networks)
        - Time complexity: O(n log n)
        - Works on undirected graph (convert temporarily)

        Returns:
            Dict mapping node_id -> community_id

        Handles isolated nodes: Assigns separate community per isolated node
        """
        # Convert to undirected for community detection
        undirected = self._graph.to_undirected()

        # Louvain community detection
        try:
            communities = community.louvain_communities(undirected)
        except Exception:
            # Fallback for graphs without edges
            if self._graph.number_of_edges() == 0:
                # Each node is its own community
                communities = [{node} for node in self._graph.nodes()]
            else:
                raise

        # Convert to dict
        community_map = {}
        for comm_id, nodes in enumerate(communities):
            for node in nodes:
                community_map[node] = comm_id

        return community_map

    def _calculate_avg_clustering(self) -> float:
        """Calculate average clustering coefficient"""
        if self._graph.number_of_edges() == 0:
            return 0.0

        undirected = self._graph.to_undirected()
        try:
            result: float = nx.average_clustering(undirected)
            return result
        except Exception:
            return 0.0

    def _validate_graph(self) -> None:
        """
        Validate graph structure

        Checks:
        - All nodes have required attributes
        - All edges are valid
        - No self-loops (paper citing itself)

        Raises:
            GraphConstructionError: If validation fails
        """
        required_attrs = {"title", "cited_by_count", "publication_year", "community"}

        for node_id, attrs in self._graph.nodes(data=True):
            missing = required_attrs - set(attrs.keys())
            if missing:
                raise GraphConstructionError(
                    message=f"Node '{node_id}' missing attributes",
                    details={"missing": list(missing)},
                )

        # Check for self-loops
        self_loops = list(nx.selfloop_edges(self._graph))
        if self_loops:
            raise GraphConstructionError(
                message="Graph contains self-loops (paper citing itself)",
                details={"self_loops": self_loops[:5]},
            )

    def to_graph_response(self, num_communities: int, avg_clustering: float) -> GraphResponse:
        """
        Convert NetworkX graph to GraphResponse

        Args:
            num_communities: Number of detected communities
            avg_clustering: Average clustering coefficient

        Returns:
            GraphResponse object
        """
        # Extract nodes
        nodes = [
            Node(
                id=node_id,
                title=attrs["title"],
                cited_by_count=attrs["cited_by_count"],
                publication_year=attrs["publication_year"],
                community=attrs.get("community"),
            )
            for node_id, attrs in self._graph.nodes(data=True)
        ]

        # Extract links
        links = [Link(source=source, target=target) for source, target in self._graph.edges()]

        # Create metadata
        metadata = GraphMetadata(
            total_nodes=len(nodes),
            total_links=len(links),
            communities=num_communities,
            avg_clustering=round(avg_clustering, 3),
        )

        return GraphResponse(nodes=nodes, links=links, metadata=metadata)
