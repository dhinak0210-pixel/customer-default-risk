-- ============================================================
-- SEED SCRIPT: 20 Exclusive Data Analytics Problem Statements (Capacity: 4 Teams Each = 80 Slots)
-- Run this block in your Supabase SQL Editor.
-- ============================================================

-- 1. Ensure Admin User in public.teams
INSERT INTO public.teams (id, team_name, leader_name, leader_email, is_admin, submission_status)
VALUES ('00000000-0000-0000-0000-000000000001', 'Hackathon Admin', 'Platform Administrator', 'dhina7250@gmail.com', true, 'none')
ON CONFLICT (id) 
DO UPDATE SET is_admin = true, leader_email = 'dhina7250@gmail.com';

-- 2. Clear & Insert 20 Exact Problem Statements
TRUNCATE TABLE public.problem_statements CASCADE;

INSERT INTO public.problem_statements (id, title, category, description, dataset_link, status) VALUES

('ps_1', 'PS-01: Customer Default Risk Ranking & Mitigation', 'FinTech & Risk', '🎯 Mission Brief: A bank is seeing rising delinquencies and wants to ﬂag at-risk customers before the due

⚔️ Challenge: date, not after.

📂 Dataset: Build a classiﬁer that predicts next-month default and ranks customers into Low/

📦 Key Deliverables: UCI "Default of Credit Card Clients."

🛠 Recommended Stack: Trained model, riskMedium/High risk tiers.

🏅 Evaluation Rubric: tier dashboard, top-5 default drivers (SHAP/feature importance), a recommended risk cutoff with cost · justiﬁcation. · Python (scikit-learn/XGBoost), Streamlit/Power BI for the dashboard. · Recall on defaulters (35%) · explainability (25%) · business usability of the cutoff · (25%) · presentation (15%).', 'https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients', 'open'),

('ps_2', 'PS-02: Real-Time Transaction Anomaly & Fraud Alert Feed', 'FinTech & Risk', '🎯 Mission Brief: A ﬁntech''s chargeback rate is climbing and manual review can''t keep pace with transaction

⚔️ Challenge: volume.

📂 Dataset: Build an anomaly-detection model and simulate a live alert feed with a tunable precision/

📦 Key Deliverables: recall tradeoff.

🛠 Recommended Stack: Kaggle "Credit Card Fraud Detection" (anonymized PCA features, highly

🏅 Evaluation Rubric: imbalanced). · Model, simulated real-time alert dashboard, a slider showing precision/recall · tradeoff and its cost implications. · Python (imbalanced-learn, XGBoost/Isolation Forest), · Streamlit. · Handling of class imbalance (30%) · false-positive cost framing (25%) · · latency-aware design (20%) · UX of alert dashboard (25%).', 'https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud', 'open'),

('ps_3', 'PS-03: Customer Lifetime Value (CLV) & Targeted Retention', 'FinTech & Risk', '🎯 Mission Brief: A neobank has a ﬁxed retention budget and wants to spend it on customers actually worth

⚔️ Challenge: keeping.

📂 Dataset: Model CLV, segment the customer base, and propose a retention-offer plan per segment.

📦 Key Deliverables: Provide (synthetic transaction + account dataset) or Kaggle "Bank Marketing" dataset adapted.

🛠 Recommended Stack: CLV model, segmentation dashboard, a costed retention-offer plan for the top 2 segments.

🏅 Evaluation Rubric: Python (lifetimes library or RFM+regression), Power BI. · Segment · actionability (30%) · revenue-impact estimate (30%) · model soundness (25%) · presentation (15%).', 'https://www.kaggle.com/datasets/henriquesurya/bank-marketing-dataset', 'open'),

('ps_4', 'PS-04: E-Commerce Market Basket Analysis & Product Bundles', 'Retail, E-commerce & Marketing', '🎯 Mission Brief: An e-commerce merchandiser wants data-backed "frequently bought together" pairings

⚔️ Challenge: instead of guesswork.

📂 Dataset: Mine association rules and turn them into a ranked, revenue-weighted bundle

📦 Key Deliverables: recommender.

🛠 Recommended Stack: Kaggle "Online Retail II" (UCI).

🏅 Evaluation Rubric: Apriori/FP-Growth output, · interactive product-pair dashboard, top 10 actionable bundles with estimated uplift. · Python (mlxtend), Power BI/Streamlit. · Lift/conﬁdence quality (30%) · actionability of · bundles (30%) · revenue-uplift estimate (25%) · presentation (15%).', 'https://archive.ics.uci.edu/dataset/352/online+retail', 'open'),

('ps_5', 'PS-05: Subscription Silent Churn Prediction & Win-Back', 'Retail, E-commerce & Marketing', '🎯 Mission Brief: A subscription retailer''s growth is being eaten by silent churn it can''t predict early enough to

⚔️ Challenge: intervene.

📂 Dataset: Predict which customers will stop ordering and prioritize a win-back list.

📦 Key Deliverables: Kaggle

🛠 Recommended Stack: "Telco Customer Churn" (reframed) or "Online Retail" derived churn labels.

🏅 Evaluation Rubric: Churn model, · prioritized win-back list with per-segment reasoning, expected save-rate estimate. · Python (scikit-learn), Power BI. · Precision on churners (30%) · cost-of-intervention vs. · value-saved logic (30%) · explainability (25%) · presentation (15%).', 'https://www.kaggle.com/datasets/blastchar/telco-customer-churn', 'open'),

('ps_6', 'PS-06: SKU Demand Forecasting & Stockout Heatmap', 'Retail, E-commerce & Marketing', '🎯 Mission Brief: A retail chain keeps losing sales on its fastest-moving SKUs to stockouts.

⚔️ Challenge: Forecast

📂 Dataset: SKU-level demand and surface stockout risk before it happens.

📦 Key Deliverables: Kaggle "Store Item Demand

🛠 Recommended Stack: Forecasting Challenge."

🏅 Evaluation Rubric: SKU-level forecast, stockout-risk heatmap by store, reorder-point · recommendations. · Python (Prophet/LightGBM), Power BI. · Forecast accuracy (35%) · risk-prioritization clarity (25%) · reorder-point usefulness (25%) · presentation · (15%).', 'https://www.kaggle.com/c/demand-forecasting-kernels-only', 'open'),

('ps_7', 'PS-07: RFM Customer Segmentation & Campaign Briefing', 'Retail, E-commerce & Marketing', '🎯 Mission Brief: Marketing is blasting the same message to everyone and conversion is suffering for it.

⚔️ Challenge: Build RFM-based segments and design one sample campaign per segment.

📂 Dataset: Kaggle "Online Retail

📦 Key Deliverables: II."

🛠 Recommended Stack: RFM segmentation, persona dashboard, one concrete campaign brief per segment.

🏅 Evaluation Rubric: Python (pandas, k-means), Power BI/Tableau. · Segment · distinctiveness (30%) · business narrative quality (30%) · campaign relevance (25%) · presentation (15%).', 'https://archive.ics.uci.edu/dataset/352/online+retail', 'open'),

('ps_8', 'PS-08: Hospital 30-Day Readmission Risk Scoring', 'Healthcare & Public Good', '🎯 Mission Brief: A hospital network is penalized for high 30-day readmission rates and wants to intervene

⚔️ Challenge: earlier.

📂 Dataset: Predict readmission risk and surface top clinical risk factors per patient.

📦 Key Deliverables: Kaggle

🛠 Recommended Stack: "Diabetes 130-US Hospitals."

🏅 Evaluation Rubric: Risk model, clinician-facing dashboard, top risk factors per · patient. · Python (scikit-learn), Power BI. · Recall on high-risk patients · (30%) · clinical interpretability (30%) · ethical use framing (25%) · presentation (15%).', 'https://archive.ics.uci.edu/dataset/296/diabetes+130-us+hospitals+for+years+1999-2008', 'open'),

('ps_9', 'PS-09: Insurance Claims Fraud Scoring & Prioritization', 'FinTech & Risk', '🎯 Mission Brief: An insurer''s manual claims-review team is overwhelmed and needs a prioritized queue.

⚔️ Challenge: Score claims for fraud likelihood and rank them for reviewer attention.

📂 Dataset: Kaggle "Healthcare

📦 Key Deliverables: Provider Fraud Detection Analysis."

🛠 Recommended Stack: Fraud-scoring model, reviewer-prioritization dashboard.

🏅 Evaluation Rubric: Python (XGBoost), Streamlit. · Precision at top-K ﬂagged claims · (35%) · explainability per ﬂag (30%) · presentation (20%) · reproducibility (15%).', 'https://www.kaggle.com/c/allstate-claims-severity', 'open'),

('ps_10', 'PS-10: Logistics SLA Breach Risk & Delay Mitigation', 'Logistics, Mobility & Industry', '🎯 Mission Brief: A logistics company''s SLA breaches are rising and customer trust is eroding.

⚔️ Challenge: Predict

📂 Dataset: which shipments will be late and why.

📦 Key Deliverables: Kaggle logistics/supply-chain dataset or Provide (synthetic

🛠 Recommended Stack: shipment dataset).

🏅 Evaluation Rubric: Delay-prediction model, operations dashboard with root-cause · breakdown. · Python (scikit-learn), Power BI. · Precision on delayed · shipments (30%) · root-cause actionability (30%) · presentation (25%) · reproducibility (15%).', 'https://github.com/fivethirtyeight/uber-tlc-foil-response', 'open'),

('ps_11', 'PS-11: Courier Fleet Route Optimization & Fuel Savings', 'Logistics, Mobility & Industry', '🎯 Mission Brief: A courier company''s fuel and time costs are climbing due to inefﬁcient routing.

⚔️ Challenge: Optimize delivery routes and quantify savings vs. current routing.

📂 Dataset: Provide (synthetic deliverypoint dataset with coordinates and time windows).

📦 Key Deliverables: Optimized route plan (VRP heuristic),

🛠 Recommended Stack: before/after cost-savings dashboard, map visualization.

🏅 Evaluation Rubric: Python (OR-Tools/NetworkX), · Folium/Power BI maps. · Quantiﬁed savings (35%) · scalability of approach (25%) · map · visualization quality (25%) · presentation (15%).', 'https://github.com/fivethirtyeight/uber-tlc-foil-response', 'open'),

('ps_12', 'PS-12: Commercial Fleet Predictive Breakdown Maintenance', 'Logistics, Mobility & Industry', '🎯 Mission Brief: A trucking company loses more money to unplanned breakdowns than scheduled

⚔️ Challenge: maintenance ever costs.

📂 Dataset: Predict maintenance needs before failure occurs.

📦 Key Deliverables: Kaggle "AI4I

🛠 Recommended Stack: 2020 Predictive Maintenance" or NASA turbofan dataset (adapted).

🏅 Evaluation Rubric: Predictivemaintenance model, ﬂeet-health dashboard. · Python (scikit-learn/XGBoost), Power BI. · Lead-time before failure (35%) · cost-avoidance framing (30%) · presentation (20%) · · reproducibility (15%).', 'https://archive.ics.uci.edu/dataset/292/wholesale+customers', 'open'),

('ps_13', 'PS-13: Telecom Subscriber Churn Prediction & Win-Back', 'Smart Living (Telecom, Energy & Smart City)', '🎯 Mission Brief: A telecom operator is losing subscribers to competitors faster than sales can replace them.

⚔️ Challenge: Predict churn and target retention offers to the right customers.

📂 Dataset: Kaggle "Telco Customer

📦 Key Deliverables: Churn."

🛠 Recommended Stack: Churn model, retention-offer targeting dashboard with expected ROI.

🏅 Evaluation Rubric: Python (scikit-learn), Power BI. · Precision/recall balance (30%) · offer ROI logic · (30%) · presentation (25%) · reproducibility (15%).', 'https://github.com/logpai/loghub', 'open'),

('ps_14', 'PS-14: Telecom NOC Outage Root-Cause Incident Tracing', 'Smart Living (Telecom, Energy & Smart City)', '🎯 Mission Brief: A telecom NOC spends too long manually tracing outages back to their cause.

⚔️ Challenge: Cluster

📂 Dataset: outage events and surface likely root causes fast.

📦 Key Deliverables: Provide (synthetic network-event log dataset).

🛠 Recommended Stack: Outage clustering, root-cause dashboard, MTTR-impact estimate.

🏅 Evaluation Rubric: Python · (scikit-learn clustering), Power BI. · Clustering quality (35%) · operational clarity (30%) · · presentation (20%) · reproducibility (15%).', 'https://github.com/IBM/telco-customer-churn-on-icp4d', 'open'),

('ps_15', 'PS-15: Cellular Tower Call-Quality & Upgrade Heatmap', 'Smart Living (Telecom, Energy & Smart City)', '🎯 Mission Brief: A telecom''s tower-upgrade budget is limited and needs to go where complaints actually

⚔️ Challenge: cluster.

📂 Dataset: Map call-quality complaints geographically and prioritize upgrades.

📦 Key Deliverables: Provide

🛠 Recommended Stack: (synthetic geo-tagged call-quality dataset).

🏅 Evaluation Rubric: Geo-hotspot dashboard, tower-upgrade · prioritization list. · Python (GeoPandas), Folium/Power BI maps. · Geospatial analysis quality (35%) · prioritization logic (30%) · presentation (20%) · reproducibility (15%).', 'https://github.com/logpai/loghub', 'open'),

('ps_16', 'PS-16: Streaming Content Recommendation & Engagement Engine', 'Consumer Platforms (Media, Food & Sports)', '🎯 Mission Brief: A streaming platform''s "what to watch next" suggestions are generic and engagement is ﬂat.

⚔️ Challenge: Build a recommender and evaluate it with a standard ranking metric.

📂 Dataset: MovieLens dataset

📦 Key Deliverables: (1M or 25M).

🛠 Recommended Stack: Collaborative-ﬁltering/hybrid recommender, precision@k evaluation

🏅 Evaluation Rubric: dashboard. · Python (Surprise/LightFM), Streamlit. · Recommendation quality metrics (35%) · cold-start handling discussion (25%) · presentation (25%) · · reproducibility (15%).', 'https://grouplens.org/datasets/movielens/100k/', 'open'),

('ps_17', 'PS-17: OTT Subscription Cancellation Risk Signaling', 'Consumer Platforms (Media, Food & Sports)', '🎯 Mission Brief: An OTT platform''s cancellation rate is climbing and the team doesn''t know which

⚔️ Challenge: engagement signals predict it.

📂 Dataset: Predict cancellations and link them to content-engagement drivers.

📦 Key Deliverables: Provide (synthetic OTT churn dataset) or adapted Telco churn framing.

🛠 Recommended Stack: Churn

🏅 Evaluation Rubric: model, content-engagement-driven retention dashboard. · Python (scikit-learn), Power · BI. · Engagement-to-churn link quality (35%) · retention-lever actionability (30%) · · presentation (20%) · reproducibility (15%).', 'https://github.com/fivethirtyeight/uber-tlc-foil-response', 'open'),

('ps_18', 'PS-18: Crop Yield Prediction & Farmer Advice Engine', 'Agriculture & Sustainability', '🎯 Mission Brief: An agri-tech company wants to advise farmers on expected yield before harvest, not after.

⚔️ Challenge: Predict yield from weather/soil features and turn it into farmer-facing advice.

📂 Dataset: Kaggle "Crop

📦 Key Deliverables: Yield Prediction" or FAO/USDA open agri data.

🛠 Recommended Stack: Yield-prediction model, farmer-facing

🏅 Evaluation Rubric: advisory dashboard. · Python (scikit-learn), Power BI. · Model · accuracy (35%) · clarity of farmer-facing recommendations (30%) · presentation (20%) · reproducibility · (15%).', 'https://github.com/crop-yield-prediction', 'open'),

('ps_19', 'PS-19: Employee Attrition Flight-Risk Prediction & Retention', 'People & Workforce', '🎯 Mission Brief: A company keeps losing good people and HR only ﬁnds out when the resignation letter

⚔️ Challenge: lands.

📂 Dataset: Predict ﬂight-risk employees and recommend retention levers per segment.

📦 Key Deliverables: Kaggle

🛠 Recommended Stack: "IBM HR Analytics Employee Attrition."

🏅 Evaluation Rubric: Attrition model, HR dashboard with retention-lever · recommendations. · Python (scikit-learn), Power BI. · Recall on at-risk · employees (30%) · actionable HR narrative (35%) · presentation (20%) · reproducibility (15%).', 'https://archive.ics.uci.edu/dataset/323/absenteeism+at+work', 'open'),

('ps_20', 'PS-20: Compensation Pay Equity Regression Audit', 'People & Workforce', '🎯 Mission Brief: An HR team needs to audit compensation for unexplained gaps before an external audit

⚔️ Challenge: does it for them.

📂 Dataset: Run a regression-based pay-equity analysis controlling for role/experience.

📦 Key Deliverables: Kaggle "Glassdoor Gender Pay Gap" dataset.

🛠 Recommended Stack: Regression-based pay-gap

🏅 Evaluation Rubric: dashboard, confounder-controlled ﬁndings summary. · Python (statsmodels), Power BI. · Statistical rigor / confounder handling (40%) · clarity of ﬁndings (30%) · presentation · (15%) · reproducibility (15%).', 'https://github.com/IBM/AIF360', 'open')
;

ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  category = EXCLUDED.category,
  description = EXCLUDED.description,
  dataset_link = EXCLUDED.dataset_link,
  status = 'open';
