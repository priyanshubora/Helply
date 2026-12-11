
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

from sklearn.model_selection import GroupShuffleSplit
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline

from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import (
    RandomForestClassifier,
    GradientBoostingClassifier
)

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    classification_report,
    ConfusionMatrixDisplay
)

SEED = 42

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"
REPORTS = BASE / "reports"
MODELS = BASE.parent / "ai-service" / "models"

REPORTS.mkdir(exist_ok=True)
MODELS.mkdir(parents=True, exist_ok=True)

# Load training dataset
df = pd.read_csv(DATA / "worker_matching.csv")

FEATURES = [
    "distance_km",
    "rating",
    "experience_years",
    "completed_jobs",
    "completion_rate",
    "cancellation_rate",
    "response_time_minutes",
    "hourly_rate"
]

TARGET = "successful_match"

X = df[FEATURES]
y = df[TARGET]
groups = df["worker_id"]

# 70% training, 30% temporary
splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.30,
    random_state=SEED
)

train_idx, temp_idx = next(
    splitter.split(X, y, groups)
)

# Split remaining data into validation and test
second_split = GroupShuffleSplit(
    n_splits=1,
    test_size=0.50,
    random_state=SEED
)

val_relative, test_relative = next(
    second_split.split(
        X.iloc[temp_idx],
        y.iloc[temp_idx],
        groups.iloc[temp_idx]
    )
)

val_idx = temp_idx[val_relative]
test_idx = temp_idx[test_relative]

X_train = X.iloc[train_idx]
y_train = y.iloc[train_idx]

X_val = X.iloc[val_idx]
y_val = y.iloc[val_idx]

X_test = X.iloc[test_idx]
y_test = y.iloc[test_idx]

# Check worker isolation
train_workers = set(groups.iloc[train_idx])
val_workers = set(groups.iloc[val_idx])
test_workers = set(groups.iloc[test_idx])

assert train_workers.isdisjoint(val_workers)
assert train_workers.isdisjoint(test_workers)
assert val_workers.isdisjoint(test_workers)

for labels in [y_train, y_val, y_test]:
    assert labels.nunique() == 2

print("=" * 60)
print("HELPLY ML RECOMMENDATION ENGINE")
print("=" * 60)

print(f"\nTraining samples: {len(X_train)}")
print(f"Validation samples: {len(X_val)}")
print(f"Testing samples: {len(X_test)}")

# Define models
models = {
    "Logistic Regression": Pipeline([
        ("scaler", StandardScaler()),
        ("classifier", LogisticRegression(
            max_iter=2000,
            class_weight="balanced",
            random_state=SEED
        ))
    ]),

    "Decision Tree": DecisionTreeClassifier(
        max_depth=6,
        min_samples_leaf=20,
        class_weight="balanced",
        random_state=SEED
    ),

    "Random Forest": RandomForestClassifier(
        n_estimators=200,
        max_depth=10,
        min_samples_leaf=10,
        class_weight="balanced",
        random_state=SEED,
        n_jobs=-1
    ),

    "Gradient Boosting": GradientBoostingClassifier(
        n_estimators=150,
        learning_rate=0.05,
        max_depth=3,
        random_state=SEED
    )
}

results = []
trained_models = {}

# Train and evaluate on validation set
for name, model in models.items():

    print(f"\nTraining {name}...")

    model.fit(X_train, y_train)

    predictions = model.predict(X_val)
    probabilities = model.predict_proba(X_val)[:, 1]

    metrics = {
        "model": name,
        "accuracy": accuracy_score(y_val, predictions),
        "precision": precision_score(
            y_val, predictions, zero_division=0
        ),
        "recall": recall_score(
            y_val, predictions, zero_division=0
        ),
        "f1_score": f1_score(
            y_val, predictions, zero_division=0
        ),
        "roc_auc": roc_auc_score(
            y_val, probabilities
        ),
        "average_precision": average_precision_score(
            y_val, probabilities
        )
    }

    results.append(metrics)
    trained_models[name] = model

    print(f"Accuracy: {metrics['accuracy']:.4f}")
    print(f"F1-score: {metrics['f1_score']:.4f}")
    print(f"ROC-AUC: {metrics['roc_auc']:.4f}")

# Select best model using validation ROC-AUC
results_df = pd.DataFrame(results)

results_df = results_df.sort_values(
    "roc_auc",
    ascending=False
)

results_df.to_csv(
    REPORTS / "model_comparison.csv",
    index=False
)

best_name = results_df.iloc[0]["model"]
best_model = trained_models[best_name]

print("\n" + "=" * 60)
print("VALIDATION MODEL COMPARISON")
print("=" * 60)

print(results_df.round(4).to_string(index=False))

print(f"\nSelected model: {best_name}")

# Final evaluation on unseen test data
test_predictions = best_model.predict(X_test)

test_probabilities = best_model.predict_proba(
    X_test
)[:, 1]

test_metrics = {
    "model": best_name,
    "accuracy": float(accuracy_score(
        y_test, test_predictions
    )),
    "precision": float(precision_score(
        y_test, test_predictions, zero_division=0
    )),
    "recall": float(recall_score(
        y_test, test_predictions, zero_division=0
    )),
    "f1_score": float(f1_score(
        y_test, test_predictions, zero_division=0
    )),
    "roc_auc": float(roc_auc_score(
        y_test, test_probabilities
    )),
    "average_precision": float(average_precision_score(
        y_test, test_probabilities
    ))
}

# Distance-only ranking baseline
distance_scores = -X_test["distance_km"].to_numpy()

baseline_auc = roc_auc_score(
    y_test,
    distance_scores
)

test_metrics["distance_baseline_roc_auc"] = float(
    baseline_auc
)

test_metrics["majority_baseline_accuracy"] = float(
    (y_test == y_train.mode().iloc[0]).mean()
)

print("\nFINAL TEST RESULTS")

for key, value in test_metrics.items():
    print(f"{key}: {value}")

print("\nClassification Report:")

print(classification_report(
    y_test,
    test_predictions,
    zero_division=0
))

# Save model and metadata
model_path = MODELS / "worker_recommendation.pkl"

joblib.dump({
    "model": best_model,
    "model_name": best_name,
    "features": FEATURES,
    "metrics": test_metrics,
    "dataset_type": "synthetic"
}, model_path)

with open(
    REPORTS / "test_metrics.json",
    "w",
    encoding="utf-8"
) as file:
    json.dump(test_metrics, file, indent=4)

# Model comparison chart
results_df.set_index("model")[
    ["accuracy", "f1_score", "roc_auc"]
].plot(kind="bar", figsize=(11, 6))

plt.title("HELPLY - ML Model Comparison")
plt.ylabel("Validation score")
plt.ylim(0, 1)
plt.xticks(rotation=15)
plt.tight_layout()

plt.savefig(REPORTS / "model_comparison.png")
plt.close()

# Confusion matrix
ConfusionMatrixDisplay.from_predictions(
    y_test,
    test_predictions,
    display_labels=["Unsuccessful", "Successful"]
)

plt.title(f"Confusion Matrix - {best_name}")
plt.tight_layout()
plt.savefig(REPORTS / "confusion_matrix.png")
plt.close()

print("\nModel saved at:")
print(model_path)

print("\nTraining completed successfully!")
