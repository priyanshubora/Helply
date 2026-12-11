
from pathlib import Path

import pandas as pd
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"
REPORTS = BASE / "reports"

REPORTS.mkdir(exist_ok=True)

EXPECTED = {
    "users": 1000,
    "workers": 300,
    "services": 5,
    "bookings": 5000,
    "worker_matching": 10000
}

datasets = {}

print("=" * 55)
print("HELPLY DATASET VALIDATION")
print("=" * 55)

for name, expected_count in EXPECTED.items():

    df = pd.read_csv(DATA / f"{name}.csv")
    datasets[name] = df

    missing = df.isnull().sum().sum()
    duplicates = df.duplicated().sum()

    print(f"\nDataset: {name}")
    print(f"Records: {len(df)}")
    print(f"Columns: {len(df.columns)}")
    print(f"Missing values: {missing}")
    print(f"Duplicate rows: {duplicates}")

    assert len(df) == expected_count
    assert missing == 0
    assert duplicates == 0

users = datasets["users"]
workers = datasets["workers"]
services = datasets["services"]
bookings = datasets["bookings"]
matches = datasets["worker_matching"]

# Primary key validation
for df, key in [
    (users, "user_id"),
    (workers, "worker_id"),
    (services, "service_id"),
    (bookings, "booking_id"),
    (matches, "match_id")
]:
    assert df[key].is_unique, f"Duplicate {key}"

# Foreign key validation
for df in [bookings, matches]:

    assert df["user_id"].isin(users["user_id"]).all()
    assert df["worker_id"].isin(workers["worker_id"]).all()
    assert df["service_id"].isin(services["service_id"]).all()

    worker_service = df["worker_id"].map(
        workers.set_index("worker_id")["service_id"]
    )

    assert worker_service.eq(df["service_id"]).all()

assert workers["service_id"].isin(
    services["service_id"]
).all()

# Feature validation
assert matches["rating"].between(1, 5).all()
assert matches["completion_rate"].between(0, 1).all()
assert matches["cancellation_rate"].between(0, 1).all()
assert matches["distance_km"].ge(0).all()
assert matches["response_time_minutes"].gt(0).all()
assert matches["hourly_rate"].gt(0).all()
assert set(matches["successful_match"].unique()) == {0, 1}

print("\nAll validation checks passed!")

# Dataset statistics
print("\nTraining dataset statistics:")
print(matches.describe())

matches.describe().to_csv(
    REPORTS / "dataset_statistics.csv"
)

# Chart 1: Class distribution
counts = matches["successful_match"].value_counts()

plt.figure(figsize=(7, 5))
plt.bar(
    ["Unsuccessful", "Successful"],
    [counts.get(0, 0), counts.get(1, 0)]
)
plt.title("HELPLY - Match Outcome Distribution")
plt.ylabel("Number of samples")
plt.tight_layout()
plt.savefig(REPORTS / "class_distribution.png")
plt.close()

# Chart 2: Worker distribution
service_counts = workers["service"].value_counts()

plt.figure(figsize=(9, 5))
service_counts.plot(kind="bar")
plt.title("HELPLY - Workers by Service")
plt.ylabel("Number of workers")
plt.xticks(rotation=20)
plt.tight_layout()
plt.savefig(REPORTS / "worker_distribution.png")
plt.close()

# Chart 3: Distance distribution
plt.figure(figsize=(8, 5))
plt.hist(matches["distance_km"], bins=30)
plt.title("HELPLY - Worker Distance Distribution")
plt.xlabel("Distance in kilometres")
plt.ylabel("Frequency")
plt.tight_layout()
plt.savefig(REPORTS / "distance_distribution.png")
plt.close()

# Chart 4: Rating distribution
plt.figure(figsize=(8, 5))
plt.hist(workers["rating"], bins=15)
plt.title("HELPLY - Worker Rating Distribution")
plt.xlabel("Rating")
plt.ylabel("Number of workers")
plt.tight_layout()
plt.savefig(REPORTS / "rating_distribution.png")
plt.close()

print("\nAnalysis reports saved at:")
print(REPORTS)

print("\nDataset validation completed successfully!")
