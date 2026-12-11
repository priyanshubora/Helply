
from pydantic import BaseModel, Field


class WorkerInput(BaseModel):

    id: str

    latitude: float = Field(
        ge=-90, le=90
    )

    longitude: float = Field(
        ge=-180, le=180
    )

    rating: float = Field(
        ge=0, le=5
    )

    experience_years: int = Field(ge=0)

    completed_jobs: int = Field(ge=0)

    completion_rate: float = Field(
        ge=0, le=1
    )

    cancellation_rate: float = Field(
        ge=0, le=1
    )

    response_time_minutes: float = Field(gt=0)

    hourly_rate: float = Field(gt=0)


class RecommendationRequest(BaseModel):

    customer_latitude: float = Field(
        ge=-90, le=90
    )

    customer_longitude: float = Field(
        ge=-180, le=180
    )

    workers: list[WorkerInput] = Field(
        min_length=1,
        max_length=500
    )


class RankedWorker(BaseModel):

    worker_id: str

    distance_km: float

    match_score: float

    cold_start: bool
