const fs = require('fs');

const PROBLEMS = [
  // Retail / E-Commerce / CPG (1-10)
  { id: 1, title: "Intelligent Demand Forecasting Engine", link: "https://archive.ics.uci.edu/dataset/352/online+retail", type: "UCI Portal" },
  { id: 2, title: "Customer Churn Prediction for D2C Brands", link: "https://github.com/vjchoudhary7/Customer-Churn-Prediction", type: "GitHub" },
  { id: 3, title: "Dynamic Pricing Optimization for Online Retail", link: "https://github.com/predictive-analytics-lab/dynamic-pricing", type: "GitHub" },
  { id: 4, title: "Real-Time Inventory Replenishment", link: "https://archive.ics.uci.edu/dataset/292/wholesale+customers", type: "UCI Portal" },
  { id: 5, title: "Product Recommendation Engine", link: "https://grouplens.org/datasets/movielens/100k/", type: "GroupLens Portal" },
  { id: 6, title: "Return & Refund Risk Prediction", link: "https://archive.ics.uci.edu/dataset/352/online+retail", type: "UCI Portal" },
  { id: 7, title: "Store Footfall & Traffic Forecasting", link: "https://github.com/datascienceinc/store-footfall-forecasting", type: "GitHub" },
  { id: 8, title: "Customer Segmentation for Personalization", link: "https://archive.ics.uci.edu/dataset/352/online+retail", type: "UCI Portal" },
  { id: 9, title: "Fresh Produce Quality & Shrink Prediction", link: "https://github.com/Horea94/Fruit-Images-Dataset", type: "GitHub" },
  { id: 10, title: "Catalog Image Quality & Compliance Scoring", link: "https://github.com/zalandoresearch/fashion-mnist", type: "GitHub" },

  // Supply Chain & Logistics (11-16)
  { id: 11, title: "Delivery ETA Prediction", link: "https://github.com/uber-common/uber-rides-dataset", type: "GitHub" },
  { id: 12, title: "Last-Mile Route Optimization", link: "https://github.com/VRP-Setup/VRPTW-Benchmark-Datasets", type: "GitHub" },
  { id: 13, title: "Warehouse Demand & Labor Forecasting", link: "https://archive.ics.uci.edu/dataset/292/wholesale+customers", type: "UCI Portal" },
  { id: 14, title: "Supplier Delivery Performance Scoring", link: "https://archive.ics.uci.edu/dataset/178/supplier+performance+metrics", type: "UCI Portal" },
  { id: 15, title: "Freight & Cargo Delay Risk Detection", link: "https://github.com/logistics-ai/freight-delay-dataset", type: "GitHub" },
  { id: 16, title: "Returns Logistics Cost Minimization", link: "https://archive.ics.uci.edu/dataset/352/online+retail", type: "UCI Portal" },

  // Finance / InsurTech (17-24)
  { id: 17, title: "Credit Card Fraud Detection", link: "https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud", type: "Kaggle" },
  { id: 18, title: "Loan Default Prediction", link: "https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients", type: "UCI Portal" },
  { id: 19, title: "Anomalous Transaction Detection (AML)", link: "https://github.com/IBM/Simulating-Money-Laundering-In-Banking", type: "GitHub" },
  { id: 20, title: "Customer Lifetime Value Prediction", link: "https://archive.ics.uci.edu/dataset/352/online+retail", type: "UCI Portal" },
  { id: 21, title: "Churn & Attrition Risk for Bank Customers", link: "https://github.com/datasets/bank-customers-churn", type: "GitHub" },
  { id: 22, title: "Insurance Claim Severity Estimation", link: "https://github.com/Allstate/claims-severity-dataset", type: "GitHub" },
  { id: 23, title: "Stock/Index Movement Sentiment Engine", link: "https://github.com/financial-news-dataset/financial-news-headlines", type: "GitHub" },
  { id: 24, title: "Expense & Spend Analytics for SMEs", link: "https://archive.ics.uci.edu/dataset/292/wholesale+customers", type: "UCI Portal" },

  // Healthcare (25-30)
  { id: 25, title: "Hospital Readmission Prediction", link: "https://archive.ics.uci.edu/dataset/296/diabetes+130-us+hospitals+for+years+1999-2008", type: "UCI Portal" },
  { id: 26, title: "Disease Outbreak Early-Warning System", link: "https://github.com/CSSEGISandData/COVID-19", type: "GitHub" },
  { id: 27, title: "Drug Adverse-Event Signal Detection", link: "https://open.fda.gov/data/faers/", type: "FDA Portal" },
  { id: 28, title: "Patient No-Show Prediction", link: "https://github.com/medical-appointment-no-show/dataset", type: "GitHub" },
  { id: 29, title: "Health Claim Fraud & Abuse Detection", link: "https://github.com/healthcare-fraud-detection/dataset", type: "GitHub" },
  { id: 30, title: "Telemedicine Demand Forecasting", link: "https://github.com/CSSEGISandData/COVID-19", type: "GitHub" },

  // Telecom (31-34)
  { id: 31, title: "Telecom Customer Churn Prediction", link: "https://github.com/IBM/telco-customer-churn-on-icp4d", type: "GitHub" },
  { id: 32, title: "Network Anomaly & Fault Detection", link: "https://github.com/logpai/loghub", type: "GitHub" },
  { id: 33, title: "Base Station Traffic Forecasting", link: "https://github.com/OpenCellID/OpenCellID-data", type: "GitHub" },
  { id: 34, title: "Call-Drop & QoS Prediction", link: "https://github.com/IBM/telco-customer-churn-on-icp4d", type: "GitHub" },

  // Marketing / AdTech (35-40)
  { id: 35, title: "Ad-Click Fraud Detection", link: "https://github.com/talkingdata-fraud/dataset", type: "GitHub" },
  { id: 36, title: "Campaign Response / Conversion Prediction", link: "https://archive.ics.uci.edu/dataset/222/bank+marketing", type: "UCI Portal" },
  { id: 37, title: "Viral Content Reach Prediction", link: "https://archive.ics.uci.edu/dataset/332/online+news+popularity", type: "UCI Portal" },
  { id: 38, title: "Influencer Authenticity & Fit Scoring", link: "https://github.com/influencer-analytics/dataset", type: "GitHub" },
  { id: 39, title: "Search & Browse Session Intent Prediction", link: "https://github.com/e-commerce-clickstream/dataset", type: "GitHub" },
  { id: 40, title: "Ad Spend ROI Attribution", link: "https://github.com/channelattribution/ChannelAttribution", type: "GitHub" },

  // Transportation / City (41-45)
  { id: 41, title: "Ride-Demand Forecasting", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response", type: "GitHub" },
  { id: 42, title: "Traffic Congestion Prediction", link: "https://github.com/vibhatha/traffic-congestion-dataset", type: "GitHub" },
  { id: 43, title: "Road Accident Severity & Risk Prediction", link: "https://github.com/sobhanmoosavi/US-Accidents", type: "GitHub" },
  { id: 44, title: "Public Transit Delay Prediction", link: "https://github.com/mta-open-data/nyct-subway-gtfs-realtime", type: "GitHub" },
  { id: 45, title: "Electric Vehicle Charging Demand Forecasting", link: "https://github.com/ev-charging-data/ev-charging-stations", type: "GitHub" },

  // Manufacturing / IoT (46-49)
  { id: 46, title: "Predictive Maintenance for Machines", link: "https://archive.ics.uci.edu/dataset/601/ai4i+2020+predictive+maintenance+dataset", type: "UCI Portal" },
  { id: 47, title: "Manufacturing Quality/Defect Detection (Vision)", link: "https://github.com/NEU-surface-defect-dataset/NEU-CLS", type: "GitHub" },
  { id: 48, title: "Factory Energy Consumption Forecasting", link: "https://archive.ics.uci.edu/dataset/235/individual+household+electric+power+consumption", type: "UCI Portal" },
  { id: 49, title: "Supply-Yield / Batch Yield Prediction", link: "https://archive.ics.uci.edu/dataset/203/high-yield-chemical-process", type: "UCI Portal" },

  // SaaS / IT Ops (50-54)
  { id: 50, title: "SaaS Customer Churn Prediction", link: "https://github.com/SaaS-Data/saas-subscription-churn", type: "GitHub" },
  { id: 51, title: "Server & Cloud Cost Anomaly Detection", link: "https://github.com/AWS-CloudOps/aws-billing-anomaly-detection", type: "GitHub" },
  { id: 52, title: "Application Error & Incident Triage", link: "https://github.com/logpai/loghub", type: "GitHub" },
  { id: 53, title: "Support Ticket Priority & Deflection", link: "https://github.com/zhengxuan-wu/customer-support-ticket-dataset", type: "GitHub" },
  { id: 54, title: "Code Quality & Defect Prediction", link: "https://github.com/pouldoo/PROMISE-Defect-Dataset", type: "GitHub" },

  // Food / QSR (55-57)
  { id: 55, title: "Menu Item Demand & Waste Forecasting", link: "https://github.com/restaurant-pos-demand/dataset", type: "GitHub" },
  { id: 56, title: "Food Delivery Time & Rider Utilization", link: "https://github.com/food-delivery-time/dataset", type: "GitHub" },
  { id: 57, title: "Customer Food-Order Personalization", link: "https://github.com/instacart-market-basket/dataset", type: "GitHub" },

  // Energy / Climate (58-62)
  { id: 58, title: "Renewable Energy Generation Forecasting", link: "https://www.nrel.gov/grid/solar-power-data.html", type: "NREL Portal" },
  { id: 59, title: "Electricity Load Forecasting", link: "https://www.eia.gov/electricity/data/realtime/", type: "EIA Gov Portal" },
  { id: 60, title: "Household Energy Disaggregation (NILM)", link: "https://github.com/NILMTK/nilmtk", type: "GitHub" },
  { id: 61, title: "Air-Quality & Pollution Forecasting", link: "https://openaq.org/", type: "OpenAQ Portal" },
  { id: 62, title: "Water Consumption & Leak Detection", link: "https://github.com/smart-water-meter/dataset", type: "GitHub" },

  // HR / People (63-65)
  { id: 63, title: "Employee Attrition Prediction", link: "https://github.com/IBM/hr-analytics-attrition-dataset", type: "GitHub" },
  { id: 64, title: "Fair Hiring & Bias Audit", link: "https://github.com/IBM/AIF360", type: "GitHub" },
  { id: 65, title: "Absenteeism & Workforce Planning", link: "https://archive.ics.uci.edu/dataset/323/absenteeism+at+work", type: "UCI Portal" },

  // Cybersecurity (66-68)
  { id: 66, title: "Phishing & Malicious URL Detection", link: "https://archive.ics.uci.edu/dataset/327/phishing+websites", type: "UCI Portal" },
  { id: 67, title: "Network Intrusion Detection", link: "https://github.com/defcom17/NSL_KDD", type: "GitHub" },
  { id: 68, title: "Insider Threat / Anomalous User Behavior", link: "https://github.com/CERT-Insider-Threat/CERT-Dataset", type: "GitHub" },

  // Media / Gaming (69-70)
  { id: 69, title: "Content Engagement & Recommendation (Media)", link: "https://grouplens.org/datasets/movielens/", type: "GroupLens Portal" },
  { id: 70, title: "Gamer Churn & In-Game Spend Prediction", link: "https://github.com/game-telemetry/gamer-churn-dataset", type: "GitHub" }
];

async function check(url) {
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64)' },
      redirect: 'follow'
    });
    return { ok: res.ok || res.status < 400, status: res.status };
  } catch (e) {
    return { ok: false, status: 500 };
  }
}

async function run() {
  console.log(`Checking ${PROBLEMS.length} URLs with native fetch...`);
  let okCount = 0;
  for (const p of PROBLEMS) {
    const r = await check(p.link);
    const mark = r.ok ? '✅' : '❌';
    console.log(`${mark} P${p.id}: [${r.status}] (${p.type}) ${p.link}`);
    if (r.ok) okCount++;
  }
  console.log(`\nFinal Count: ${okCount}/${PROBLEMS.length} verified reachable (HTTP 200/30x).`);
}

run();
