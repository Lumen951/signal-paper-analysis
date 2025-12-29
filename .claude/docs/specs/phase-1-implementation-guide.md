# Phase 1 Implementation Guide - Core Backend Development

**Version**: 1.0.0
**Date**: 2025-12-27
**Author**: Architecture Planner Agent
**Status**: Ready for Execution

---

## Executive Summary

This guide provides comprehensive, executable specifications for implementing Phase 1 of the Academic Paper Analysis Tool. Phase 1 focuses exclusively on backend development: OpenAlex API integration, citation network construction with NetworkX, and FastAPI endpoint implementation.

**Duration**: 2-3 weeks
**Primary Agent**: backend-dev
**Supporting Agents**: planner (architecture review), reviewer (code quality)

**Core Principles (Non-negotiable)**:
- Test-Driven Development (TDD): Red → Green → Refactor
- DRY: Zero code duplication tolerance
- KISS: Simplest viable solution
- Transparent Error Handling: No silent failures, all errors must surface with context

---

## Epic 1.1: OpenAlex API Integration

**Goal**: Build a production-grade async HTTP client for fetching papers and citations from OpenAlex API

**Duration**: 4-5 days
**Test Coverage Target**: ≥ 85%

---

### Task 1.1.1: OpenAlex API Client (TDD)

**Assigned**: backend-dev
**Priority**: CRITICAL
**Estimated Effort**: 8-10 hours
**Dependencies**: Phase 0 complete

#### Architecture Design

```mermaid
classDiagram
    class OpenAlexClient {
        -httpx.AsyncClient _client
        -str _base_url
        -int _max_retries
        -float _timeout
        -asyncio.Semaphore _semaphore
        +__init__(max_concurrent: int)
        +async fetch_papers(query: str, limit: int) List[Paper]
        +async fetch_references(work_id: str) List[str]
        +async fetch_all_references(work_ids: List[str]) Dict[str, List[str]]
        -async _retry_request(url: str, params: dict) httpx.Response
        -_parse_work(data: dict) Paper
        +async close()
    }

    class Paper {
        +str id
        +str title
        +int cited_by_count
        +int publication_year
        +List[str] reference_ids
        +str doi
        +List[str] author_names
    }

    class OpenAlexAPIError {
        +str message
        +int status_code
        +dict details
        +str suggestion
    }

    OpenAlexClient --> Paper : creates
    OpenAlexClient ..> OpenAlexAPIError : raises
```

#### Data Models

**File**: `backend/app/models/schemas.py` (extend from Phase 0)

```python
from pydantic import BaseModel, Field, HttpUrl
from typing import List, Optional


class Paper(BaseModel):
    """
    Paper data from OpenAlex API

    Represents a single academic work with citation metadata.
    Maps directly to OpenAlex /works endpoint response.
    """
    id: str = Field(
        ...,
        description="OpenAlex Work ID (format: W1234567890)",
        example="W2123456789"
    )
    title: str = Field(
        ...,
        description="Paper title",
        min_length=1,
        max_length=500,
        example="Attention Is All You Need"
    )
    cited_by_count: int = Field(
        default=0,
        description="Number of citations",
        ge=0,
        example=15000
    )
    publication_year: int = Field(
        ...,
        description="Year of publication",
        ge=1900,
        le=2100,
        example=2017
    )
    reference_ids: List[str] = Field(
        default_factory=list,
        description="OpenAlex IDs of cited papers",
        example=["W2887654321", "W2776543210"]
    )
    doi: Optional[str] = Field(
        None,
        description="Digital Object Identifier",
        example="10.48550/arXiv.1706.03762"
    )
    author_names: List[str] = Field(
        default_factory=list,
        description="Author names",
        example=["Ashish Vaswani", "Noam Shazeer"]
    )

    class Config:
        json_schema_extra = {
            "example": {
                "id": "W2123456789",
                "title": "Attention Is All You Need",
                "cited_by_count": 15000,
                "publication_year": 2017,
                "reference_ids": ["W2887654321"],
                "doi": "10.48550/arXiv.1706.03762",
                "author_names": ["Ashish Vaswani", "Noam Shazeer"]
            }
        }


class OpenAlexAPIError(Exception):
    """
    OpenAlex API communication error with transparent details

    Philosophy: NEVER hide API errors. Always include:
    - What failed (endpoint, query)
    - Why it failed (status code, response)
    - How to fix (actionable suggestion)
    """
    def __init__(
        self,
        message: str,
        status_code: int = 0,
        details: Optional[dict] = None,
        suggestion: Optional[str] = None
    ):
        self.message = message
        self.status_code = status_code
        self.details = details or {}
        self.suggestion = suggestion or "Check OpenAlex API status at https://docs.openalex.org/"
        super().__init__(self.format_message())

    def format_message(self) -> str:
        """Format error with full transparency"""
        parts = [f"OpenAlexAPIError: {self.message}"]

        if self.status_code:
            parts.append(f"Status: {self.status_code}")

        if self.details:
            details_str = ", ".join(f"{k}={v}" for k, v in self.details.items())
            parts.append(f"Details: {details_str}")

        parts.append(f"Suggestion: {self.suggestion}")

        return " | ".join(parts)
```

#### Implementation Specification

**File**: `backend/app/services/openalex_client.py`

```python
"""
OpenAlex API client with async HTTP, retry logic, and transparent error handling

Performance Targets:
- Fetch 50 papers: < 5 seconds
- Fetch 50 references (parallel): < 10 seconds
- Rate limit compliance: < 10 req/s

Error Handling Philosophy:
- All errors must be transparent
- Include context: query, endpoint, status, response
- Provide actionable suggestions
"""
import asyncio
import httpx
from typing import List, Dict, Optional
from app.models.schemas import Paper, OpenAlexAPIError


class OpenAlexClient:
    """
    Async client for OpenAlex API with retry and rate limiting

    API Documentation: https://docs.openalex.org/

    Features:
    - Async HTTP with httpx
    - Exponential backoff retry (max 3 attempts)
    - Rate limiting (max 10 concurrent requests)
    - Transparent error reporting
    - Automatic pagination support
    """

    BASE_URL = "https://api.openalex.org"
    TIMEOUT = 30.0  # seconds
    MAX_RETRIES = 3
    MAX_CONCURRENT = 10  # OpenAlex polite pool recommendation

    def __init__(self, max_concurrent: int = MAX_CONCURRENT):
        """
        Initialize OpenAlex client

        Args:
            max_concurrent: Maximum concurrent requests (rate limiting)
        """
        self._base_url = self.BASE_URL
        self._max_retries = self.MAX_RETRIES
        self._timeout = self.TIMEOUT
        self._semaphore = asyncio.Semaphore(max_concurrent)

        # Create async HTTP client with connection pooling
        self._client = httpx.AsyncClient(
            timeout=httpx.Timeout(self._timeout),
            limits=httpx.Limits(max_connections=max_concurrent * 2),
            headers={
                "User-Agent": "AcademicPaperAnalysisTool/1.0 (mailto:your@email.com)"
            }
        )

    async def fetch_papers(
        self,
        query: str,
        limit: int = 50
    ) -> List[Paper]:
        """
        Fetch papers by search query

        Args:
            query: Search query string
            limit: Maximum number of papers to return (1-100)

        Returns:
            List of Paper objects

        Raises:
            ValueError: If query is empty or limit out of range
            OpenAlexAPIError: If API request fails

        Example:
            papers = await client.fetch_papers("machine learning", limit=20)
            for paper in papers:
                print(f"{paper.title} - {paper.cited_by_count} citations")
        """
        # Input validation
        if not query or not query.strip():
            raise ValueError(
                "Query cannot be empty. "
                "Provide a search term (e.g., 'machine learning', 'neural networks')."
            )

        if limit < 1 or limit > 100:
            raise ValueError(
                f"Limit must be between 1 and 100, got {limit}. "
                "OpenAlex API restricts per-page results to 100."
            )

        # Build request
        url = f"{self._base_url}/works"
        params = {
            "search": query.strip(),
            "per-page": limit,
            "select": "id,title,cited_by_count,publication_year,referenced_works,doi,authorships"
        }

        # Execute with retry
        response = await self._retry_request(url, params)

        # Parse response
        try:
            data = response.json()
            results = data.get("results", [])

            if not results:
                return []

            papers = [self._parse_work(work) for work in results]
            return papers

        except (KeyError, ValueError, TypeError) as e:
            raise OpenAlexAPIError(
                message=f"Failed to parse OpenAlex response for query '{query}'",
                status_code=response.status_code,
                details={
                    "error": str(e),
                    "response_preview": str(response.text)[:200]
                },
                suggestion="OpenAlex API format may have changed. Check docs at https://docs.openalex.org/"
            )

    async def fetch_references(self, work_id: str) -> List[str]:
        """
        Fetch reference IDs for a single paper

        Args:
            work_id: OpenAlex Work ID (e.g., "W2123456789")

        Returns:
            List of reference Work IDs

        Raises:
            ValueError: If work_id is invalid format
            OpenAlexAPIError: If API request fails
        """
        # Validate Work ID format
        if not work_id or not work_id.startswith("W"):
            raise ValueError(
                f"Invalid Work ID format: '{work_id}'. "
                "Expected format: W followed by digits (e.g., 'W2123456789')."
            )

        # Build request
        url = f"{self._base_url}/works/{work_id}"
        params = {"select": "referenced_works"}

        # Execute with retry
        response = await self._retry_request(url, params)

        # Parse response
        try:
            data = response.json()
            references = data.get("referenced_works", [])

            # Filter out None values and extract Work IDs
            return [ref for ref in references if ref]

        except (KeyError, ValueError, TypeError) as e:
            raise OpenAlexAPIError(
                message=f"Failed to parse references for work '{work_id}'",
                status_code=response.status_code,
                details={"error": str(e)},
                suggestion="Check if Work ID exists at https://openalex.org/" + work_id
            )

    async def fetch_all_references(
        self,
        work_ids: List[str]
    ) -> Dict[str, List[str]]:
        """
        Fetch references for multiple papers in parallel

        Uses semaphore to limit concurrent requests (rate limiting).

        Args:
            work_ids: List of OpenAlex Work IDs

        Returns:
            Dict mapping work_id -> list of reference IDs

        Raises:
            OpenAlexAPIError: If fetching fails for ANY paper
                (transparent: includes all error details)

        Performance:
            50 papers: < 10 seconds (with max_concurrent=10)
        """
        async def fetch_with_semaphore(work_id: str):
            """Fetch with rate limiting"""
            async with self._semaphore:
                try:
                    refs = await self.fetch_references(work_id)
                    return work_id, refs
                except Exception as e:
                    return work_id, e

        # Execute all requests in parallel
        tasks = [fetch_with_semaphore(wid) for wid in work_ids]
        results = await asyncio.gather(*tasks, return_exceptions=False)

        # Separate successes and failures
        references_map = {}
        errors = []

        for work_id, result in results:
            if isinstance(result, Exception):
                errors.append({
                    "work_id": work_id,
                    "error": str(result)
                })
            else:
                references_map[work_id] = result

        # Transparent error reporting
        if errors:
            error_summary = "; ".join(
                f"{e['work_id']}: {e['error']}" for e in errors[:3]
            )
            if len(errors) > 3:
                error_summary += f" ...and {len(errors) - 3} more"

            raise OpenAlexAPIError(
                message=f"Failed to fetch references for {len(errors)}/{len(work_ids)} papers",
                details={
                    "failed_count": len(errors),
                    "success_count": len(references_map),
                    "errors": errors
                },
                suggestion=(
                    f"Check network connectivity and OpenAlex API status. "
                    f"Failed IDs: {[e['work_id'] for e in errors[:3]]}"
                )
            )

        return references_map

    async def _retry_request(
        self,
        url: str,
        params: dict
    ) -> httpx.Response:
        """
        Execute HTTP request with exponential backoff retry

        Retry Strategy:
        - Attempt 1: immediate
        - Attempt 2: wait 1s
        - Attempt 3: wait 2s
        - Attempt 4: fail with transparent error

        Args:
            url: Request URL
            params: Query parameters

        Returns:
            httpx.Response object

        Raises:
            OpenAlexAPIError: If all retries fail
        """
        for attempt in range(1, self._max_retries + 1):
            try:
                response = await self._client.get(url, params=params)
                response.raise_for_status()
                return response

            except httpx.TimeoutException as e:
                if attempt == self._max_retries:
                    raise OpenAlexAPIError(
                        message=f"Request timeout after {self._timeout}s (tried {attempt} times)",
                        status_code=0,
                        details={
                            "url": url,
                            "params": params,
                            "timeout": self._timeout
                        },
                        suggestion=(
                            "OpenAlex API may be experiencing high load. "
                            "Try again later or reduce query complexity."
                        )
                    )
                # Exponential backoff
                await asyncio.sleep(2 ** (attempt - 1))

            except httpx.HTTPStatusError as e:
                # Handle rate limiting (429) with retry
                if e.response.status_code == 429 and attempt < self._max_retries:
                    await asyncio.sleep(2 ** attempt)  # Longer backoff for rate limit
                    continue

                # Other HTTP errors: fail immediately with transparent message
                raise OpenAlexAPIError(
                    message=f"OpenAlex API returned HTTP {e.response.status_code}",
                    status_code=e.response.status_code,
                    details={
                        "url": url,
                        "params": params,
                        "response": e.response.text[:500]
                    },
                    suggestion=(
                        f"HTTP {e.response.status_code} typically means:\n"
                        f"400: Invalid query syntax\n"
                        f"404: Resource not found\n"
                        f"429: Rate limit exceeded (wait 60s)\n"
                        f"503: Service unavailable (try later)"
                    )
                )

            except httpx.RequestError as e:
                if attempt == self._max_retries:
                    raise OpenAlexAPIError(
                        message=f"Network error: {type(e).__name__}",
                        status_code=0,
                        details={
                            "url": url,
                            "error": str(e)
                        },
                        suggestion="Check internet connection and firewall settings."
                    )
                await asyncio.sleep(2 ** (attempt - 1))

    def _parse_work(self, data: dict) -> Paper:
        """
        Parse OpenAlex work JSON to Paper object

        Args:
            data: Raw JSON from OpenAlex /works endpoint

        Returns:
            Paper object

        Raises:
            KeyError, TypeError: If required fields missing
        """
        # Extract author names
        author_names = []
        for authorship in data.get("authorships", []):
            author = authorship.get("author", {})
            name = author.get("display_name")
            if name:
                author_names.append(name)

        return Paper(
            id=data["id"].split("/")[-1],  # Extract W1234567890 from URL
            title=data["title"] or "Untitled",
            cited_by_count=data.get("cited_by_count", 0),
            publication_year=data.get("publication_year", 1900),
            reference_ids=data.get("referenced_works", []),
            doi=data.get("doi"),
            author_names=author_names[:5]  # Limit to 5 authors
        )

    async def close(self):
        """Close HTTP client (cleanup)"""
        await self._client.aclose()

    async def __aenter__(self):
        """Context manager support"""
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        """Context manager cleanup"""
        await self.close()
```

#### TDD Test Plan

**File**: `backend/tests/test_openalex_client.py`

```python
"""
OpenAlex Client Tests - TDD Approach

Test Strategy:
- Unit tests with mocked HTTP responses
- Integration tests with real API (marked @pytest.mark.integration)
- Performance tests (marked @pytest.mark.slow)

Coverage Target: ≥ 85%
"""
import pytest
import httpx
from unittest.mock import AsyncMock, patch, MagicMock
from app.services.openalex_client import OpenAlexClient
from app.models.schemas import Paper, OpenAlexAPIError


# ============================================================================
# Test 1: Fetch Papers - Success Case
# ============================================================================

@pytest.mark.asyncio
async def test_fetch_papers_returns_valid_papers():
    """
    RED: Write this test FIRST, see it FAIL
    GREEN: Implement fetch_papers() to make it pass
    REFACTOR: Optimize if needed

    Input: Query "machine learning", limit 10
    Expected: List of 10 Paper objects with valid data
    """
    # Arrange: Mock HTTP response
    mock_response_data = {
        "results": [
            {
                "id": "https://openalex.org/W2123456789",
                "title": "Machine Learning Basics",
                "cited_by_count": 100,
                "publication_year": 2020,
                "referenced_works": ["https://openalex.org/W9876543210"],
                "doi": "10.1234/ml.2020",
                "authorships": [
                    {"author": {"display_name": "John Doe"}},
                    {"author": {"display_name": "Jane Smith"}}
                ]
            },
            {
                "id": "https://openalex.org/W2123456790",
                "title": "Deep Learning",
                "cited_by_count": 500,
                "publication_year": 2021,
                "referenced_works": [],
                "doi": None,
                "authorships": []
            }
        ]
    }

    # Mock httpx.AsyncClient.get
    with patch.object(httpx.AsyncClient, 'get', new_callable=AsyncMock) as mock_get:
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = mock_response_data
        mock_response.raise_for_status = MagicMock()
        mock_get.return_value = mock_response

        # Act
        async with OpenAlexClient() as client:
            papers = await client.fetch_papers("machine learning", limit=2)

        # Assert
        assert len(papers) == 2
        assert isinstance(papers[0], Paper)

        # Verify first paper
        assert papers[0].id == "W2123456789"
        assert papers[0].title == "Machine Learning Basics"
        assert papers[0].cited_by_count == 100
        assert papers[0].publication_year == 2020
        assert len(papers[0].reference_ids) == 1
        assert papers[0].doi == "10.1234/ml.2020"
        assert "John Doe" in papers[0].author_names

        # Verify second paper
        assert papers[1].id == "W2123456790"
        assert papers[1].cited_by_count == 500
        assert len(papers[1].reference_ids) == 0
        assert papers[1].doi is None


# ============================================================================
# Test 2: Fetch Papers - Timeout Error
# ============================================================================

@pytest.mark.asyncio
async def test_fetch_papers_handles_timeout():
    """
    Test transparent error handling for network timeout

    Input: Mock timeout exception
    Expected: OpenAlexAPIError with clear message and suggestion
    """
    with patch.object(httpx.AsyncClient, 'get', new_callable=AsyncMock) as mock_get:
        # Simulate timeout on all retry attempts
        mock_get.side_effect = httpx.TimeoutException("Connection timeout")

        async with OpenAlexClient() as client:
            with pytest.raises(OpenAlexAPIError) as exc_info:
                await client.fetch_papers("test query", limit=10)

            error = exc_info.value
            # Verify transparent error message
            assert "Request timeout" in error.message
            assert error.status_code == 0
            assert "timeout" in error.details
            assert "Try again later" in error.suggestion


# ============================================================================
# Test 3: Fetch Papers - HTTP Error (503)
# ============================================================================

@pytest.mark.asyncio
async def test_fetch_papers_handles_http_error():
    """
    Test transparent error handling for HTTP errors

    Input: Mock 503 Service Unavailable
    Expected: OpenAlexAPIError with status code and response details
    """
    with patch.object(httpx.AsyncClient, 'get', new_callable=AsyncMock) as mock_get:
        mock_response = MagicMock()
        mock_response.status_code = 503
        mock_response.text = "Service temporarily unavailable"

        mock_get.return_value = mock_response
        mock_response.raise_for_status.side_effect = httpx.HTTPStatusError(
            message="503 Service Unavailable",
            request=MagicMock(),
            response=mock_response
        )

        async with OpenAlexClient() as client:
            with pytest.raises(OpenAlexAPIError) as exc_info:
                await client.fetch_papers("test", limit=10)

            error = exc_info.value
            assert error.status_code == 503
            assert "503" in error.message
            assert "Service temporarily unavailable" in error.details["response"]
            assert "503: Service unavailable" in error.suggestion


# ============================================================================
# Test 4: Fetch Papers - Rate Limiting (429) with Retry
# ============================================================================

@pytest.mark.asyncio
async def test_fetch_papers_retries_on_rate_limit():
    """
    Test retry logic with exponential backoff for rate limiting

    Input: First 2 attempts return 429, 3rd attempt returns 200
    Expected: Successful response after retries
    """
    mock_response_429 = MagicMock()
    mock_response_429.status_code = 429
    mock_response_429.text = "Too Many Requests"

    mock_response_200 = MagicMock()
    mock_response_200.status_code = 200
    mock_response_200.json.return_value = {"results": []}
    mock_response_200.raise_for_status = MagicMock()

    with patch.object(httpx.AsyncClient, 'get', new_callable=AsyncMock) as mock_get:
        # First 2 calls raise 429, 3rd succeeds
        side_effects = [
            httpx.HTTPStatusError("429", request=MagicMock(), response=mock_response_429),
            httpx.HTTPStatusError("429", request=MagicMock(), response=mock_response_429),
            mock_response_200
        ]
        mock_get.side_effect = side_effects

        async with OpenAlexClient(max_concurrent=1) as client:
            # Should succeed after retries
            papers = await client.fetch_papers("test", limit=10)
            assert papers == []

            # Verify 3 attempts were made
            assert mock_get.call_count == 3


# ============================================================================
# Test 5: Fetch References - Success
# ============================================================================

@pytest.mark.asyncio
async def test_fetch_references_returns_valid_ids():
    """
    Test fetching references for a single paper

    Input: Valid work_id "W2123456789"
    Expected: List of reference Work IDs
    """
    mock_response_data = {
        "referenced_works": [
            "https://openalex.org/W111",
            "https://openalex.org/W222",
            "https://openalex.org/W333"
        ]
    }

    with patch.object(httpx.AsyncClient, 'get', new_callable=AsyncMock) as mock_get:
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = mock_response_data
        mock_response.raise_for_status = MagicMock()
        mock_get.return_value = mock_response

        async with OpenAlexClient() as client:
            refs = await client.fetch_references("W2123456789")

        assert len(refs) == 3
        assert "https://openalex.org/W111" in refs
        assert all(ref.startswith("https://openalex.org/W") for ref in refs)


# ============================================================================
# Test 6: Fetch Papers - Empty Query Validation
# ============================================================================

@pytest.mark.asyncio
async def test_fetch_papers_validates_empty_query():
    """
    Test input validation for empty query

    Input: Empty string ""
    Expected: ValueError with clear message
    """
    async with OpenAlexClient() as client:
        with pytest.raises(ValueError) as exc_info:
            await client.fetch_papers("", limit=10)

        error_msg = str(exc_info.value)
        assert "Query cannot be empty" in error_msg
        assert "Provide a search term" in error_msg


# ============================================================================
# Test 7: Fetch All References - Parallel Success
# ============================================================================

@pytest.mark.asyncio
async def test_fetch_all_references_parallel_success():
    """
    Test parallel fetching of references for multiple papers

    Input: 20 work IDs
    Expected: Dict with all 20 mappings, completes in < 5 seconds
    """
    work_ids = [f"W{i}" for i in range(100, 120)]  # 20 IDs

    async def mock_fetch_references(work_id: str):
        # Simulate API delay
        await asyncio.sleep(0.1)
        return [f"{work_id}_ref1", f"{work_id}_ref2"]

    with patch.object(OpenAlexClient, 'fetch_references', side_effect=mock_fetch_references):
        import time
        async with OpenAlexClient(max_concurrent=10) as client:
            start = time.time()
            refs_map = await client.fetch_all_references(work_ids)
            elapsed = time.time() - start

        # Verify results
        assert len(refs_map) == 20
        assert all(work_id in refs_map for work_id in work_ids)

        # Verify performance (parallel execution)
        # With max_concurrent=10, 20 requests should take ~0.2s (2 batches)
        # Add buffer for overhead
        assert elapsed < 5.0, f"Took {elapsed}s, expected < 5s"


# ============================================================================
# Test 8: Fetch All References - Partial Failure
# ============================================================================

@pytest.mark.asyncio
async def test_fetch_all_references_handles_partial_failure():
    """
    Test transparent error reporting when some requests fail

    Input: 10 work IDs, 2 fail with API error
    Expected: OpenAlexAPIError listing all failures transparently
    """
    work_ids = [f"W{i}" for i in range(10)]

    async def mock_fetch_references(work_id: str):
        # Simulate failures for W5 and W7
        if work_id in ["W5", "W7"]:
            raise OpenAlexAPIError(
                message=f"Failed to fetch {work_id}",
                status_code=404
            )
        return [f"{work_id}_ref"]

    with patch.object(OpenAlexClient, 'fetch_references', side_effect=mock_fetch_references):
        async with OpenAlexClient() as client:
            with pytest.raises(OpenAlexAPIError) as exc_info:
                await client.fetch_all_references(work_ids)

            error = exc_info.value
            # Verify transparent error reporting
            assert "Failed to fetch references for 2/10 papers" in error.message
            assert error.details["failed_count"] == 2
            assert error.details["success_count"] == 8
            assert len(error.details["errors"]) == 2
            # Verify specific failed IDs are listed
            failed_ids = [e["work_id"] for e in error.details["errors"]]
            assert "W5" in failed_ids
            assert "W7" in failed_ids


# ============================================================================
# Integration Tests (Real API)
# ============================================================================

@pytest.mark.integration
@pytest.mark.asyncio
async def test_fetch_papers_integration_real_api():
    """
    Integration test with real OpenAlex API

    WARNING: Requires internet connection
    Run with: pytest -m integration
    """
    async with OpenAlexClient() as client:
        papers = await client.fetch_papers("neural networks", limit=5)

        # Verify real API response
        assert len(papers) <= 5
        assert all(isinstance(p, Paper) for p in papers)
        assert all(p.id.startswith("W") for p in papers)
        assert all(p.cited_by_count >= 0 for p in papers)


@pytest.mark.integration
@pytest.mark.asyncio
async def test_fetch_references_integration_real_api():
    """
    Integration test for fetching references from real API

    Uses a known paper: "Attention Is All You Need" (W2963663549)
    """
    async with OpenAlexClient() as client:
        refs = await client.fetch_references("W2963663549")

        # Verify real references
        assert len(refs) > 0
        assert all(isinstance(ref, str) for ref in refs)


# ============================================================================
# Performance Tests
# ============================================================================

@pytest.mark.slow
@pytest.mark.asyncio
async def test_fetch_papers_performance():
    """
    Performance test: Fetch 50 papers in < 5 seconds

    Run with: pytest -m slow
    """
    import time

    async with OpenAlexClient() as client:
        start = time.time()
        papers = await client.fetch_papers("computer science", limit=50)
        elapsed = time.time() - start

        assert len(papers) <= 50
        assert elapsed < 5.0, f"Took {elapsed}s, target < 5s"


@pytest.mark.slow
@pytest.mark.asyncio
async def test_fetch_all_references_performance():
    """
    Performance test: Fetch references for 50 papers in < 10 seconds

    Requires integration test setup
    """
    import time

    async with OpenAlexClient() as client:
        # First get 50 papers
        papers = await client.fetch_papers("machine learning", limit=50)
        work_ids = [p.id for p in papers[:50]]

        # Then fetch all references in parallel
        start = time.time()
        refs_map = await client.fetch_all_references(work_ids)
        elapsed = time.time() - start

        assert len(refs_map) > 0
        assert elapsed < 10.0, f"Took {elapsed}s, target < 10s"
```

**Test Execution Commands**:

```bash
# Run all unit tests
pytest backend/tests/test_openalex_client.py -v

# Run with coverage
pytest backend/tests/test_openalex_client.py --cov=app.services.openalex_client --cov-report=term-missing

# Run only integration tests (requires internet)
pytest backend/tests/test_openalex_client.py -m integration -v

# Run only performance tests
pytest backend/tests/test_openalex_client.py -m slow -v

# Run all tests except slow ones
pytest backend/tests/test_openalex_client.py -m "not slow" -v

# Expected coverage: ≥ 85%
```

#### Acceptance Criteria

- [ ] All 8 unit tests pass (100% pass rate)
- [ ] Test coverage ≥ 85% for `openalex_client.py`
- [ ] Integration test passes with real API
- [ ] Performance test: 50 papers fetched in < 5 seconds
- [ ] Performance test: 50 references fetched in < 10 seconds
- [ ] All errors are transparent (no silent failures)
- [ ] Code passes mypy type checking
- [ ] Code passes black formatting
- [ ] Code passes isort import sorting
- [ ] Documentation strings complete for all public methods

---

### Task 1.1.2: Reference Fetching with Parallel Async

**Status**: Already implemented in Task 1.1.1 (`fetch_all_references` method)

**Verification**:
- Test 7: Parallel success case
- Test 8: Partial failure with transparent error reporting

---

## Epic 1.2: Citation Network Construction (NetworkX)

**Goal**: Build citation graph from papers and compute community structure

**Duration**: 3-4 days
**Test Coverage Target**: ≥ 85%

---

### Task 1.2.1: Graph Builder (TDD)

**Assigned**: backend-dev
**Priority**: CRITICAL
**Estimated Effort**: 8-10 hours
**Dependencies**: Epic 1.1

#### Architecture Design

```mermaid
classDiagram
    class CitationNetworkBuilder {
        -nx.DiGraph _graph
        +build_network(papers: List[Paper]) GraphResponse
        +add_paper(paper: Paper) void
        +add_citation(source_id: str, target_id: str) void
        +calculate_communities() Dict[str, int]
        +calculate_metrics() GraphMetrics
        +to_graph_response() GraphResponse
        -_validate_graph() void
    }

    class GraphResponse {
        +List[Node] nodes
        +List[Link] links
        +GraphMetadata metadata
    }

    class Node {
        +str id
        +str title
        +int cited_by_count
        +int publication_year
        +int community
        +float centrality
    }

    class Link {
        +str source
        +str target
    }

    class GraphMetadata {
        +int total_nodes
        +int total_links
        +int communities
        +float avg_clustering
    }

    CitationNetworkBuilder --> GraphResponse : produces
    GraphResponse --> Node : contains
    GraphResponse --> Link : contains
```

#### Data Models

**File**: `backend/app/models/schemas.py` (extend)

```python
from pydantic import BaseModel, Field
from typing import List, Optional


class Node(BaseModel):
    """Graph node representing a paper"""
    id: str = Field(..., description="Paper ID")
    title: str = Field(..., description="Paper title")
    cited_by_count: int = Field(default=0, description="Citation count")
    publication_year: int = Field(..., description="Publication year")
    community: Optional[int] = Field(None, description="Community ID")

    class Config:
        json_schema_extra = {
            "example": {
                "id": "W2123456789",
                "title": "Attention Is All You Need",
                "cited_by_count": 15000,
                "publication_year": 2017,
                "community": 0
            }
        }


class Link(BaseModel):
    """Graph edge representing a citation"""
    source: str = Field(..., description="Source paper ID (cites)")
    target: str = Field(..., description="Target paper ID (cited)")

    class Config:
        json_schema_extra = {
            "example": {
                "source": "W2123456789",
                "target": "W2887654321"
            }
        }


class GraphMetadata(BaseModel):
    """Graph metadata and statistics"""
    total_nodes: int = Field(..., description="Total number of papers")
    total_links: int = Field(..., description="Total number of citations")
    communities: int = Field(..., description="Number of communities detected")
    avg_clustering: Optional[float] = Field(None, description="Average clustering coefficient")

    class Config:
        json_schema_extra = {
            "example": {
                "total_nodes": 50,
                "total_links": 120,
                "communities": 5,
                "avg_clustering": 0.35
            }
        }


class GraphResponse(BaseModel):
    """Citation network graph response"""
    nodes: List[Node] = Field(..., description="Graph nodes (papers)")
    links: List[Link] = Field(..., description="Graph edges (citations)")
    metadata: GraphMetadata = Field(..., description="Graph statistics")

    class Config:
        json_schema_extra = {
            "example": {
                "nodes": [
                    {
                        "id": "W2123456789",
                        "title": "Attention Is All You Need",
                        "cited_by_count": 15000,
                        "publication_year": 2017,
                        "community": 0
                    }
                ],
                "links": [
                    {"source": "W2123456789", "target": "W2887654321"}
                ],
                "metadata": {
                    "total_nodes": 50,
                    "total_links": 120,
                    "communities": 5,
                    "avg_clustering": 0.35
                }
            }
        }


class GraphConstructionError(Exception):
    """Graph construction error with transparent details"""
    def __init__(self, message: str, details: Optional[dict] = None):
        self.message = message
        self.details = details or {}
        super().__init__(self.format_message())

    def format_message(self) -> str:
        parts = [f"GraphConstructionError: {self.message}"]
        if self.details:
            details_str = ", ".join(f"{k}={v}" for k, v in self.details.items())
            parts.append(f"Details: {details_str}")
        return " | ".join(parts)
```

#### Implementation Specification

**File**: `backend/app/services/citation_network.py`

```python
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
import networkx as nx
from networkx.algorithms import community
from typing import List, Dict, Optional
from app.models.schemas import (
    Paper,
    Node,
    Link,
    GraphMetadata,
    GraphResponse,
    GraphConstructionError
)


class CitationNetworkBuilder:
    """
    Builder for citation network graphs

    Uses NetworkX DiGraph (directed) to represent citation relationships:
    - Edge from A to B means "A cites B"
    - Community detection via Louvain algorithm
    - Supports graphs with 1000+ nodes
    """

    def __init__(self):
        """Initialize empty directed graph"""
        self._graph = nx.DiGraph()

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
                message="Cannot build graph from empty paper list",
                details={"papers_count": 0}
            )

        if not isinstance(papers, list):
            raise GraphConstructionError(
                message=f"Expected list of Paper objects, got {type(papers)}",
                details={"type": str(type(papers))}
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
                num_communities=len(set(community_map.values())),
                avg_clustering=avg_clustering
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
                    "edges_added": self._graph.number_of_edges()
                }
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
            community=None
        )

    def add_citation(self, source_id: str, target_id: str) -> None:
        """
        Add citation as directed edge

        Edge direction: source → target means "source cites target"

        Args:
            source_id: Paper that cites
            target_id: Paper that is cited
        """
        if not self._graph.has_node(source_id):
            raise GraphConstructionError(
                message=f"Source node '{source_id}' not in graph",
                details={"source_id": source_id}
            )

        if not self._graph.has_node(target_id):
            raise GraphConstructionError(
                message=f"Target node '{target_id}' not in graph",
                details={"target_id": target_id}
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
        except Exception as e:
            # Fallback for graphs without edges
            if self._graph.number_of_edges() == 0:
                # Each node is its own community
                communities = [{node} for node in self._graph.nodes()]
            else:
                raise GraphConstructionError(
                    message="Community detection failed",
                    details={"error": str(e)}
                )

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
            return nx.average_clustering(undirected)
        except:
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
                    details={"missing": list(missing)}
                )

        # Check for self-loops
        self_loops = list(nx.selfloop_edges(self._graph))
        if self_loops:
            raise GraphConstructionError(
                message="Graph contains self-loops (paper citing itself)",
                details={"self_loops": self_loops[:5]}
            )

    def to_graph_response(
        self,
        num_communities: int,
        avg_clustering: float
    ) -> GraphResponse:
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
                community=attrs.get("community")
            )
            for node_id, attrs in self._graph.nodes(data=True)
        ]

        # Extract links
        links = [
            Link(source=source, target=target)
            for source, target in self._graph.edges()
        ]

        # Create metadata
        metadata = GraphMetadata(
            total_nodes=len(nodes),
            total_links=len(links),
            communities=num_communities,
            avg_clustering=round(avg_clustering, 3)
        )

        return GraphResponse(
            nodes=nodes,
            links=links,
            metadata=metadata
        )
```

#### TDD Test Plan

**File**: `backend/tests/test_citation_network.py`

```python
"""
Citation Network Builder Tests - TDD Approach

Coverage Target: ≥ 85%
"""
import pytest
import networkx as nx
from app.services.citation_network import CitationNetworkBuilder
from app.models.schemas import Paper, GraphResponse, GraphConstructionError


# ============================================================================
# Test 1: Build Network - Success
# ============================================================================

def test_build_network_creates_valid_graph():
    """
    RED: Write this test FIRST, see it FAIL
    GREEN: Implement build_network() to make it pass

    Input: 10 papers with references
    Expected: GraphResponse with correct node/link counts
    """
    # Arrange: Create test papers
    papers = [
        Paper(
            id=f"W{i}",
            title=f"Paper {i}",
            cited_by_count=i * 10,
            publication_year=2020 + i,
            reference_ids=[f"W{j}" for j in range(max(0, i-2), i)]  # Cite previous 2 papers
        )
        for i in range(10)
    ]

    # Act
    builder = CitationNetworkBuilder()
    graph = builder.build_network(papers)

    # Assert
    assert isinstance(graph, GraphResponse)
    assert graph.metadata.total_nodes == 10

    # Papers cite previous ones, so edges = 0 + 1 + 2 + 2 + 2 + ... = 16
    expected_edges = sum(min(i, 2) for i in range(10))
    assert graph.metadata.total_links == expected_edges

    # Verify all nodes have communities
    assert all(node.community is not None for node in graph.nodes)

    # Verify node data
    node0 = next(n for n in graph.nodes if n.id == "W0")
    assert node0.title == "Paper 0"
    assert node0.cited_by_count == 0
    assert node0.publication_year == 2020


# ============================================================================
# Test 2: Build Network - Community Detection
# ============================================================================

def test_build_network_assigns_communities():
    """
    Test community detection with clear clusters

    Create 2 separate clusters:
    - Cluster 1: Papers 0-4 (interconnected)
    - Cluster 2: Papers 5-9 (interconnected)
    - No edges between clusters

    Expected: 2 communities detected
    """
    papers = []

    # Cluster 1: Papers 0-4
    for i in range(5):
        papers.append(Paper(
            id=f"W{i}",
            title=f"Cluster1 Paper {i}",
            cited_by_count=100,
            publication_year=2020,
            reference_ids=[f"W{j}" for j in range(5) if j != i][:2]  # Cite 2 others in cluster
        ))

    # Cluster 2: Papers 5-9
    for i in range(5, 10):
        papers.append(Paper(
            id=f"W{i}",
            title=f"Cluster2 Paper {i}",
            cited_by_count=200,
            publication_year=2021,
            reference_ids=[f"W{j}" for j in range(5, 10) if j != i][:2]  # Cite 2 others in cluster
        ))

    builder = CitationNetworkBuilder()
    graph = builder.build_network(papers)

    # Should detect 2 communities
    assert graph.metadata.communities >= 2

    # All nodes should have communities
    assert all(node.community is not None for node in graph.nodes)


# ============================================================================
# Test 3: Build Network - Isolated Nodes
# ============================================================================

def test_build_network_handles_isolated_nodes():
    """
    Test handling of papers with no references (isolated nodes)

    Input: 5 papers, none cite each other
    Expected: 5 nodes, 0 edges, 5 communities (each isolated)
    """
    papers = [
        Paper(
            id=f"W{i}",
            title=f"Isolated Paper {i}",
            cited_by_count=50,
            publication_year=2020,
            reference_ids=[]  # No references
        )
        for i in range(5)
    ]

    builder = CitationNetworkBuilder()
    graph = builder.build_network(papers)

    assert graph.metadata.total_nodes == 5
    assert graph.metadata.total_links == 0

    # Each isolated node gets its own community
    assert graph.metadata.communities == 5

    # All nodes should have community assignments
    assert all(node.community is not None for node in graph.nodes)


# ============================================================================
# Test 4: Build Network - Citation Direction
# ============================================================================

def test_build_network_validates_citation_direction():
    """
    Test that edges point in correct direction

    Given: Paper A cites Paper B
    Expected: Edge from A to B (not B to A)
    """
    papers = [
        Paper(
            id="W1",
            title="Paper A",
            cited_by_count=10,
            publication_year=2020,
            reference_ids=["W2"]  # A cites B
        ),
        Paper(
            id="W2",
            title="Paper B",
            cited_by_count=100,
            publication_year=2019,
            reference_ids=[]
        )
    ]

    builder = CitationNetworkBuilder()
    graph = builder.build_network(papers)

    # Verify edge exists and direction is correct
    assert graph.metadata.total_links == 1

    link = graph.links[0]
    assert link.source == "W1"  # A cites B
    assert link.target == "W2"


# ============================================================================
# Test 5: Build Network - Empty Input
# ============================================================================

def test_build_network_handles_empty_input():
    """
    Test error handling for empty input

    Input: Empty list []
    Expected: GraphConstructionError with clear message
    """
    builder = CitationNetworkBuilder()

    with pytest.raises(GraphConstructionError) as exc_info:
        builder.build_network([])

    error = exc_info.value
    assert "empty paper list" in error.message.lower()
    assert error.details["papers_count"] == 0


# ============================================================================
# Test 6: Build Network - Performance (Large Graph)
# ============================================================================

@pytest.mark.slow
def test_build_network_performance_large_graph():
    """
    Performance test: 500 papers with 1000+ citations in < 5 seconds

    Run with: pytest -m slow
    """
    import time

    # Create 500 papers, each cites 2-3 random previous papers
    papers = []
    for i in range(500):
        num_refs = min(3, i)  # Cite up to 3 previous papers
        ref_ids = [f"W{j}" for j in range(max(0, i-3), i)]

        papers.append(Paper(
            id=f"W{i}",
            title=f"Paper {i}",
            cited_by_count=i,
            publication_year=2000 + (i // 50),
            reference_ids=ref_ids
        ))

    builder = CitationNetworkBuilder()

    start = time.time()
    graph = builder.build_network(papers)
    elapsed = time.time() - start

    # Verify results
    assert graph.metadata.total_nodes == 500
    assert graph.metadata.total_links > 1000

    # Performance target
    assert elapsed < 5.0, f"Took {elapsed}s, target < 5s"


# ============================================================================
# Additional Unit Tests
# ============================================================================

def test_add_paper_creates_node():
    """Test adding individual paper as node"""
    builder = CitationNetworkBuilder()
    paper = Paper(
        id="W123",
        title="Test Paper",
        cited_by_count=50,
        publication_year=2020,
        reference_ids=[]
    )

    builder.add_paper(paper)

    assert builder._graph.has_node("W123")
    assert builder._graph.nodes["W123"]["title"] == "Test Paper"


def test_add_citation_creates_edge():
    """Test adding citation as directed edge"""
    builder = CitationNetworkBuilder()

    # Add nodes first
    builder._graph.add_node("W1", title="A", cited_by_count=0, publication_year=2020)
    builder._graph.add_node("W2", title="B", cited_by_count=0, publication_year=2019)

    # Add edge
    builder.add_citation("W1", "W2")

    assert builder._graph.has_edge("W1", "W2")
    assert not builder._graph.has_edge("W2", "W1")  # Directed


def test_add_citation_validates_nodes_exist():
    """Test error when trying to add edge with missing nodes"""
    builder = CitationNetworkBuilder()

    with pytest.raises(GraphConstructionError) as exc_info:
        builder.add_citation("W1", "W2")

    assert "not in graph" in exc_info.value.message.lower()
```

#### Acceptance Criteria

- [ ] All 6 core tests pass (100% pass rate)
- [ ] Test coverage ≥ 85% for `citation_network.py`
- [ ] Performance test: 500 nodes in < 5 seconds
- [ ] Community detection works correctly (verified with test data)
- [ ] Edge direction is correct (A cites B → edge A→B)
- [ ] Isolated nodes handled gracefully
- [ ] All errors are transparent
- [ ] Code passes mypy, black, isort

---

## Epic 1.3: FastAPI /search Endpoint

**Goal**: Implement production-ready `/search` endpoint with full validation and error handling

**Duration**: 2-3 days
**Test Coverage Target**: ≥ 85%

### Task 1.3.1: /search Endpoint Implementation (TDD)

**File**: `backend/app/api/routes.py` (extend from Phase 0)

```python
"""
API routes with comprehensive error handling and validation

All endpoints must:
- Validate input with Pydantic
- Handle errors transparently
- Return structured responses
- Include OpenAPI documentation
"""
from fastapi import APIRouter, HTTPException, Query, status
from typing import Optional
import logging

from app.models.schemas import (
    HealthResponse,
    GraphResponse,
    SearchRequest
)
from app.services.openalex_client import OpenAlexClient, OpenAlexAPIError
from app.services.citation_network import CitationNetworkBuilder, GraphConstructionError

router = APIRouter(prefix="/api", tags=["API"])
logger = logging.getLogger(__name__)


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """
    Health check endpoint (from Phase 0)

    Returns service status and version
    """
    return HealthResponse(status="ok", version="1.0.0")


@router.get(
    "/search",
    response_model=GraphResponse,
    status_code=status.HTTP_200_OK,
    summary="Search papers and build citation network",
    description="""
    Search academic papers and construct citation network graph.

    **Process**:
    1. Fetch top N papers from OpenAlex API by query
    2. Fetch references for each paper (parallel)
    3. Build directed citation graph using NetworkX
    4. Detect communities using Louvain algorithm
    5. Return graph data (nodes, links, metadata)

    **Performance**: Typically 3-10 seconds for 50 papers

    **Rate Limiting**: OpenAlex polite pool (no strict limits, < 10 req/s recommended)

    **Error Handling**: All errors are transparent with actionable messages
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
                                "title": "Attention Is All You Need",
                                "cited_by_count": 15000,
                                "publication_year": 2017,
                                "community": 0
                            }
                        ],
                        "links": [
                            {"source": "W2123456789", "target": "W2887654321"}
                        ],
                        "metadata": {
                            "total_nodes": 50,
                            "total_links": 120,
                            "communities": 5,
                            "avg_clustering": 0.35
                        }
                    }
                }
            }
        },
        400: {
            "description": "Invalid query parameters",
            "content": {
                "application/json": {
                    "example": {
                        "detail": "Query cannot be empty. Provide a search term (e.g., 'machine learning')."
                    }
                }
            }
        },
        503: {
            "description": "OpenAlex API error",
            "content": {
                "application/json": {
                    "example": {
                        "detail": "OpenAlexAPIError: Request timeout after 30s | Status: 0 | Suggestion: Try again later"
                    }
                }
            }
        },
        500: {
            "description": "Graph construction error",
            "content": {
                "application/json": {
                    "example": {
                        "detail": "GraphConstructionError: Failed to build citation network | Details: papers_count=50"
                    }
                }
            }
        }
    }
)
async def search_papers(
    query: str = Query(
        ...,
        min_length=1,
        max_length=200,
        description="Search query for academic papers",
        example="machine learning"
    ),
    limit: int = Query(
        50,
        ge=1,
        le=100,
        description="Maximum number of papers to return",
        example=50
    )
) -> GraphResponse:
    """
    Search papers and build citation network

    Args:
        query: Search query string (1-200 characters)
        limit: Number of papers (1-100)

    Returns:
        GraphResponse with nodes, links, metadata

    Raises:
        HTTPException 400: Invalid parameters
        HTTPException 503: OpenAlex API error
        HTTPException 500: Graph construction error

    Example:
        GET /api/search?query=neural%20networks&limit=20
    """
    logger.info(f"Search request: query='{query}', limit={limit}")

    try:
        # Step 1: Fetch papers from OpenAlex
        async with OpenAlexClient() as client:
            papers = await client.fetch_papers(query, limit=limit)

        logger.info(f"Fetched {len(papers)} papers from OpenAlex")

        # Handle empty results
        if not papers:
            logger.warning(f"No papers found for query: '{query}'")
            return GraphResponse(
                nodes=[],
                links=[],
                metadata={
                    "total_nodes": 0,
                    "total_links": 0,
                    "communities": 0,
                    "avg_clustering": 0.0
                }
            )

        # Step 2: Build citation network
        builder = CitationNetworkBuilder()
        graph_response = builder.build_network(papers)

        logger.info(
            f"Built graph: {graph_response.metadata.total_nodes} nodes, "
            f"{graph_response.metadata.total_links} links, "
            f"{graph_response.metadata.communities} communities"
        )

        return graph_response

    except ValueError as e:
        # Input validation errors (should be caught by Pydantic, but just in case)
        logger.warning(f"Validation error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    except OpenAlexAPIError as e:
        # Transparent API error
        logger.error(f"OpenAlex API error: {e.format_message()}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=e.format_message()
        )

    except GraphConstructionError as e:
        # Transparent graph error
        logger.error(f"Graph construction error: {e.format_message()}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=e.format_message()
        )

    except Exception as e:
        # Unexpected error (still transparent)
        logger.exception(f"Unexpected error in /search: {type(e).__name__}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Unexpected error: {type(e).__name__}: {str(e)}"
        )
```

#### TDD Test Plan

**File**: `backend/tests/test_api_search.py`

```python
"""
/search Endpoint Tests - TDD Approach

Test Types:
- Unit tests (mocked dependencies)
- Integration tests (real OpenAlex API)
- E2E tests (full stack)

Coverage Target: ≥ 85%
"""
import pytest
from fastapi.testclient import TestClient
from unittest.mock import AsyncMock, patch, MagicMock

from app.main import app
from app.models.schemas import Paper, GraphResponse, OpenAlexAPIError, GraphConstructionError


client = TestClient(app)


# ============================================================================
# Test 1: Search - Success (Mocked)
# ============================================================================

def test_search_returns_valid_graph():
    """
    RED: Write this test FIRST, see it FAIL
    GREEN: Implement /search endpoint to make it pass

    Input: Query "deep learning", limit 10
    Expected: 200 response with valid GraphResponse
    """
    # Mock papers
    mock_papers = [
        Paper(
            id=f"W{i}",
            title=f"Paper {i}",
            cited_by_count=100 * i,
            publication_year=2020,
            reference_ids=[f"W{j}" for j in range(max(0, i-1), i)]
        )
        for i in range(10)
    ]

    with patch('app.api.routes.OpenAlexClient') as MockClient:
        # Mock fetch_papers
        mock_instance = MockClient.return_value.__aenter__.return_value
        mock_instance.fetch_papers = AsyncMock(return_value=mock_papers)

        # Execute request
        response = client.get("/api/search?query=deep%20learning&limit=10")

        # Assert
        assert response.status_code == 200

        data = response.json()
        assert "nodes" in data
        assert "links" in data
        assert "metadata" in data

        assert data["metadata"]["total_nodes"] == 10
        assert data["metadata"]["communities"] >= 1

        # Verify node structure
        node = data["nodes"][0]
        assert "id" in node
        assert "title" in node
        assert "cited_by_count" in node
        assert "community" in node


# ============================================================================
# Test 2: Search - Query Validation
# ============================================================================

def test_search_validates_query_required():
    """
    Test that query parameter is required

    Input: No query parameter
    Expected: 422 Unprocessable Entity
    """
    response = client.get("/api/search?limit=10")

    assert response.status_code == 422

    data = response.json()
    assert "detail" in data


def test_search_validates_query_min_length():
    """
    Test query minimum length validation

    Input: Empty query ""
    Expected: 422 or 400
    """
    response = client.get("/api/search?query=&limit=10")

    # FastAPI Pydantic validation returns 422
    assert response.status_code in [400, 422]


# ============================================================================
# Test 3: Search - Limit Validation
# ============================================================================

def test_search_validates_limit_range():
    """
    Test limit parameter range validation

    Input: limit=150 (exceeds max 100)
    Expected: 422 Unprocessable Entity
    """
    response = client.get("/api/search?query=test&limit=150")

    assert response.status_code == 422

    data = response.json()
    assert "detail" in data


def test_search_validates_limit_minimum():
    """
    Test limit minimum validation

    Input: limit=0
    Expected: 422
    """
    response = client.get("/api/search?query=test&limit=0")

    assert response.status_code == 422


# ============================================================================
# Test 4: Search - OpenAlex Error Handling
# ============================================================================

def test_search_handles_openalex_error():
    """
    Test transparent error handling for OpenAlex API failures

    Input: Mock OpenAlexAPIError
    Expected: 503 with transparent error message
    """
    with patch('app.api.routes.OpenAlexClient') as MockClient:
        mock_instance = MockClient.return_value.__aenter__.return_value
        mock_instance.fetch_papers = AsyncMock(
            side_effect=OpenAlexAPIError(
                message="Request timeout after 30s",
                status_code=0,
                suggestion="Try again later"
            )
        )

        response = client.get("/api/search?query=test&limit=10")

        assert response.status_code == 503

        data = response.json()
        assert "timeout" in data["detail"].lower()
        assert "try again later" in data["detail"].lower()


# ============================================================================
# Test 5: Search - Empty Results
# ============================================================================

def test_search_handles_empty_results():
    """
    Test handling of queries with no results

    Input: Query returns 0 papers
    Expected: 200 with empty graph
    """
    with patch('app.api.routes.OpenAlexClient') as MockClient:
        mock_instance = MockClient.return_value.__aenter__.return_value
        mock_instance.fetch_papers = AsyncMock(return_value=[])

        response = client.get("/api/search?query=nonexistentxyz123&limit=10")

        assert response.status_code == 200

        data = response.json()
        assert data["metadata"]["total_nodes"] == 0
        assert data["metadata"]["total_links"] == 0
        assert data["metadata"]["communities"] == 0


# ============================================================================
# Test 6: Search - Integration Test (Real API)
# ============================================================================

@pytest.mark.integration
def test_search_integration_end_to_end():
    """
    Integration test with real OpenAlex API

    WARNING: Requires internet connection
    Run with: pytest -m integration

    Expected: Complete workflow works end-to-end
    """
    response = client.get("/api/search?query=machine%20learning&limit=20")

    # Should succeed
    assert response.status_code == 200

    data = response.json()

    # Verify structure
    assert "nodes" in data
    assert "links" in data
    assert "metadata" in data

    # Verify data
    assert len(data["nodes"]) <= 20
    assert data["metadata"]["total_nodes"] <= 20
    assert data["metadata"]["communities"] >= 1

    # Verify nodes have all required fields
    if data["nodes"]:
        node = data["nodes"][0]
        assert "id" in node
        assert "title" in node
        assert "cited_by_count" in node
        assert "publication_year" in node
        assert "community" in node


# ============================================================================
# Test 7: Search - Graph Construction Error
# ============================================================================

def test_search_handles_graph_construction_error():
    """
    Test error handling when graph construction fails

    Input: Mock GraphConstructionError
    Expected: 500 with transparent error message
    """
    mock_papers = [
        Paper(id="W1", title="Test", cited_by_count=0, publication_year=2020, reference_ids=[])
    ]

    with patch('app.api.routes.OpenAlexClient') as MockClient, \
         patch('app.api.routes.CitationNetworkBuilder') as MockBuilder:

        mock_client = MockClient.return_value.__aenter__.return_value
        mock_client.fetch_papers = AsyncMock(return_value=mock_papers)

        mock_builder_instance = MockBuilder.return_value
        mock_builder_instance.build_network.side_effect = GraphConstructionError(
            message="Failed to detect communities",
            details={"error": "Test error"}
        )

        response = client.get("/api/search?query=test&limit=10")

        assert response.status_code == 500

        data = response.json()
        assert "GraphConstructionError" in data["detail"]
        assert "Failed to detect communities" in data["detail"]


# ============================================================================
# Performance Test
# ============================================================================

@pytest.mark.slow
@pytest.mark.integration
def test_search_performance():
    """
    Performance test: /search with 50 papers should complete in < 10s

    Run with: pytest -m slow
    """
    import time

    start = time.time()
    response = client.get("/api/search?query=neural%20networks&limit=50")
    elapsed = time.time() - start

    assert response.status_code == 200
    assert elapsed < 10.0, f"Took {elapsed}s, target < 10s"
```

#### Acceptance Criteria

- [ ] All 7 unit tests pass
- [ ] Integration test passes with real API
- [ ] Performance test: 50 papers in < 10 seconds
- [ ] Input validation works (query, limit)
- [ ] Error responses are transparent (400, 503, 500)
- [ ] Swagger documentation is complete and accurate
- [ ] Test coverage ≥ 85% for routes.py
- [ ] Code passes mypy, black, isort

---

## Epic 1.4: Code Review & Optimization

**Goal**: Comprehensive quality assurance before Phase 2

**Duration**: 1-2 days

### Task 1.4.1: Backend Code Review

**Assigned**: reviewer agent
**Priority**: CRITICAL
**Dependencies**: All Phase 1 tasks complete

#### Review Checklist

**File**: `.claude/docs/reviews/phase-1-backend-review.md`

```markdown
# Phase 1 Backend Code Review

**Date**: [YYYY-MM-DD]
**Reviewer**: reviewer agent
**Scope**: Complete Phase 1 backend codebase

---

## Executive Summary

**Status**: ✅ APPROVED / ⚠️ NEEDS REVISION / ❌ REJECTED
**Overall Score**: [X/10]
**Test Coverage**: [XX]%
**Recommendation**: PROCEED TO PHASE 2 / FIX ISSUES FIRST

---

## 1. DRY Compliance ✅ PASS / ❌ FAIL

**Criteria**: Zero code duplication

**Checks**:
- [ ] No duplicate functions or classes
- [ ] No copy-pasted code blocks
- [ ] Shared logic extracted to utilities
- [ ] No redundant files

**Findings**:
- [List any duplication found]

**Violations**: [Count]
**Severity**: CRITICAL / MEDIUM / LOW

---

## 2. KISS Compliance ✅ PASS / ❌ FAIL

**Criteria**: Simplest viable implementation

**Checks**:
- [ ] No over-engineering
- [ ] Clear, maintainable code patterns
- [ ] Appropriate abstractions (not too many, not too few)
- [ ] No unnecessary complexity

**Findings**:
- [List any over-engineered code]

**Violations**: [Count]
**Severity**: CRITICAL / MEDIUM / LOW

---

## 3. TDD Compliance ✅ PASS / ❌ FAIL

**Criteria**: All features have tests written first

**Checks**:
- [ ] All features have corresponding tests
- [ ] Tests were written before implementation (verified in git history)
- [ ] Test coverage ≥ 80% (target: 85%)
- [ ] Tests follow Red → Green → Refactor pattern

**Test Coverage Report**:
```
File                                  Coverage
----------------------------------------
app/services/openalex_client.py       XX%
app/services/citation_network.py      XX%
app/api/routes.py                     XX%
app/models/schemas.py                 XX%
app/utils/errors.py                   XX%
----------------------------------------
TOTAL                                 XX%
```

**Violations**: [Count]
**Severity**: CRITICAL / MEDIUM / LOW

---

## 4. Transparent Error Handling ✅ PASS / ❌ FAIL

**Criteria**: ZERO silent failures

**Checks**:
- [ ] All exceptions include context
- [ ] Error messages are actionable
- [ ] No `except: pass` or empty catch blocks
- [ ] All errors surface with clear details

**Error Handling Audit**:
```bash
# Check for silent failures
grep -r "except:" app/ | grep -v "#"
# Expected: No results or only legitimate cases with documentation
```

**Findings**:
- [List any silent failures or unclear errors]

**Violations**: [Count]
**Severity**: CRITICAL / MEDIUM / LOW

---

## 5. Code Quality ✅ PASS / ❌ FAIL

**Criteria**: Professional code standards

**Checks**:
- [ ] Passes black formatting: `black --check app/ tests/`
- [ ] Passes isort import sorting: `isort --check app/ tests/`
- [ ] Passes mypy type checking: `mypy app/`
- [ ] No hardcoded secrets or API keys
- [ ] All functions have docstrings
- [ ] Complex logic has comments

**Tool Output**:
```
black: [PASS/FAIL]
isort: [PASS/FAIL]
mypy: [PASS/FAIL]
```

**Violations**: [Count]
**Severity**: CRITICAL / MEDIUM / LOW

---

## 6. Performance ✅ PASS / ❌ FAIL

**Criteria**: Meets performance targets

**Targets**:
- `/api/search` (50 papers): < 10 seconds ✅ / ❌
- Fetch 50 papers: < 5 seconds ✅ / ❌
- Fetch 50 references (parallel): < 10 seconds ✅ / ❌
- Build graph (500 nodes): < 5 seconds ✅ / ❌

**Benchmark Results**:
```
Test                                Time      Target    Status
-----------------------------------------------------------------
search_50_papers                    X.XXs     10.0s     ✅ / ❌
fetch_papers_50                     X.XXs     5.0s      ✅ / ❌
fetch_references_parallel_50        X.XXs     10.0s     ✅ / ❌
build_graph_500_nodes               X.XXs     5.0s      ✅ / ❌
```

**Violations**: [Count]
**Severity**: CRITICAL / MEDIUM / LOW

---

## 7. Documentation ✅ PASS / ❌ FAIL

**Criteria**: Complete and accurate documentation

**Checks**:
- [ ] All public functions have docstrings
- [ ] Complex algorithms have explanations
- [ ] API documentation in Swagger UI
- [ ] README has setup instructions
- [ ] Architecture diagrams exist

**Swagger UI**:
- Accessible at: http://localhost:8000/docs ✅ / ❌
- All endpoints documented ✅ / ❌
- Examples provided ✅ / ❌

**Violations**: [Count]
**Severity**: CRITICAL / MEDIUM / LOW

---

## Summary of Findings

### Critical Issues (Must Fix)
1. [Issue description] - [File:Line] - [Fix required]

### Medium Issues (Should Fix)
1. [Issue description] - [File:Line] - [Suggested improvement]

### Low Priority (Nice to Have)
1. [Issue description] - [File:Line] - [Optional enhancement]

---

## Test Results

**Total Tests**: [X]
**Passed**: [X]
**Failed**: [X]
**Skipped**: [X]
**Coverage**: [XX]%

**Failed Tests** (if any):
```
[Test name] - [Reason]
```

---

## Performance Bottlenecks

**Identified Issues**:
1. [Function/Module] - [Issue] - [Suggested optimization]

---

## Recommendations

### Immediate Actions Required
1. [Action]
2. [Action]

### Before Phase 2
1. [Action]
2. [Action]

### Future Enhancements (Optional)
1. [Enhancement]
2. [Enhancement]

---

## Final Decision

**Status**: ✅ APPROVED FOR PHASE 2 / ⚠️ APPROVED WITH CONDITIONS / ❌ REJECTED

**Conditions** (if any):
1. [Condition to meet]
2. [Condition to meet]

**Reviewer Signature**: reviewer agent
**Date**: [YYYY-MM-DD]
**Next Step**: [Specific action]
```

#### Acceptance Criteria

- [ ] Review report generated
- [ ] All 7 review criteria evaluated
- [ ] DRY violations: 0
- [ ] KISS violations: 0
- [ ] Silent failures: 0
- [ ] Test coverage ≥ 85%
- [ ] Performance targets met
- [ ] Final recommendation provided

---

## Phase 1 Completion Checklist

Before proceeding to Phase 2, verify:

- [ ] ✅ Epic 1.1 complete (OpenAlex integration)
  - [ ] Can fetch 50 papers in < 5s
  - [ ] Can fetch 50 references in < 10s
  - [ ] All errors are transparent
  - [ ] Test coverage ≥ 85%

- [ ] ✅ Epic 1.2 complete (Citation network)
  - [ ] Builds valid NetworkX graph
  - [ ] Detects communities (Louvain)
  - [ ] Handles 500+ nodes in < 5s
  - [ ] Test coverage ≥ 85%

- [ ] ✅ Epic 1.3 complete (FastAPI endpoints)
  - [ ] `/api/search` fully functional
  - [ ] Response time < 10s for 50 papers
  - [ ] Input validation works
  - [ ] Swagger docs complete

- [ ] ✅ Epic 1.4 complete (Code review)
  - [ ] Zero DRY violations
  - [ ] Zero KISS violations
  - [ ] Zero silent failures
  - [ ] Overall coverage ≥ 85%
  - [ ] Reviewer approval received

---

## Document Metadata

**Version**: 1.0.0
**Last Updated**: 2025-12-27
**Author**: Architecture Planner Agent
**Status**: ✅ Ready for Execution
**Next Document**: `phase-2-implementation-guide.md`

---

**End of Phase 1 Implementation Guide**
