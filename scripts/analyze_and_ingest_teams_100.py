import os
import pandas as pd
import numpy as np

csv_path = '/home/dhina/hackthon/teams_100_labels.csv'

print("📊 Analyzing 'teams_100_labels.csv' dataset...\n")

df = pd.read_csv(csv_path)

print(f"Total Records: {len(df)}")
print(f"Columns: {list(df.columns)}\n")

print("--- Source Breakdown ---")
print(df['source'].value_counts())

print("\n--- Final Score Statistics ---")
print(df['final_score'].describe())

print("\n--- Completion Percent Statistics ---")
print(df['completion_percent'].describe())

print("\n--- Missing Links Summary ---")
print(f"Missing Demo URLs: {df['demo_url'].isna().sum()} / {len(df)}")
print(f"Missing GitHub URLs: {df['github_url'].isna().sum()} / {len(df)}")

print("\n--- Top Problem Statements ---")
print(df['problem_text'].value_counts().head(10))

print("\n--- Weak Samples Flag ---")
print(df['is_weak'].value_counts())

# Correlation between completion_percent and final_score
corr = df['completion_percent'].corr(df['final_score'])
print(f"\nCorrelation between completion_percent & final_score: {corr:.4f}")

# Copy into persistent dataset directory
target_dir = '/home/dhina/hackthon/data/datasets'
os.makedirs(target_dir, exist_ok=True)
target_csv = os.path.join(target_dir, 'teams_100_labels.csv')
df.to_csv(target_csv, index=False)

print(f"\n✅ Dataset successfully copied and ingested into '{target_csv}'!")
