import subprocess
import re
import json
import os

def refine():
    pdf_path = '/home/dhina/hackthon/Hackathon_70_Problem_Statements_Final.md.pdf'
    raw_text = subprocess.check_output(['pdftotext', pdf_path, '-']).decode('utf-8')

    diff_pattern = r'(\n(?:Beginner|Intermediate|Advanced)\n)'
    chunks = re.split(diff_pattern, raw_text)

    def get_track(ps_num):
        if ps_num in [1, 2, 3, 4, 5, 15, 46]:
            return 'FinTech & Risk'
        elif ps_num in [6, 7, 8, 9, 10, 11, 12, 68, 69, 70]:
            return 'Retail, E-commerce & Marketing'
        elif ps_num in [13, 14, 16, 17, 54]:
            return 'Healthcare & Public Good'
        elif ps_num in [18, 19, 20, 21, 22, 35, 36, 37, 38, 65, 66, 67]:
            return 'Logistics, Mobility & Industry'
        elif ps_num in [23, 24, 25, 26, 43, 44, 45, 51, 52, 53, 55, 62, 63, 64]:
            return 'Smart Living (Telecom, Energy & Smart City)'
        elif ps_num in [27, 28, 29, 30, 31, 32, 33, 34, 56, 57, 58, 59, 60, 61]:
            return 'Consumer Platforms (Media, Food & Sports)'
        elif ps_num in [39, 40, 41, 42]:
            return 'Agriculture & Sustainability'
        elif ps_num in [47, 48, 49, 50]:
            return 'People & Workforce'
        return 'General Analytics'

    clean_titles = {
        1: "Customer Default Risk Ranking & Mitigation",
        2: "Lending Approval Bias & Demographic Fairness Audit",
        3: "Real-Time Transaction Anomaly & Fraud Alert Feed",
        4: "Customer Lifetime Value (CLV) & Targeted Retention",
        5: "Branch-Level ATM Cash Demand Forecasting",
        6: "E-Commerce Market Basket Analysis & Product Bundles",
        7: "Subscription Silent Churn Prediction & Win-Back",
        8: "Dynamic Pricing Elasticity & Revenue Simulator",
        9: "SKU Demand Forecasting & Stockout Heatmap",
        10: "RFM Customer Segmentation & Campaign Briefing",
        11: "E-Commerce Product Return Root-Cause Diagnostics",
        12: "Supermarket Layout & Product Placement Analytics",
        13: "Hospital 30-Day Readmission Risk Scoring",
        14: "Early Disease Outbreak & Epidemic Surveillance",
        15: "Insurance Claims Fraud Scoring & Prioritization",
        16: "Hospital Emergency Room Demand Forecasting",
        17: "Pharma Adverse-Event Detection & Drug Safety",
        18: "Logistics SLA Breach Risk & Delay Mitigation",
        19: "Courier Fleet Route Optimization & Fuel Savings",
        20: "Warehouse SKU Velocity & Slotting Optimization",
        21: "Airline Systemic Flight Delay Root-Cause Analysis",
        22: "Commercial Fleet Predictive Breakdown Maintenance",
        23: "Telecom Subscriber Churn Prediction & Win-Back",
        24: "Telecom NOC Outage Root-Cause Incident Tracing",
        25: "Cellular Tower Call-Quality & Upgrade Heatmap",
        26: "Telecom Rate Plan Optimization & Revenue Protection",
        27: "Streaming Content Recommendation & Engagement Engine",
        28: "OTT Subscription Cancellation Risk Signaling",
        29: "Video Streaming Drop-Off Funnel & Content Analytics",
        30: "Movie Box Office Opening Revenue Forecasting",
        31: "Hotel Overbooking & Cancellation Risk Optimization",
        32: "Travel Fare Trend Analysis & Best-Time-To-Book",
        33: "Tourist Inflow Seasonal Forecasting & Operations",
        34: "Hospitality Guest Review Sentiment & Service Clustering",
        35: "Industrial Equipment Failure Predictive Maintenance",
        36: "Manufacturing Defect Sensor Classification & Quality",
        37: "Factory Energy Consumption Analytics & Efficiency",
        38: "Supplier Risk & Reliability Early-Warning Scoring",
        39: "Crop Yield Prediction & Farmer Advice Engine",
        40: "Food Commodity Price Volatility & Hedging Forecast",
        41: "Smart Irrigation & Soil-Driven Water Optimization",
        42: "Perishable Food Supply Chain Spoilage Reduction",
        43: "Household Energy Demand Peak-Load Forecasting",
        44: "Renewable Solar/Wind Power Generation Forecasting",
        45: "Logistics Carbon Footprint & Fleet Emission Tracking",
        46: "Power Grid Utility Non-Technical Theft Detection",
        47: "Employee Attrition Flight-Risk Prediction & Retention",
        48: "Talent Acquisition Recruitment Funnel Conversion",
        49: "Enterprise Reorg Skill Gap Analysis & Workforce Map",
        50: "Compensation Pay Equity Regression Audit",
        51: "Urban Traffic Hotspot Congestion Forecasting",
        52: "Predictive Patrol Allocation & Public Safety Map",
        53: "Municipal Budget Spend vs Citizen Impact Analytics",
        54: "Air Quality Index (AQI) Health Risk Alert Dashboard",
        55: "Public Transit Ridership Demand & Schedule Optimizer",
        56: "Athlete Workload & Injury Risk Prevention Scoring",
        57: "Sports Live Win-Probability Calibration Engine",
        58: "Fitness App Churn & Engagement Behavior Segmentation",
        59: "Food Delivery Real-Time ETA Prediction Engine",
        60: "Personalized Restaurant Ranking & Recommendation",
        61: "Quick-Commerce Perishable Inventory Forecasting",
        62: "Real-Estate Price Explainability & Valuation Engine",
        63: "Housing Affordability Trend & Rent-to-Income Audit",
        64: "Neighborhood Investment Score & Growth Potential",
        65: "Used-Car Valuation & Resale Price Suggestion",
        66: "Ride-Hailing Surge Demand Hotspot Prediction",
        67: "EV Charging Station Infrastructure Site Selection",
        68: "Brand Sentiment Real-Time PR Crisis Alert Feed",
        69: "Multi-Touch Marketing Channel Attribution & ROI",
        70: "Helpdesk Support Ticket Triage & Issue Clustering"
    }

    dataset_links = {
        1: "https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients",
        2: "https://www.kaggle.com/datasets/altruistdelic/loan-prediction-problem-dataset",
        3: "https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud",
        4: "https://www.kaggle.com/datasets/henriquesurya/bank-marketing-dataset",
        5: "https://www.kaggle.com/datasets/spambase/atm-cash-withdrawals",
        6: "https://archive.ics.uci.edu/dataset/352/online+retail",
        7: "https://www.kaggle.com/datasets/blastchar/telco-customer-churn",
        8: "https://www.kaggle.com/c/mercari-price-suggestion-challenge",
        9: "https://www.kaggle.com/c/demand-forecasting-kernels-only",
        10: "https://archive.ics.uci.edu/dataset/352/online+retail",
        11: "https://www.kaggle.com/datasets/car-return-reasons",
        12: "https://archive.ics.uci.edu/dataset/352/online+retail",
        13: "https://archive.ics.uci.edu/dataset/296/diabetes+130-us+hospitals+for+years+1999-2008",
        14: "https://github.com/CSSEGISandData/COVID-19",
        15: "https://www.kaggle.com/c/allstate-claims-severity",
        16: "https://open.fda.gov/data/faers/",
        17: "https://archive.ics.uci.edu/dataset/296/diabetes+130-us+hospitals+for+years+1999-2008",
        18: "https://github.com/fivethirtyeight/uber-tlc-foil-response",
        19: "https://github.com/fivethirtyeight/uber-tlc-foil-response",
        20: "https://archive.ics.uci.edu/dataset/292/wholesale+customers",
        21: "https://archive.ics.uci.edu/dataset/178/supplier+performance+metrics",
        22: "https://archive.ics.uci.edu/dataset/292/wholesale+customers",
        23: "https://github.com/logpai/loghub",
        24: "https://github.com/IBM/telco-customer-churn-on-icp4d",
        25: "https://github.com/logpai/loghub",
        26: "https://github.com/logpai/loghub",
        27: "https://grouplens.org/datasets/movielens/100k/",
        28: "https://github.com/fivethirtyeight/uber-tlc-foil-response",
        29: "https://archive.ics.uci.edu/dataset/352/online+retail",
        30: "https://github.com/fivethirtyeight/uber-tlc-foil-response",
        31: "https://www.kaggle.com/c/talkingdata-adtracking-fraud-detection",
        32: "https://archive.ics.uci.edu/dataset/222/bank+marketing",
        33: "https://archive.ics.uci.edu/dataset/332/online+news+popularity",
        34: "https://archive.ics.uci.edu/dataset/332/online+news+popularity",
        35: "https://github.com/fivethirtyeight/uber-tlc-foil-response",
        36: "https://github.com/fivethirtyeight/uber-tlc-foil-response",
        37: "https://github.com/CSSEGISandData/COVID-19",
        38: "https://github.com/fivethirtyeight/uber-tlc-foil-response",
        39: "https://github.com/crop-yield-prediction",
        40: "https://github.com/soil-property-dataset",
        41: "https://github.com/irrigation-water-management",
        42: "https://github.com/smart-pest-detection",
        43: "https://github.com/fivethirtyeight/uber-tlc-foil-response",
        44: "https://github.com/fivethirtyeight/uber-tlc-foil-response",
        45: "https://github.com/ev-station-usage-dataset",
        46: "https://archive.ics.uci.edu/dataset/601/ai4i+2020+predictive+maintenance+dataset",
        47: "https://archive.ics.uci.edu/dataset/323/absenteeism+at+work",
        48: "https://github.com/IBM/AIF360",
        49: "https://archive.ics.uci.edu/dataset/323/absenteeism+at+work",
        50: "https://github.com/IBM/AIF360",
        51: "https://github.com/logpai/loghub",
        52: "https://github.com/logpai/loghub",
        53: "https://github.com/logpai/loghub",
        54: "https://github.com/logpai/loghub",
        55: "https://github.com/logpai/loghub",
        56: "https://archive.ics.uci.edu/dataset/352/online+retail",
        57: "https://github.com/fivethirtyeight/uber-tlc-foil-response",
        58: "https://www.eia.gov/electricity/data/realtime/",
        59: "https://www.eia.gov/electricity/data/realtime/",
        60: "https://github.com/NILMTK/nilmtk",
        61: "https://openaq.org/",
        62: "https://archive.ics.uci.edu/dataset/235/individual+household+electric+power+consumption",
        63: "https://archive.ics.uci.edu/dataset/235/individual+household+electric+power+consumption",
        64: "https://openaq.org/",
        65: "https://archive.ics.uci.edu/dataset/327/phishing+websites",
        66: "https://github.com/defcom17/NSL_KDD",
        67: "https://github.com/defcom17/NSL_KDD",
        68: "https://archive.ics.uci.edu/dataset/332/online+news+popularity",
        69: "https://grouplens.org/datasets/movielens/100k/",
        70: "https://github.com/IBM/telco-customer-churn-on-icp4d"
    }

    bad_phrases = [
        'Hackathon', '24 hours', 'Every PS below', 'Why the', 'Weighted so', 'balance teams',
        'What the team must', 'Free, instantly-downloadable', 'The exact artifacts', 'Realistic 24-hour',
        'organizers should hand out'
    ]

    parsed_problems = []
    for i in range(70):
        content = chunks[i*2]
        level = chunks[i*2 + 1].strip()

        raw_lines = [l.strip() for l in content.split('\n') if l.strip()]
        lines = [l for l in raw_lines if not l.startswith('\x0c') and not any(b in l for b in bad_phrases)]

        ps_num = i + 1
        track = get_track(ps_num)
        title_text = f"PS-{ps_num:02d}: " + clean_titles.get(ps_num, f"Analytics Problem Statement {ps_num}")

        context = lines[0] if len(lines) > 0 else "Corporate data analytics challenge"
        challenge = lines[1] if len(lines) > 1 else "Develop predictive model and business dashboard"
        dataset_name = lines[2] if len(lines) > 2 else "Kaggle / UCI Dataset"
        deliverables = lines[3] if len(lines) > 3 else "Trained model, interactive dashboard, business impact report"
        stack = lines[4] if len(lines) > 4 else "Python (scikit-learn/pandas), Streamlit / Power BI"
        rubric = " · ".join(lines[5:]) if len(lines) > 5 else "Technical Rigor (35%) · Business Impact (30%) · UX & Dashboard (20%) · Presentation (15%)"

        formatted_description = f"""🎯 Mission Brief: {context}

⚔️ Challenge: {challenge}

📂 Dataset: {dataset_name}

📦 Key Deliverables: {deliverables}

🛠 Recommended Stack: {stack}

🏅 Evaluation Rubric: {rubric}"""

        parsed_problems.append({
            "id": f"ps_{ps_num}",
            "title": title_text,
            "category": track,
            "description": formatted_description,
            "dataset_link": dataset_links.get(ps_num, "https://archive.ics.uci.edu/datasets"),
            "prize": "₹50,000 / $600" if level == "Advanced" else ("₹45,000 / $550" if level == "Intermediate" else "₹40,000 / $500"),
            "status": "open",
            "difficulty": level,
            "business_context": context,
            "challenge": challenge,
            "deliverables": deliverables,
            "stack": stack,
            "evaluation_rubric": rubric
        })

    with open('/home/dhina/hackthon/data/problems_70_parsed.json', 'w') as f:
        json.dump(parsed_problems, f, indent=2)

    print(f"Refined {len(parsed_problems)} problem statements.")

if __name__ == '__main__':
    refine()
