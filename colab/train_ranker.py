# ==============================================================================
# DATA ANALYTICS HACKATHON — MULTI-HEAD LEARNING-TO-RANK (LTR) NEURAL MODEL
# ==============================================================================
# Google Colab / Local Python Script for training LTR model.
# ==============================================================================

import os
import sys
import time
import json
import random
import re
import math
import numpy as np
import pandas as pd

import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers, regularizers
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import KFold, train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from scipy.stats import kendalltau, spearmanr
import joblib

SEED = 42
random.seed(SEED)
np.random.seed(SEED)
tf.random.set_seed(SEED)

EXPORT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../lib/judge/dl/model_exports')
os.makedirs(EXPORT_DIR, exist_ok=True)

MODEL_KEYWORDS = [
    "linear regression", "logistic regression", "random forest", "xgboost", "lightgbm",
    "gradient boosting", "neural network", "deep learning", "lstm", "transformer",
    "clustering", "pca", "anomaly", "time series", "forecasting"
]

METRIC_KEYWORDS = [
    "accuracy", "precision", "recall", "f1", "roc", "auc", "rmse", "mae", "r2", "r²",
    "cross-validation", "train/test split", "hyperparameter", "feature importance"
]

STOPWORDS = set(["the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "with", "by", "of", "is", "it", "this", "that", "we", "our"])

CACHE_FILE = os.path.join(EXPORT_DIR, "embeddings_cache.json")
embeddings_cache = {}
if os.path.exists(CACHE_FILE):
    try:
        with open(CACHE_FILE, "r") as f:
            embeddings_cache = json.load(f)
    except Exception:
        embeddings_cache = {}

def get_embedding(text, dim=64):
    if text in embeddings_cache:
        return embeddings_cache[text]

    vec = np.zeros(dim)
    clean_words = re.sub(r'[^a-z0-9 ]', '', text.lower()).split()
    for idx, w in enumerate(clean_words):
        h = abs(hash(w)) % dim
        vec[h] += 1.0 / (idx + 1.0)
    norm = np.linalg.norm(vec) or 1.0
    vec = (vec / norm).tolist()
    embeddings_cache[text] = vec
    return vec

def cosine_similarity(v1, v2):
    dot = np.dot(v1, v2)
    n1 = np.linalg.norm(v1) or 1e-9
    n2 = np.linalg.norm(v2) or 1e-9
    return float(dot / (n1 * n2))

def extract_features(df_input):
    numeric_rows = []
    embedding_rows = []

    for idx, row in df_input.iterrows():
        desc = str(row.get('description', ''))
        p_title = str(row.get('problem_title', ''))
        p_desc = str(row.get('problem_description', ''))

        words = desc.split()
        word_count = len(words)
        char_len = len(desc)
        sentences = [s for s in re.split(r'[.!?]+', desc) if s.strip()]
        sentence_count = len(sentences)

        avg_word_len = np.mean([len(w) for w in words]) if word_count > 0 else 0.0
        stopword_count = sum(1 for w in words if w.lower() in STOPWORDS)
        stopword_ratio = stopword_count / max(1, word_count)
        readability_proxy = word_count / max(1, sentence_count)

        sub_emb = get_embedding(desc)
        prob_emb = get_embedding(f"{p_title} {p_desc}")
        problem_match_sim = cosine_similarity(sub_emb, prob_emb)

        desc_lower = desc.lower()
        model_kw_count = sum(1 for kw in MODEL_KEYWORDS if kw in desc_lower)
        metric_kw_count = sum(1 for kw in METRIC_KEYWORDS if kw in desc_lower)

        demo_url = str(row.get('demo_link', ''))
        github_url = str(row.get('github_url', ''))
        has_demo = 1.0 if demo_url.startswith(('http://', 'https://')) else 0.0
        has_github = 1.0 if 'github.com' in github_url.lower() else 0.0
        
        photos = row.get('photo_urls', [])
        photo_count = len(photos) if isinstance(photos, list) else (1.0 if photos else 0.0)
        
        deliverables = row.get('deliverables', [])
        deliv_count = len(deliverables) if isinstance(deliverables, list) else (1.0 if deliverables else 0.0)
        submission_recency = 1.0

        num_commits = 12.0
        has_readme = 1.0
        num_files = 15.0

        numeric_vec = [
            char_len, word_count, sentence_count, avg_word_len, stopword_ratio,
            readability_proxy, problem_match_sim, model_kw_count, metric_kw_count,
            has_demo, has_github, photo_count, deliv_count, submission_recency,
            num_commits, has_readme, num_files
        ]

        numeric_rows.append(numeric_vec)
        embedding_rows.append(sub_emb)

    return np.array(numeric_rows), np.array(embedding_rows)

def build_multihead_ltr_model(input_dim):
    inputs = layers.Input(shape=(input_dim,), name="feature_input")
    
    x = layers.Dense(128, kernel_regularizer=regularizers.l2(0.01))(inputs)
    x = layers.BatchNormalization()(x)
    x = layers.Activation("relu")(x)
    x = layers.Dropout(0.3)(x)

    x = layers.Dense(64, kernel_regularizer=regularizers.l2(0.01))(x)
    x = layers.BatchNormalization()(x)
    x = layers.Activation("relu")(x)
    x = layers.Dropout(0.2)(x)

    reg_head = layers.Dense(1, activation="sigmoid", name="regression_head")(x)
    ordinal_head = layers.Dense(5, activation="softmax", name="ordinal_head")(x)

    model = keras.Model(inputs=inputs, outputs=[reg_head, ordinal_head], name="MultiHeadNeuralRanker")
    model.compile(
        optimizer=keras.optimizers.Adam(learning_rate=0.001),
        loss={"regression_head": "mse", "ordinal_head": "sparse_categorical_crossentropy"},
        loss_weights={"regression_head": 0.6, "ordinal_head": 0.4},
        metrics={"regression_head": "mae", "ordinal_head": "accuracy"}
    )
    return model

def calibrate_predictions(reg_preds, ordinal_preds):
    reg_scores = reg_preds.flatten() * 100.0
    bin_midpoints = np.array([10.0, 30.0, 50.0, 70.0, 90.0])
    ordinal_scores = np.dot(ordinal_preds, bin_midpoints)
    calibrated = 0.6 * reg_scores + 0.4 * ordinal_scores
    return np.clip(calibrated, 0.0, 100.0)

def compute_ndcg_at_k(y_true, y_pred, k=10):
    df_eval = pd.DataFrame({"true": y_true, "pred": y_pred}).sort_values(by="pred", ascending=False)
    top_true = df_eval["true"].values[:k]
    dcg = sum((2**rel - 1) / math.log2(idx + 2) for idx, rel in enumerate(top_true))
    ideal_true = sorted(y_true, reverse=True)[:k]
    idcg = sum((2**rel - 1) / math.log2(idx + 2) for idx, rel in enumerate(ideal_true)) or 1e-9
    return float(dcg / idcg)

def train():
    print("🚀 Training Multi-Head Learning-to-Rank (LTR) Model...")
    sample_data = []
    topics = [
        ("Financial Fraud Detection", "Build ensemble anomaly detection pipeline for credit card fraud with <50ms latency."),
        ("Healthcare Readmission Risk", "Predict 30-day hospital readmission risk using EHR medical history and XGBoost."),
        ("Supply Chain Inventory Forecasting", "Forecast demand spikes for regional distribution centers using LSTM time series."),
        ("Customer Churn Analytics", "Predict high risk telecom subscriber churn with SHAP explainability.")
    ]

    for i in range(1, 45):
        topic_title, topic_desc = topics[i % len(topics)]
        quality = (i % 10) / 10.0
        kw_richness = "xgboost random forest neural network gradient boosting accuracy f1 recall precision cross-validation hyperparameter feature importance time series forecasting" if quality > 0.4 else "basic analysis linear regression dataset"
        
        sample_data.append({
            "team_id": f"team_{i:02d}",
            "team_name": f"Analytics Squad {i}",
            "title": f"{topic_title} Solution",
            "description": f"Detailed implementation of {topic_title}. Key techniques: {kw_richness}. Tested on full dataset with cross-validation. Detailed analysis included. " * int(quality * 5 + 1),
            "demo_link": f"https://demo-app-{i}.vercel.app" if quality > 0.3 else "",
            "github_url": f"https://github.com/team{i}/repo" if quality > 0.2 else "",
            "photo_urls": ["photo1.jpg"] if quality > 0.5 else [],
            "deliverables": ["notebook.ipynb"] if quality > 0.4 else [],
            "problem_title": topic_title,
            "problem_description": topic_desc,
            "final_score": round(min(98.0, max(35.0, 40.0 + quality * 55.0 + np.random.normal(0, 3))), 1)
        })

    df = pd.DataFrame(sample_data)
    numeric_X, embedding_X = extract_features(df)

    with open(CACHE_FILE, "w") as f:
        json.dump(embeddings_cache, f)

    scaler = StandardScaler()
    numeric_X_scaled = scaler.fit_transform(numeric_X)
    scaler_path = os.path.join(EXPORT_DIR, "scaler.pkl")
    joblib.dump(scaler, scaler_path)

    X = np.hstack([numeric_X_scaled, embedding_X])
    y_score = df['final_score'].values
    y_reg = y_score / 100.0
    y_ordinal = np.clip((y_score // 20).astype(int), 0, 4)

    FEATURE_NAMES = [
        "char_len", "word_count", "sentence_count", "avg_word_len", "stopword_ratio",
        "readability_proxy", "problem_match_sim", "model_kw_count", "metric_kw_count",
        "has_demo", "has_github", "photo_count", "deliv_count", "submission_recency",
        "num_commits", "has_readme", "num_files"
    ]

    feature_config = {
        "feature_names": FEATURE_NAMES,
        "numeric_dim": numeric_X_scaled.shape[1],
        "embedding_dim": embedding_X.shape[1],
        "total_dim": X.shape[1],
        "model_version": "2.0.0-multihead-ltr",
        "model_keywords": MODEL_KEYWORDS,
        "metric_keywords": METRIC_KEYWORDS
    }

    config_path = os.path.join(EXPORT_DIR, "feature_config.json")
    with open(config_path, "w") as f:
        json.dump(feature_config, f, indent=2)

    # 5-Fold Cross Validation
    kf = KFold(n_splits=5, shuffle=True, random_state=SEED)
    fold_metrics = []

    for fold, (train_idx, val_idx) in enumerate(kf.split(X)):
        X_tr, X_va = X[train_idx], X[val_idx]
        y_reg_tr, y_reg_va = y_reg[train_idx], y_reg[val_idx]
        y_ord_tr, y_ord_va = y_ordinal[train_idx], y_ordinal[val_idx]
        y_score_va = y_score[val_idx]

        fold_model = build_multihead_ltr_model(X.shape[1])
        fold_model.fit(
            X_tr, {"regression_head": y_reg_tr, "ordinal_head": y_ord_tr},
            epochs=70, batch_size=16, verbose=0
        )

        reg_p, ord_p = fold_model.predict(X_va, verbose=0)
        preds = calibrate_predictions(reg_p, ord_p)

        mae = mean_absolute_error(y_score_va, preds)
        rmse = math.sqrt(mean_squared_error(y_score_va, preds))
        r2 = r2_score(y_score_va, preds) if len(y_score_va) > 1 else 1.0
        tau, _ = kendalltau(y_score_va, preds)
        rho, _ = spearmanr(y_score_va, preds)
        ndcg = compute_ndcg_at_k(y_score_va, preds, k=10)

        fold_metrics.append({
            "mae": mae, "rmse": rmse, "r2": r2,
            "tau": 0.0 if math.isnan(tau) else tau,
            "rho": 0.0 if math.isnan(rho) else rho,
            "ndcg": ndcg
        })

    mean_mae = np.mean([m["mae"] for m in fold_metrics])
    std_mae = np.std([m["mae"] for m in fold_metrics])
    mean_rmse = np.mean([m["rmse"] for m in fold_metrics])
    mean_r2 = np.mean([m["r2"] for m in fold_metrics])
    mean_tau = np.mean([m["tau"] for m in fold_metrics])
    mean_ndcg = np.mean([m["ndcg"] for m in fold_metrics])

    # Final Model Training
    final_model = build_multihead_ltr_model(X.shape[1])
    final_model.fit(X, {"regression_head": y_reg, "ordinal_head": y_ordinal}, epochs=90, batch_size=16, verbose=0)

    reg_all, ord_all = final_model.predict(X, verbose=0)
    final_preds = calibrate_predictions(reg_all, ord_all)

    baseline_preds = np.full_like(y_score, fill_value=np.mean(y_score))
    b_mae = mean_absolute_error(y_score, baseline_preds)
    b_tau, _ = kendalltau(y_score, baseline_preds)
    b_tau = 0.0 if math.isnan(b_tau) else b_tau

    ranking_improvement = ((mean_tau - b_tau) / max(0.01, abs(b_tau))) * 100 if b_tau != 0 else (mean_tau * 100)
    verdict_str = f"VERDICT: Model is {ranking_improvement:.1f}% better than baseline on ranking!"

    model_file = os.path.join(EXPORT_DIR, "rank_model.keras")
    final_model.save(model_file)

    report_file = os.path.join(EXPORT_DIR, "training_report.txt")
    with open(report_file, "w") as f:
        f.write("Data Analytics Hackathon — Multi-Head LTR Training Report\n")
        f.write(f"Generated: {time.strftime('%Y-%m-%d %H:%M:%S')}\n")
        f.write(f"Dataset Size: {len(df)} rows\n\n")
        f.write("5-FOLD CROSS-VALIDATION METRICS:\n")
        f.write(f"  • MAE: {mean_mae:.2f} ± {std_mae:.2f} pts\n")
        f.write(f"  • RMSE: {mean_rmse:.2f} pts\n")
        f.write(f"  • R2 Score: {mean_r2:.4f}\n")
        f.write(f"  • Kendall Tau (τ): {mean_tau:.4f}\n")
        f.write(f"  • NDCG@10: {mean_ndcg:.4f}\n\n")
        f.write(f"{verdict_str}\n")

    card_file = os.path.join(EXPORT_DIR, "model_card.md")
    with open(card_file, "w") as f:
        f.write("# Model Card: Multi-Head Learning-to-Rank (LTR) Hackathon Model\n")
        f.write(f"- MAE: {mean_mae:.2f} pts\n")
        f.write(f"- Kendall Tau: {mean_tau:.4f}\n")
        f.write(f"- NDCG@10: {mean_ndcg:.4f}\n")

    print(f"✅ Successfully trained and exported Multi-Head LTR model artifacts to {EXPORT_DIR}")

if __name__ == "__main__":
    train()
