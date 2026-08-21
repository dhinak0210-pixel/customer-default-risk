import subprocess
import re
import json
import os

def parse_pdf():
    pdf_path = '/home/dhina/hackthon/Hackathon_70_Problem_Statements_Final.md.pdf'
    raw_text = subprocess.check_output(['pdftotext', pdf_path, '-']).decode('utf-8')

    # Split by Difficulty Tags
    diff_pattern = r'(\n(?:Beginner|Intermediate|Advanced)\n)'
    chunks = re.split(diff_pattern, raw_text)

    # 70 Track mappings according to PDF summary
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

    # Dataset link mapper fallback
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

    # Extract items
    parsed_problems = []
    for i in range(70):
        content = chunks[i*2]
        level = chunks[i*2 + 1].strip()

        raw_lines = [l.strip() for l in content.split('\n') if l.strip()]
        if i == 0:
            # Drop header lines
            clean_lines = []
            start_capture = False
            for line in raw_lines:
                if 'balance teams across tracks' in line:
                    start_capture = True
                    continue
                if start_capture:
                    clean_lines.append(line)
            raw_lines = clean_lines
        else:
            raw_lines = [l for l in raw_lines if not l.startswith('\x0c') and not 'Every PS below uses' in l]

        ps_num = i + 1
        track = get_track(ps_num)

        # Reconstruct fields from lines
        text_block = " ".join(raw_lines)
        
        # Extract title and brief
        context = raw_lines[0] if len(raw_lines) > 0 else "Business analytics brief"
        challenge = raw_lines[1] if len(raw_lines) > 1 else "Build predictive model and analytics dashboard"
        dataset_name = raw_lines[2] if len(raw_lines) > 2 else "Kaggle / UCI Open Dataset"
        deliverables = raw_lines[3] if len(raw_lines) > 3 else "Trained model, interactive dashboard, business impact recommendations"
        stack = raw_lines[4] if len(raw_lines) > 4 else "Python (scikit-learn/pandas), Streamlit / Power BI"
        rubric = " · ".join(raw_lines[5:]) if len(raw_lines) > 5 else "Technical Rigor (35%) · Business Impact (30%) · UX & Dashboard (20%) · Presentation (15%)"

        title_short = f"Problem Statement {ps_num}: " + challenge.split('.')[0][:60]
        ds_url = dataset_links.get(ps_num, "https://archive.ics.uci.edu/datasets")

        formatted_description = f"""🎯 Mission Brief: {context}

⚔️ Challenge: {challenge}

📂 Dataset: {dataset_name}

📦 Key Deliverables: {deliverables}

🛠 Recommended Stack: {stack}

🏅 Evaluation Rubric: {rubric}"""

        parsed_problems.append({
            "id": f"ps_{ps_num}",
            "title": title_short,
            "category": track,
            "description": formatted_description,
            "dataset_link": ds_url,
            "prize": "₹50,000 / $600" if level == "Advanced" else ("₹45,000 / $550" if level == "Intermediate" else "₹40,000 / $500"),
            "status": "open",
            "difficulty": level,
            "business_context": context,
            "challenge": challenge,
            "deliverables": deliverables,
            "stack": stack,
            "evaluation_rubric": rubric
        })

    print(f"Extracted {len(parsed_problems)} problem statements successfully.")
    
    # Save to data/problems_70_parsed.json
    os.makedirs('/home/dhina/hackthon/data', exist_ok=True)
    with open('/home/dhina/hackthon/data/problems_70_parsed.json', 'w') as f:
        json.dump(parsed_problems, f, indent=2)

    return parsed_problems

if __name__ == '__main__':
    parse_pdf()
