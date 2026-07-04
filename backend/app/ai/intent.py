from enum import Enum

from pydantic import BaseModel, Field


class Operation(str, Enum):
    NEIGHBORS_OF = "neighbors_of"
    TRACE_LINEAGE = "trace_lineage"
    COMMON_NEIGHBORS = "common_neighbors"
    FILTER_BY_GENRE_AND_COUNTRY = "filter_by_genre_and_country"
    UNSUPPORTED = "unsupported"


class QueryIntent(BaseModel):
    operation: Operation
    entities: list[str] = Field(default_factory=list)
    node_types: list[str] = Field(default_factory=list)
    genre: str | None = None
    country: str | None = None
