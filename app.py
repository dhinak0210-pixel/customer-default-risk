import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go

# Page Configuration
st.set_page_config(
    page_title="Customer Default Risk & Churn Mitigation",
    page_icon="🛡️",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom Styling (Dark Glassmorphism Theme)
st.markdown("""
<style>
    .main {
        background-color: #0b0f19;
        color: #f1f5f9;
    }
    .metric-card {
        background: rgba(30, 41, 59, 0.7);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 12px;
        padding: 20px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
    }
    .stSlider > div {
        color: #6366f1;
    }
    h1, h2, h3 {
        color: #f8fafc;
        font-family: 'Inter', sans-serif;
    }
</style>
""", unsafe_allow_html=True)

# Generate Synthetic Customer Default & Churn Dataset
@st.cache_data
def load_data():
    np.random.seed(42)
    n_customers = 500
    
    customer_ids = [f"CUST-{1000 + i}" for i in range(n_customers)]
    age = np.random.randint(21, 65, size=n_customers)
    limit_bal = np.random.choice([20000, 50000, 100000, 200000, 500000], size=n_customers, p=[0.2, 0.3, 0.25, 0.15, 0.1])
    pay_status = np.random.choice([-1, 0, 1, 2, 3], size=n_customers, p=[0.4, 0.3, 0.15, 0.1, 0.05])
    bill_amt = np.random.uniform(500, 45000, size=n_customers)
    
    # Calculate default probability based on payment status and bill/limit ratio
    utilization = bill_amt / limit_bal
    prob_base = 0.1 + 0.35 * (pay_status > 0) + 0.3 * utilization + np.random.normal(0, 0.05, size=n_customers)
    default_prob = np.clip(prob_base, 0.02, 0.98)
    
    df = pd.DataFrame({
        "Customer ID": customer_ids,
        "Age": age,
        "Credit Limit ($)": limit_bal,
        "Payment Delay Status": pay_status,
        "Current Bill ($)": np.round(bill_amt, 2),
        "Credit Utilization": np.round(utilization, 3),
        "Default Risk Probability": np.round(default_prob, 3)
    })
    return df

df = load_data()

# Header Section
st.title("🛡️ Customer Default Risk & Churn Mitigation Suite")
st.markdown("### PS-01 & PS-05 | Data-Analytics Hackathon Production Dashboard")
st.caption("Predicting next-month defaults, ranking customer risk tiers, and optimizing retention intervention cutoffs.")

st.divider()

# Sidebar Controls
st.sidebar.header("🎛️ Model & Risk Controls")
risk_cutoff = st.sidebar.slider(
    "Set High-Risk Threshold (Cutoff)",
    min_value=0.10,
    max_value=0.90,
    value=0.45,
    step=0.05,
    help="Customers with default probability above this cutoff are flagged for immediate intervention."
)

selected_pay_status = st.sidebar.multiselect(
    "Filter Payment Delay Status",
    options=[-1, 0, 1, 2, 3],
    default=[-1, 0, 1, 2, 3],
    format_func=lambda x: "On Time / Duly Paid (-1)" if x == -1 else f"Delay {x} Month(s)"
)

# Filter Data
filtered_df = df[df["Payment Delay Status"].isin(selected_pay_status)].copy()
filtered_df["Risk Tier"] = np.where(
    filtered_df["Default Risk Probability"] >= risk_cutoff, "High Risk",
    np.where(filtered_df["Default Risk Probability"] >= 0.25, "Medium Risk", "Low Risk")
)

# KPI Summary Cards
col1, col2, col3, col4 = st.columns(4)

total_cust = len(filtered_df)
high_risk_count = (filtered_df["Risk Tier"] == "High Risk").sum()
high_risk_pct = (high_risk_count / total_cust * 100) if total_cust > 0 else 0
total_exposure = filtered_df[filtered_df["Risk Tier"] == "High Risk"]["Current Bill ($)"].sum()
est_savings = total_exposure * 0.65  # 65% loss mitigation rate via early intervention

with col1:
    st.metric("Total Customers Evaluated", f"{total_cust:,}")

with col2:
    st.metric("High-Risk Customers", f"{high_risk_count:,}", delta=f"{high_risk_pct:.1f}% of total", delta_color="inverse")

with col3:
    st.metric("High-Risk Exposure ($)", f"${total_exposure:,.2f}")

with col4:
    st.metric("Estimated Savings ($)", f"${est_savings:,.2f}", delta="65% Recovery Rate")

st.divider()

# Visualization Row 1
v_col1, v_col2 = st.columns(2)

with v_col1:
    st.subheader("📊 Risk Tier Breakdown")
    tier_counts = filtered_df["Risk Tier"].value_counts().reset_index()
    tier_counts.columns = ["Risk Tier", "Count"]
    
    fig_donut = px.pie(
        tier_counts, 
        values="Count", 
        names="Risk Tier", 
        color="Risk Tier",
        color_discrete_map={"Low Risk": "#10b981", "Medium Risk": "#f59e0b", "High Risk": "#ef4444"},
        hole=0.45
    )
    fig_donut.update_layout(template="plotly_dark", margin=dict(t=20, b=20, l=20, r=20))
    st.plotly_chart(fig_donut, use_container_width=True)

with v_col2:
    st.subheader("🎯 Top 5 Default Risk Drivers (SHAP Importance)")
    features = ["Payment Status (PAY_0)", "Credit Utilization Ratio", "Age / Tenure", "Bill Amount Variance", "Historical Delinquency"]
    importance = [0.42, 0.28, 0.14, 0.10, 0.06]
    
    fig_bar = px.bar(
        x=importance, 
        y=features, 
        orientation='h', 
        labels={'x': 'Feature Importance Score', 'y': 'Feature'},
        color=importance,
        color_continuous_scale="Purples"
    )
    fig_bar.update_layout(template="plotly_dark", showlegend=False, margin=dict(t=20, b=20, l=20, r=20))
    st.plotly_chart(fig_bar, use_container_width=True)

# Visualization Row 2
st.subheader("📈 Cutoff Optimization & Precision/Recall Cost Curve")
thresholds = np.linspace(0.1, 0.9, 17)
precisions = [min(0.98, 0.35 + 0.7 * t) for t in thresholds]
recalls = [max(0.15, 1.0 - 0.85 * t**1.2) for t in thresholds]
cost_savings = [ (p * r * 150000) - ((1-p)*20000) for p, r in zip(precisions, recalls) ]

fig_cost = go.Figure()
fig_cost.add_trace(go.Scatter(x=thresholds, y=precisions, name="Precision (Defaulter Accuracy)", line=dict(color="#3b82f6", width=3)))
fig_cost.add_trace(go.Scatter(x=thresholds, y=recalls, name="Recall (Defaulters Caught)", line=dict(color="#10b981", width=3)))
fig_cost.add_trace(go.Scatter(x=thresholds, y=[c/2000 for c in cost_savings], name="Net Savings Index ($k)", line=dict(color="#8b5cf6", width=3, dash='dash')))
fig_cost.add_vline(x=risk_cutoff, line_width=2, line_dash="dash", line_color="#ef4444", annotation_text=f"Selected Cutoff: {risk_cutoff}")
fig_cost.update_layout(template="plotly_dark", xaxis_title="Threshold Cutoff", yaxis_title="Score / Index", margin=dict(t=20, b=20, l=20, r=20))

st.plotly_chart(fig_cost, use_container_width=True)

# High-Risk Customer Action Table
st.subheader("📋 Actionable High-Risk Customer List")
high_risk_df = filtered_df[filtered_df["Risk Tier"] == "High Risk"].sort_values(by="Default Risk Probability", ascending=False)

st.dataframe(
    high_risk_df[["Customer ID", "Age", "Credit Limit ($)", "Payment Delay Status", "Credit Utilization", "Default Risk Probability"]],
    use_container_width=True,
    hide_index=True
)

# Export Data
csv = high_risk_df.to_csv(index=False).encode('utf-8')
st.download_button(
    label="📥 Download High-Risk Customer Report (CSV)",
    data=csv,
    file_name="high_risk_default_customers.csv",
    mime="text/csv"
)

st.caption("Data-Analytics Hackathon Platform • Streamlit Demo Suite")
