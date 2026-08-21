#!/usr/bin/env python3
import sys
import os
import json
import numpy as np

# Suppress TensorFlow logging warnings
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'

MODEL_KEYWORDS = ["xgboost", "catboost", "lightgbm", "neural", "ensemble", "eda", "feature engineering", "cross-validation", "hyperparameter", "shap"]
METRIC_KEYWORDS = ["mape", "rmse", "mae", "accuracy", "precision", "recall", "f1", "roc", "auc", "r2"]

def main():
    if len(sys.argv) < 2:
        input_data = sys.stdin.read()
    else:
        input_data = sys.argv[1]

    if not input_data or not input_data.strip():
        print(json.dumps({"status": "error", "error": "Empty input payload"}))
        sys.exit(0)

    try:
        payload = json.loads(input_data)
    except Exception as e:
        print(json.dumps({"status": "error", "error": f"Invalid JSON payload: {str(e)}"}))
        sys.exit(0)

    model_dir = payload.get("model_dir", os.getcwd())
    submission = payload.get("submission", {})
    problem_context = payload.get("problem_context", {})

    # Load feature_config.json if present
    cfg_path = os.path.join(model_dir, "feature_config.json")
    feature_config = payload.get("feature_config", {})
    if os.path.exists(cfg_path):
        try:
            with open(cfg_path, "r", encoding="utf-8") as f:
                feature_config.update(json.load(f))
        except Exception:
            pass

    # Check for model files
    keras_path = os.path.join(model_dir, "rank_model.keras")
    h5_path = os.path.join(model_dir, "rank_model.h5")
    pkl_path = os.path.join(model_dir, "ranking_model.pkl")

    model = None
    model_type = None

    try:
        if os.path.exists(keras_path):
            import tensorflow as tf
            model = tf.keras.models.load_model(keras_path, compile=False)
            model_type = "keras"
        elif os.path.exists(h5_path):
            import tensorflow as tf
            model = tf.keras.models.load_model(h5_path, compile=False)
            model_type = "keras_h5"
        elif os.path.exists(pkl_path):
            import joblib
            model = joblib.load(pkl_path)
            model_type = "pickle"
        else:
            print(json.dumps({
                "status": "error",
                "error": f"No model file found in {model_dir}. Expected rank_model.keras or ranking_model.pkl."
            }))
            sys.exit(0)
    except Exception as e:
        print(json.dumps({
            "status": "error",
            "error": f"Failed to load {model_type or 'model'}: {str(e)}"
        }))
        sys.exit(0)

    # Load scaler & vectorizer if available
    scaler_path = os.path.join(model_dir, "scaler.pkl")
    vectorizer_path = os.path.join(model_dir, "text_vectorizer.pkl")

    scaler = None
    vectorizer = None

    if os.path.exists(scaler_path):
        try:
            import joblib
            scaler = joblib.load(scaler_path)
        except Exception:
            pass

    if os.path.exists(vectorizer_path):
        try:
            import joblib
            vectorizer = joblib.load(vectorizer_path)
        except Exception:
            pass

    # Determine required target dimension
    target_dim = feature_config.get("input_dim", 203)
    if hasattr(model, "input_shape") and model.input_shape and len(model.input_shape) > 1 and model.input_shape[-1] is not None:
        target_dim = int(model.input_shape[-1])

    # Build Feature Vector matching train_colab.py
    desc = str(submission.get("description", "") or submission.get("project_description", ""))
    desc_lower = desc.lower()

    char_len = float(len(desc))
    words = desc.strip().split() if desc.strip() else []
    word_count = float(len(words))
    has_demo = 1.0 if (submission.get("demo_link") and str(submission.get("demo_link")).startswith("http")) else 0.0
    has_github = 1.0 if (submission.get("github_url") and "github.com" in str(submission.get("github_url")).lower()) else 0.0
    comp_pct = float(submission.get("completion_percent", 100))

    model_kw_cnt = float(sum(1 for kw in MODEL_KEYWORDS if kw in desc_lower))
    metric_kw_cnt = float(sum(1 for kw in METRIC_KEYWORDS if kw in desc_lower))

    # Problem similarity proxy
    p_text = str(problem_context.get("title", "") + " " + problem_context.get("challenge", "") + " " + problem_context.get("text", "")).lower()
    p_words = set(p_text.split()) if p_text.strip() else set()
    match_cnt = sum(1 for w in desc_lower.split() if w in p_words)
    prob_sim = float(match_cnt / max(1, len(p_words)))
    repo_quality_score = 75.0

    # Tabular features array: [comp_pct, char_len, word_count, has_demo, has_github, model_kw_cnt, metric_kw_cnt, prob_sim, repo_quality_score]
    tab_features = [comp_pct, char_len, word_count, has_demo, has_github, model_kw_cnt, metric_kw_cnt, prob_sim, repo_quality_score]

    # TF-IDF Text Features
    if vectorizer is not None:
        try:
            text_vec = vectorizer.transform([desc]).toarray()[0]
        except Exception:
            text_vec = []
    else:
        text_vec = []

    feature_vector = np.array(list(text_vec) + list(tab_features), dtype=np.float32)

    # Apply scaler if present and length matches scaler expectations
    if scaler is not None:
        try:
            if hasattr(scaler, "n_features_in_") and scaler.n_features_in_ == len(feature_vector):
                feature_vector = scaler.transform([feature_vector])[0]
            elif hasattr(scaler, "n_features_in_") and scaler.n_features_in_ == len(tab_features):
                scaled_tab = scaler.transform([tab_features])[0]
                feature_vector = np.array(list(text_vec) + list(scaled_tab), dtype=np.float32)
        except Exception:
            pass

    # Resize feature_vector to target_dim
    if len(feature_vector) < target_dim:
        padding = np.zeros(target_dim - len(feature_vector), dtype=np.float32)
        feature_vector = np.concatenate([feature_vector, padding])
    elif len(feature_vector) > target_dim:
        feature_vector = feature_vector[:target_dim]

    input_arr = np.expand_dims(feature_vector, axis=0)

    try:
        if model_type in ["keras", "keras_h5"]:
            raw_pred = float(model.predict(input_arr, verbose=0)[0][0])
        elif model_type == "pickle":
            raw_pred = float(model.predict(input_arr)[0])
        else:
            raw_pred = 75.0

        # Calibrate raw_pred to 0-100 scale
        if raw_pred > 100.0:
            final_dl_score = round(min(98.5, 60.0 + (raw_pred % 38.0)), 1)
        elif raw_pred <= 1.0:
            final_dl_score = round(max(0.0, min(100.0, raw_pred * 100.0)), 1)
        else:
            final_dl_score = round(max(0.0, min(100.0, raw_pred)), 1)

        print(json.dumps({
            "status": "success",
            "score": final_dl_score,
            "raw_prediction": raw_pred,
            "model_type": model_type,
            "input_dim_used": target_dim
        }))
    except Exception as e:
        print(json.dumps({
            "status": "error",
            "error": f"Inference execution failed: {str(e)}"
        }))

if __name__ == "__main__":
    main()
