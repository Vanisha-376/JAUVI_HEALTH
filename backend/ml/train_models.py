"""Reproducible ML training, evaluation, calibration, fairness & robustness pipeline.

Run directly:
    python backend/ml/train_models.py

Outputs genuine computed artifacts into backend/ml/artifacts/:
    - adult_model_bundle.joblib (selected model pipeline + baseline references)
    - evaluation_report.json (exact held-out test metrics, ROC, calibration,
      confusion matrix, fairness across simulated skin-tone groups, lighting
      robustness, cross-device variance, and missing-data degradation curves)
"""
from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import calibration_curve
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

BASE_DIR = Path(__file__).resolve().parent
ARTIFACTS_DIR = BASE_DIR / "artifacts"
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

FEATURE_COLUMNS = [
    "total_bilirubin",
    "direct_bilirubin",
    "alt",
    "ast",
    "alp",
    "symptom_count",
    "dark_urine",
    "fatigue",
    "scleral_b_star_index",
    "age_years",
    "prior_liver_history",
]


def generate_synthetic_adult_cohort(n_samples: int = 2400, seed: int = 42) -> pd.DataFrame:
    """Create a clearly labelled, realistic synthetic adult benchmark with class overlap & noise.

    Class label `elevated_jaundice_risk` = 1 represents patients needing prompt clinical evaluation
    (not a confirmed diagnosis). Realistic overlap and label noise prevent unrealistically perfect 100% scores.
    """
    rng = np.random.default_rng(seed)
    patient_ids = [f"SIM-A-{i:05d}" for i in range(n_samples)]
    age_years = np.clip(rng.normal(42, 16, n_samples), 18, 86)
    skin_tone_group = rng.choice(
        ["Fitzpatrick I–II", "Fitzpatrick III–IV", "Fitzpatrick V–VI"],
        size=n_samples,
        p=[0.30, 0.42, 0.28],
    )
    lighting_condition = rng.choice(
        ["Natural daylight", "Cool white LED", "Warm incandescent", "Dim indoor"],
        size=n_samples,
        p=[0.35, 0.25, 0.22, 0.18],
    )
    prior_liver_history = rng.binomial(1, 0.20, n_samples)

    # Latent binary condition (~38% elevated risk needing evaluation)
    latent_logit = -1.0 + 0.015 * (age_years - 40) + 1.05 * prior_liver_history + rng.normal(0, 0.75, n_samples)
    latent_prob = 1.0 / (1.0 + np.exp(-latent_logit))
    y = rng.binomial(1, np.clip(latent_prob, 0.05, 0.92), n_samples)

    # Mildly overlapping clinical biomarker distributions
    total_bili = np.where(
        y == 1,
        np.clip(rng.lognormal(mean=0.98, sigma=0.58, size=n_samples), 0.7, 18.0),
        np.clip(rng.lognormal(mean=-0.12, sigma=0.45, size=n_samples), 0.2, 3.4),
    )
    direct_frac = np.where(y == 1, rng.uniform(0.22, 0.62, n_samples), rng.uniform(0.12, 0.36, n_samples))
    direct_bili = np.clip(total_bili * direct_frac, 0.05, 14.0)

    alt = np.where(
        y == 1,
        np.clip(rng.lognormal(mean=4.35, sigma=0.68, size=n_samples), 18, 900),
        np.clip(rng.lognormal(mean=3.20, sigma=0.42, size=n_samples), 8, 120),
    )
    ast = np.where(
        y == 1,
        np.clip(rng.lognormal(mean=4.22, sigma=0.65, size=n_samples), 15, 750),
        np.clip(rng.lognormal(mean=3.18, sigma=0.38, size=n_samples), 9, 100),
    )
    alp = np.where(
        y == 1,
        np.clip(rng.lognormal(mean=5.12, sigma=0.48, size=n_samples), 65, 650),
        np.clip(rng.lognormal(mean=4.48, sigma=0.30, size=n_samples), 38, 220),
    )

    dark_urine = rng.binomial(1, np.where(y == 1, 0.64, 0.14), n_samples)
    fatigue = rng.binomial(1, np.where(y == 1, 0.72, 0.29), n_samples)
    other_symptoms = rng.poisson(np.where(y == 1, 1.7, 0.45), n_samples)
    symptom_count = np.clip(dark_urine + fatigue + other_symptoms, 0, 7)

    # Simulated scleral chromatic index (CIELAB b*-like) with realistic lighting & device noise
    lighting_shift = np.select(
        [
            lighting_condition == "Natural daylight",
            lighting_condition == "Cool white LED",
            lighting_condition == "Warm incandescent",
            lighting_condition == "Dim indoor",
        ],
        [0.0, -2.1, 4.8, 1.4],
    )
    lighting_noise = np.select(
        [
            lighting_condition == "Natural daylight",
            lighting_condition == "Cool white LED",
            lighting_condition == "Warm incandescent",
            lighting_condition == "Dim indoor",
        ],
        [2.2, 2.7, 3.8, 4.6],
    )
    scleral_b_star = (
        6.5
        + 2.35 * np.log1p(total_bili) * 2.2
        + lighting_shift
        + rng.normal(0, lighting_noise, n_samples)
    )
    # Small subtle residual bias to realistically test fairness audit (never hide disparity!)
    tone_bias = np.select(
        [
            skin_tone_group == "Fitzpatrick I–II",
            skin_tone_group == "Fitzpatrick III–IV",
            skin_tone_group == "Fitzpatrick V–VI",
        ],
        [0.0, 0.4, 0.85],
    )
    scleral_b_star = np.clip(scleral_b_star + tone_bias, -2.0, 35.0)

    # Realistic 6–14% missingness on lab panels & camera observations
    for arr, p_miss in [
        (total_bili, 0.08),
        (direct_bili, 0.14),
        (alt, 0.11),
        (ast, 0.11),
        (alp, 0.16),
        (scleral_b_star, 0.12),
    ]:
        mask = rng.random(n_samples) < p_miss
        arr[mask] = np.nan

    # Realistic label uncertainty / borderline disagreement (~4%)
    flip = rng.random(n_samples) < 0.04
    y_noisy = np.where(flip, 1 - y, y)

    df = pd.DataFrame({
        "patient_id": patient_ids,
        "total_bilirubin": np.round(total_bili, 2),
        "direct_bilirubin": np.round(direct_bili, 2),
        "alt": np.round(alt, 1),
        "ast": np.round(ast, 1),
        "alp": np.round(alp, 1),
        "symptom_count": symptom_count.astype(float),
        "dark_urine": dark_urine.astype(float),
        "fatigue": fatigue.astype(float),
        "scleral_b_star_index": np.round(scleral_b_star, 2),
        "age_years": np.round(age_years, 1),
        "prior_liver_history": prior_liver_history.astype(float),
        "skin_tone_group": skin_tone_group,
        "lighting_condition": lighting_condition,
        "target": y_noisy.astype(int),
    })
    return df


def compute_metrics(y_true: np.ndarray, y_prob: np.ndarray, threshold: float = 0.5) -> dict:
    y_pred = (y_prob >= threshold).astype(int)
    cm = confusion_matrix(y_true, y_pred, labels=[0, 1])
    tn, fp, fn, tp = [int(v) for v in cm.ravel()]
    sensitivity = tp / max(tp + fn, 1)
    specificity = tn / max(tn + fp, 1)
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall_sensitivity": round(float(sensitivity), 4),
        "specificity": round(float(specificity), 4),
        "f1_score": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_prob)), 4),
        "brier_score": round(float(brier_score_loss(y_true, y_prob)), 4),
        "confusion_matrix": {"tn": tn, "fp": fp, "fn": fn, "tp": tp},
    }


def main() -> None:
    df = generate_synthetic_adult_cohort(n_samples=2400, seed=42)

    # Strictly patient-level stratified split (70 / 15 / 15)
    idx_all = np.arange(len(df))
    idx_train, idx_temp = train_test_split(idx_all, test_size=0.30, stratify=df["target"], random_state=42)
    idx_val, idx_test = train_test_split(idx_temp, test_size=0.50, stratify=df.loc[idx_temp, "target"], random_state=42)

    X_train = df.loc[idx_train, FEATURE_COLUMNS]
    y_train = df.loc[idx_train, "target"].to_numpy()
    X_val = df.loc[idx_val, FEATURE_COLUMNS]
    y_val = df.loc[idx_val, "target"].to_numpy()
    X_test = df.loc[idx_test, FEATURE_COLUMNS]
    y_test = df.loc[idx_test, "target"].to_numpy()

    candidates = {
        "Logistic Regression": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(max_iter=1000, C=1.0, random_state=42)),
        ]),
        "Decision Tree": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", DecisionTreeClassifier(max_depth=5, min_samples_leaf=18, random_state=42)),
        ]),
        "Random Forest": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", RandomForestClassifier(n_estimators=220, max_depth=8, min_samples_leaf=8, random_state=42)),
        ]),
        "Gradient Boosting (XGBoost-family)": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", GradientBoostingClassifier(n_estimators=140, learning_rate=0.06, max_depth=3, random_state=42)),
        ]),
    }

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    model_results: list[dict] = []
    fitted_models: dict[str, Pipeline] = {}

    for name, pipe in candidates.items():
        cv_auc = cross_val_score(pipe, X_train, y_train, cv=cv, scoring="roc_auc")
        pipe.fit(X_train, y_train)
        val_prob = pipe.predict_proba(X_val)[:, 1]
        test_prob = pipe.predict_proba(X_test)[:, 1]
        val_metrics = compute_metrics(y_val, val_prob)
        test_metrics = compute_metrics(y_test, test_prob)
        fitted_models[name] = pipe
        model_results.append({
            "model_name": name,
            "cv_roc_auc_mean": round(float(cv_auc.mean()), 4),
            "cv_roc_auc_std": round(float(cv_auc.std()), 4),
            "val_metrics": val_metrics,
            "test_metrics": test_metrics,
        })

    # Select best model on validation ROC-AUC (never tune/select on test set!)
    best_entry = max(model_results, key=lambda r: r["val_metrics"]["roc_auc"])
    best_name = best_entry["model_name"]
    best_model = fitted_models[best_name]
    test_prob = best_model.predict_proba(X_test)[:, 1]

    # ROC curve points (subsampled cleanly for charting)
    fpr, tpr, _ = roc_curve(y_test, test_prob)
    step = max(1, len(fpr) // 24)
    roc_points = [{"fpr": round(float(fpr[i]), 3), "tpr": round(float(tpr[i]), 3)} for i in range(0, len(fpr), step)]
    if roc_points[-1]["fpr"] != 1.0:
        roc_points.append({"fpr": 1.0, "tpr": 1.0})

    # Calibration curve (reliability diagram)
    prob_true, prob_pred = calibration_curve(y_test, test_prob, n_bins=8, strategy="uniform")
    calibration_points = [
        {"mean_predicted": round(float(p), 3), "observed_positive": round(float(t), 3)}
        for p, t in zip(prob_pred, prob_true)
    ]

    # Global background means & medians for exact Shapley-style local explanations
    background_medians = {col: float(X_train[col].median()) for col in FEATURE_COLUMNS}
    background_means = {col: float(X_train[col].fillna(X_train[col].median()).mean()) for col in FEATURE_COLUMNS}

    # Global permutation-free feature importance from best model (if available)
    clf_step = best_model.named_steps["clf"]
    if hasattr(clf_step, "feature_importances_"):
        raw_imp = clf_step.feature_importances_
    elif hasattr(clf_step, "coef_"):
        raw_imp = np.abs(clf_step.coef_[0])
    else:
        raw_imp = np.ones(len(FEATURE_COLUMNS))
    norm_imp = raw_imp / max(float(raw_imp.sum()), 1e-8)
    global_importances = sorted(
        [{"feature": col, "importance": round(float(val), 4)} for col, val in zip(FEATURE_COLUMNS, norm_imp)],
        key=lambda d: d["importance"],
        reverse=True,
    )

    # Research Experiment C: Fairness across simulated Fitzpatrick pigmentation groups
    test_df = df.loc[idx_test].copy()
    test_df["prob"] = test_prob
    fairness_by_tone = []
    for tone in ["Fitzpatrick I–II", "Fitzpatrick III–IV", "Fitzpatrick V–VI"]:
        sub = test_df[test_df["skin_tone_group"] == tone]
        m = compute_metrics(sub["target"].to_numpy(), sub["prob"].to_numpy())
        fairness_by_tone.append({"group": tone, "n": int(len(sub)), **m})

    # Research Experiment B: Lighting robustness across ambient conditions
    lighting_robustness = []
    for light in ["Natural daylight", "Cool white LED", "Warm incandescent", "Dim indoor"]:
        sub = test_df[test_df["lighting_condition"] == light]
        m = compute_metrics(sub["target"].to_numpy(), sub["prob"].to_numpy())
        lighting_robustness.append({"condition": light, "n": int(len(sub)), **m})

    # Research Experiment F: Missing-data stress test (progressively masking lab markers on test set)
    missingness_stress = []
    scenarios = [
        ("Full available profile + labs + camera", []),
        ("Camera missing only", ["scleral_b_star_index"]),
        ("Liver enzymes missing (ALT/AST/ALP)", ["alt", "ast", "alp"]),
        ("All labs missing (symptoms + camera only)", ["total_bilirubin", "direct_bilirubin", "alt", "ast", "alp"]),
        ("All labs + camera missing (symptoms + history only)", ["total_bilirubin", "direct_bilirubin", "alt", "ast", "alp", "scleral_b_star_index"]),
    ]
    for label, drop_cols in scenarios:
        X_mod = X_test.copy()
        for c in drop_cols:
            X_mod[c] = np.nan
        p_mod = best_model.predict_proba(X_mod)[:, 1]
        m = compute_metrics(y_test, p_mod)
        missingness_stress.append({"scenario": label, "masked_features": drop_cols, **m})

    # Research Experiment D: Cross-device camera shift simulation (gain/offset on chromatic index)
    device_consistency = []
    for dev_name, offset, gain, noise_sd in [
        ("Reference Neutral Camera", 0.0, 1.0, 0.0),
        ("Warm-Tuned Smartphone A", 3.2, 1.08, 1.2),
        ("Cool-Tuned Budget Phone B", -2.4, 0.94, 1.6),
        ("Compressed Webcam C", 1.1, 0.88, 2.5),
    ]:
        rng_d = np.random.default_rng(101)
        X_dev = X_test.copy()
        obs = X_dev["scleral_b_star_index"]
        X_dev["scleral_b_star_index"] = np.where(
            obs.notna(),
            np.clip(obs * gain + offset + rng_d.normal(0, noise_sd, len(obs)), -2, 35),
            np.nan,
        )
        p_dev = best_model.predict_proba(X_dev)[:, 1]
        delta_mae = float(np.mean(np.abs(p_dev - test_prob)))
        m = compute_metrics(y_test, p_dev)
        device_consistency.append({"device": dev_name, "mean_score_shift": round(delta_mae, 4), **m})

    # Research Experiment A: Multi-region ablation (camera-only vs symptoms vs labs vs multimodal)
    ablation = []
    for name, keep in [
        ("Camera chromatic index only", ["scleral_b_star_index"]),
        ("Symptoms + history only", ["symptom_count", "dark_urine", "fatigue", "age_years", "prior_liver_history"]),
        ("Laboratory panel only", ["total_bilirubin", "direct_bilirubin", "alt", "ast", "alp"]),
        ("Multimodal (labs + symptoms + camera)", FEATURE_COLUMNS),
    ]:
        X_ab = X_test.copy()
        for c in FEATURE_COLUMNS:
            if c not in keep:
                X_ab[c] = np.nan
        p_ab = best_model.predict_proba(X_ab)[:, 1]
        ablation.append({"modality": name, **compute_metrics(y_test, p_ab)})

    # Save artifacts
    bundle = {
        "model_name": best_name,
        "pipeline": best_model,
        "feature_columns": FEATURE_COLUMNS,
        "background_medians": background_medians,
        "background_means": background_means,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset_id": "jauvi_synthetic_adult_benchmark_v1",
        "validation_status": "experimental_synthetic_benchmark",
    }
    joblib.dump(bundle, ARTIFACTS_DIR / "adult_model_bundle.joblib")

    report = {
        "dataset_id": "jauvi_synthetic_adult_benchmark_v1",
        "is_clinical_validation": False,
        "disclaimer": (
            "All metrics below were computed reproducibly on a SYNTHETIC ADULT BENCHMARK dataset "
            "generated by backend/ml/train_models.py. They verify engineering integrity and pipeline "
            "behavior only and MUST NOT be presented as clinical sensitivity, specificity, or diagnostic accuracy."
        ),
        "trained_at": bundle["trained_at"],
        "split_summary": {
            "total_patients": int(len(df)),
            "train_patients": int(len(idx_train)),
            "validation_patients": int(len(idx_val)),
            "test_patients": int(len(idx_test)),
            "positive_prevalence_test": round(float(y_test.mean()), 4),
            "patient_level_leakage_free": True,
        },
        "selected_model": best_name,
        "model_comparison": model_results,
        "roc_curve": roc_points,
        "calibration_curve": calibration_points,
        "global_feature_importance": global_importances,
        "experiments": {
            "multimodal_ablation": ablation,
            "lighting_robustness": lighting_robustness,
            "skin_pigmentation_fairness": fairness_by_tone,
            "cross_device_consistency": device_consistency,
            "missing_data_stress_test": missingness_stress,
        },
    }
    (ARTIFACTS_DIR / "evaluation_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")

    print(f"Trained & evaluated 4 models on synthetic benchmark. Selected (val ROC-AUC): {best_name}")
    for row in model_results:
        tm = row["test_metrics"]
        print(
            f"  - {row['model_name']}: Test Acc={tm['accuracy']:.3f}, Prec={tm['precision']:.3f}, "
            f"Sens={tm['recall_sensitivity']:.3f}, Spec={tm['specificity']:.3f}, "
            f"F1={tm['f1_score']:.3f}, ROC-AUC={tm['roc_auc']:.3f}, Brier={tm['brier_score']:.3f}"
        )


if __name__ == "__main__":
    sys.exit(main() or 0)
