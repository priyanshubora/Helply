
import random
import math
from pathlib import Path
from datetime import datetime, timedelta

import numpy as np
import pandas as pd
from faker import Faker

# Reproducibility
SEED = 42

random.seed(SEED)
np.random.seed(SEED)

fake = Faker("en_IN")
Faker.seed(SEED)

OUTPUT = Path(__file__).resolve().parent / "data"
OUTPUT.mkdir(exist_ok=True)

NUM_USERS = 1000
NUM_WORKERS = 300
NUM_BOOKINGS = 5000
NUM_MATCHES = 10000

# Approximate locality centres for simulation
LOCALITIES = {
    "Clement Town": (30.2695, 78.0075),
    "Prem Nagar": (30.3365, 77.9510),
    "Rajpur Road": (30.3670, 78.0780),
    "Patel Nagar": (30.2990, 78.0180),
    "Dalanwala": (30.3210, 78.0600),
    "Raipur": (30.3150, 78.1050),
    "ISBT": (30.2850, 77.9980),
    "Ballupur": (30.3350, 78.0100),
    "Race Course": (30.3080, 78.0470),
    "Vasant Vihar": (30.3240, 77.9910)
}

SERVICES = [
    ("S001", "Cleaning", 250),
    ("S002", "Cooking", 300),
    ("S003", "Plumbing", 350),
    ("S004", "Electrical Work", 400),
    ("S005", "Babysitting", 300)
]


def generate_location():
    locality = random.choice(list(LOCALITIES.keys()))
    lat, lon = LOCALITIES[locality]

    return (
        locality,
        round(lat + random.uniform(-0.005, 0.005), 6),
        round(lon + random.uniform(-0.005, 0.005), 6)
    )


def distance_km(lat1, lon1, lat2, lon2):
    # Haversine distance
    radius = 6371

    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)

    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(dlon / 2) ** 2
    )

    a = min(1, max(0, a))

    return round(
        radius * 2 * math.asin(math.sqrt(a)), 2
    )


def generate_services():
    return pd.DataFrame(
        SERVICES,
        columns=[
            "service_id",
            "service_name",
            "base_price"
        ]
    )


def generate_users():
    users = []

    for i in range(1, NUM_USERS + 1):
        locality, lat, lon = generate_location()

        users.append({
            "user_id": f"U{i:04d}",
            "name": fake.name(),
            "email": f"user{i}@example.com",
            "locality": locality,
            "latitude": lat,
            "longitude": lon,
            "role": "user"
        })

    return pd.DataFrame(users)


def generate_workers():
    workers = []

    for i in range(1, NUM_WORKERS + 1):
        locality, lat, lon = generate_location()

        service_id, service_name, base_price = (
            random.choice(SERVICES)
        )

        experience = random.randint(1, 15)

        rating = round(
            float(np.clip(np.random.normal(4.2, 0.5), 1, 5)),
            1
        )

        completion_rate = round(
            random.uniform(0.60, 0.99), 2
        )

        workers.append({
            "worker_id": f"W{i:04d}",
            "name": fake.name(),
            "email": f"worker{i}@example.com",
            "service_id": service_id,
            "service": service_name,
            "locality": locality,
            "latitude": lat,
            "longitude": lon,
            "rating": rating,
            "experience_years": experience,
            "completed_jobs": random.randint(
                experience * 10,
                experience * 80
            ),
            "completion_rate": completion_rate,
            "cancellation_rate": round(
                random.uniform(
                    0, 1 - completion_rate
                ), 2
            ),
            "response_time_minutes": random.randint(2, 45),
            "hourly_rate": round(
                base_price * random.uniform(0.9, 1.3)
            ),
            "available": random.random() < 0.85,
            "verified": random.random() < 0.90
        })

    return pd.DataFrame(workers)


def success_probability(worker, distance):
    # Simulation assumptions, not real-world learned weights
    score = (
        -1.5
        - 0.18 * distance
        + 0.65 * (worker["rating"] - 3)
        + 3.0 * (worker["completion_rate"] - 0.7)
        - 2.0 * worker["cancellation_rate"]
        - 0.035 * worker["response_time_minutes"]
        + 0.04 * worker["experience_years"]
        + 1.2
    )

    # Unobserved factors affecting service outcomes
    score += np.random.normal(0, 0.5)

    return 1 / (1 + math.exp(-score))


def generate_bookings(users, workers):
    bookings = []

    verified_workers = workers[
        workers["verified"] == True
    ]

    reference_date = datetime(2026, 12, 1)

    for i in range(1, NUM_BOOKINGS + 1):
        user = users.iloc[random.randrange(len(users))]

        worker = verified_workers.iloc[
            random.randrange(len(verified_workers))
        ]

        distance = distance_km(
            user["latitude"],
            user["longitude"],
            worker["latitude"],
            worker["longitude"]
        )

        date = reference_date - timedelta(
            days=random.randint(1, 365),
            hours=random.randint(0, 23)
        )

        probability = success_probability(
            worker, distance
        )

        success = int(random.random() < probability)

        status = (
            "completed" if success
            else random.choice(["cancelled", "rejected"])
        )

        hours = random.randint(1, 4)

        bookings.append({
            "booking_id": f"B{i:05d}",
            "user_id": user["user_id"],
            "worker_id": worker["worker_id"],
            "service_id": worker["service_id"],
            "locality": user["locality"],
            "booking_date": date.isoformat(),
            "booking_type": random.choice(
                ["instant", "scheduled"]
            ),
            "distance_km": distance,
            "duration_hours": hours,
            "quoted_amount": worker["hourly_rate"] * hours,
            "status": status,
            "successful_match": success
        })

    return pd.DataFrame(bookings)


def generate_matching_dataset(users, workers):
    matches = []

    eligible = workers[
        (workers["verified"] == True)
        & (workers["available"] == True)
    ]

    for i in range(1, NUM_MATCHES + 1):
        user = users.iloc[random.randrange(len(users))]

        worker = eligible.iloc[
            random.randrange(len(eligible))
        ]

        distance = distance_km(
            user["latitude"],
            user["longitude"],
            worker["latitude"],
            worker["longitude"]
        )

        probability = success_probability(
            worker, distance
        )

        label = int(random.random() < probability)

        matches.append({
            "match_id": f"M{i:05d}",
            "user_id": user["user_id"],
            "worker_id": worker["worker_id"],
            "service_id": worker["service_id"],
            "distance_km": distance,
            "rating": worker["rating"],
            "experience_years": worker["experience_years"],
            "completed_jobs": worker["completed_jobs"],
            "completion_rate": worker["completion_rate"],
            "cancellation_rate": worker["cancellation_rate"],
            "response_time_minutes": worker[
                "response_time_minutes"
            ],
            "hourly_rate": worker["hourly_rate"],
            "successful_match": label
        })

    return pd.DataFrame(matches)


def main():
    print("Generating HELPLY synthetic dataset...\n")

    services = generate_services()
    users = generate_users()
    workers = generate_workers()

    bookings = generate_bookings(users, workers)

    matches = generate_matching_dataset(
        users, workers
    )

    datasets = {
        "services": services,
        "users": users,
        "workers": workers,
        "bookings": bookings,
        "worker_matching": matches
    }

    for name, dataframe in datasets.items():
        path = OUTPUT / f"{name}.csv"

        dataframe.to_csv(path, index=False)

        print(f"{name}.csv: {len(dataframe)} records")

    print("\nTotal records:",
          sum(len(df) for df in datasets.values()))

    print("\nTraining label distribution:")

    print(
        matches["successful_match"]
        .value_counts(normalize=True)
        .round(3)
    )

    print("\nDataset generated successfully!")
    print("Saved at:", OUTPUT)


if __name__ == "__main__":
    main()
