# ==============================================================================
# DATA ANALYTICS HACKATHON — MULTI-HEAD LEARNING-TO-RANK (LTR) NEURAL MODEL
# ==============================================================================
# Local PyTorch/Keras Entry Point for Learning-to-Rank Model Training.
# ==============================================================================

import os
import sys

# Import core training routine from train_colab
from train_colab import train, extract_features, predict_rank_batch

if __name__ == "__main__":
    train()
