
from pathlib import Path

import joblib
import pandas as pd

from schemas.recommendation import (
    RecommendationRequest,
    RankedWorker
)

from services.distance import haversine_distance


BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = (
    BASE_DIR
    / "models"
    / "worker_recommendation.pkl"
)

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Model not found: {MODEL_PATH}"
    )

artifact = joblib.load(MODEL_PATH)

model = artifact["model"]

model_name = artifact["model_name"]

features = artifact["features"]

metrics = artifact.get("metrics", {})


def get_model_information():

    return {
        "model_name": model_name,
        "features": features,
        "metrics": metrics,
        "dataset_type": "synthetic"
    }


def rank_workers(
    request: RecommendationRequest
) -> list[RankedWorker]:

    rows = []
    metadata = []

    for worker in request.workers:

        distance = haversine_distance(
            request.customer_latitude,
            request.customer_longitude,
            worker.latitude,
            worker.longitude
        )

        # New workers have no performance history.
        cold_start = worker.completed_jobs == 0

        row = {
            "distance_km": distance,

            "rating": (
                3.5 if cold_start
                else worker.rating
            ),

            "experience_years":
                worker.experience_years,

            "completed_jobs":
                worker.completed_jobs,

            "completion_rate": (
                0.75 if cold_start
                else worker.completion_rate
            ),

            "cancellation_rate": (
                0.10 if cold_start
                else worker.cancellation_rate
            ),

            "response_time_minutes":
                worker.response_time_minutes,

            "hourly_rate":
                worker.hourly_rate
        }

        rows.append(row)

        metadata.append({
            "worker_id": worker.id,
            "distance_km": distance,
            "cold_start": cold_start
        })

    dataframe = pd.DataFrame(
        rows,
        columns=features
    )

    positive_index = list(
        model.classes_
    ).index(1)

    scores = model.predict_proba(
        dataframe
    )[:, positive_index]

    ranked = []

    for item, score in zip(metadata, scores):

        ranked.append(
            RankedWorker(
                worker_id=item["worker_id"],
                distance_km=item["distance_km"],
                match_score=round(
                    float(score) * 100,
                    2
                ),
                cold_start=item["cold_start"]
            )
        )

    ranked.sort(
        key=lambda worker: (
            -worker.match_score,
            worker.distance_km
        )
    )

    return ranked
