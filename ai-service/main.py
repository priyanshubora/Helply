
from fastapi import FastAPI

from schemas.recommendation import (
    RecommendationRequest,
    RankedWorker
)

from services.recommendation import (
    rank_workers,
    get_model_information
)


app = FastAPI(
    title="HELPLY AI Service",
    description=(
        "Machine learning recommendation engine "
        "for the HELPLY marketplace"
    ),
    version="1.0.0"
)


@app.get("/")
def root():

    return {
        "name": "HELPLY AI Service",
        "status": "running"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy",
        "model_loaded": True
    }


@app.get("/model/info")
def model_info():

    return get_model_information()


@app.post(
    "/recommend",
    response_model=list[RankedWorker]
)
def recommend(
    request: RecommendationRequest
):

    return rank_workers(request)
