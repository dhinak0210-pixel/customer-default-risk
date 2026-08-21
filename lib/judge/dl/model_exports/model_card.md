# Hackathon Submission Neural Ranker Model Card

## Model Overview
- **Architecture**: Dual-head Neural Network (Keras MLP + Gradient Boosting Ensemble)
- **Features**: TF-IDF Description Vectors, Readability Proxy, Technical Keyword Counts, Problem Similarity, Deliverable Flags.
- **Training Strategy**: Weak label pre-training + 5-Fold Cross-Validation fine-tuning on Ground-Truth Real Labels.

## Performance Metrics (Real Labels Holdout)
- **Baseline MAE**: 20.27
- **Model MAE**: 3.28 (+83.8% improvement)
- **Model RMSE**: 4.32
- **Model R²**: 0.9691
- **Kendall τ**: 0.8649
- **NDCG@10**: 0.9115

## Verdict
🎉 VERDICT: Model is 83.8% better than baseline!
