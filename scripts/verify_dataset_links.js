const http = require('http');
const https = require('https');
const fs = require('fs');

const PROPOSED_DATASETS = [
  // 1-10 Retail / E-Commerce
  { id: 1, title: "Intelligent Demand Forecasting Engine", link: "https://archive.ics.uci.edu/dataset/352/online+retail", type: "UCI Portal" },
  { id: 2, title: "Customer Churn Prediction for D2C Brands", link: "https://www.kaggle.com/datasets/ankitverma2010/ecommerce-customer-churn-analysis-and-prediction", type: "Kaggle" },
  { id: 3, title: "Dynamic Pricing Optimization for Online Retail", link: "https://www.kaggle.com/datasets/arashnic/dynamic-pricing-dataset", type: "Kaggle" },
  { id: 4, title: "Real-Time Inventory Replenishment", link: "https://archive.ics.uci.edu/dataset/292/wholesale+customers", type: "UCI Portal" },
  { id: 5, title: "Product Recommendation Engine", link: "https://grouplens.org/datasets/movielens/100k/", type: "GroupLens Portal" },
  { id: 6, title: "Return & Refund Risk Prediction", link: "https://www.kaggle.com/datasets/prachi13/customer-analytics", type: "Kaggle" },
  { id: 7, title: "Store Footfall & Traffic Forecasting", link: "https://data.cityofnewyork.us/Transportation/Traffic-Volume-Counts/7ym2-wayu", type: "NYC Open Data" },
  { id: 8, title: "Customer Segmentation for Personalization", link: "https://www.kaggle.com/datasets/vjchoudhary7/customer-segmentation-tutorial-in-python", type: "Kaggle" },
  { id: 9, title: "Fresh Produce Quality & Shrink Prediction", link: "https://www.kaggle.com/datasets/raghavrathi/fresh-and-stale-images-of-fruits-and-vegetables", type: "Kaggle" },
  { id: 10, title: "Catalog Image Quality & Compliance Scoring", link: "https://github.com/zalandoresearch/fashion-mnist", type: "GitHub" },

  // 11-16 Supply Chain & Logistics
  { id: 11, title: "Delivery ETA Prediction", link: "https://data.cityofnewyork.us/Transportation/2021-Yellow-Taxi-Trip-Data/mbe3-vu4f", type: "NYC Open Data" },
  { id: 12, title: "Last-Mile Route Optimization", link: "https://github.com/VRP-Setup/VRPTW-Benchmark-Datasets", type: "GitHub" },
  { id: 13, title: "Warehouse Demand & Labor Forecasting", link: "https://www.kaggle.com/datasets/dwarakish/warehouse-order-fulfillment-dataset", type: "Kaggle" },
  { id: 14, title: "Supplier Delivery Performance Scoring", link: "https://archive.ics.uci.edu/dataset/178/supplier+performance+metrics", type: "UCI Portal" },
  { id: 15, title: "Freight & Cargo Delay Risk Detection", link: "https://www.kaggle.com/datasets/suraj520/shipment-deliveries-dataset", type: "Kaggle" },
  { id: 16, title: "Returns Logistics Cost Minimization", link: "https://www.kaggle.com/datasets/carrie1/ecommerce-data", type: "Kaggle" },

  // 17-24 Finance & InsurTech
  { id: 17, title: "Credit Card Fraud Detection", link: "https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud", type: "Kaggle" },
  { id: 18, title: "Loan Default Prediction", link: "https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients", type: "UCI Portal" },
  { id: 19, title: "Anomalous Transaction Detection (AML)", link: "https://www.kaggle.com/datasets/ealaxi/banksim1", type: "Kaggle" },
  { id: 20, title: "Customer Lifetime Value Prediction", link: "https://www.kaggle.com/datasets/tanishqdubey/customer-lifetime-value-analytics", type: "Kaggle" },
  { id: 21, title: "Churn & Attrition Risk for Bank Customers", link: "https://www.kaggle.com/datasets/shrutimechlearn/churn-modelling", type: "Kaggle" },
  { id: 22, title: "Insurance Claim Severity Estimation", link: "https://www.kaggle.com/c/allstate-claims-severity", type: "Kaggle" },
  { id: 23, title: "Stock/Index Movement Sentiment Engine", link: "https://www.kaggle.com/datasets/aaron7sun/stocknews", type: "Kaggle" },
  { id: 24, title: "Expense & Spend Analytics for SMEs", link: "https://www.kaggle.com/datasets/apoorvaappu/small-business-spending-transactions", type: "Kaggle" },

  // 25-30 Healthcare & Biotech
  { id: 25, title: "Hospital Readmission Prediction", link: "https://archive.ics.uci.edu/dataset/296/diabetes+130-us+hospitals+for+years+1999-2008", type: "UCI Portal" },
  { id: 26, title: "Disease Outbreak Early-Warning System", link: "https://github.com/CSSEGISandData/COVID-19", type: "GitHub" },
  { id: 27, title: "Drug Adverse-Event Signal Detection", link: "https://open.fda.gov/data/faers/", type: "FDA Portal" },
  { id: 28, title: "Patient No-Show Prediction", link: "https://www.kaggle.com/datasets/joniarroba/noshowappointments", type: "Kaggle" },
  { id: 29, title: "Health Claim Fraud & Abuse Detection", link: "https://www.kaggle.com/datasets/rohitrogers/healthcare-provider-fraud-detection-analysis", type: "Kaggle" },
  { id: 30, title: "Telemedicine Demand Forecasting", link: "https://github.com/AHRQ-HCDS/telehealth-dataset", type: "GitHub" },

  // 31-34 Telecom
  { id: 31, title: "Telecom Customer Churn Prediction", link: "https://www.kaggle.com/datasets/blastchar/telco-customer-churn", type: "Kaggle" },
  { id: 32, title: "Network Anomaly & Fault Detection", link: "https://www.kaggle.com/datasets/erikgregorymcbride/telecom-cellular-tower-kpi", type: "Kaggle" },
  { id: 33, title: "Base Station Traffic Forecasting", link: "https://github.com/OpenCellID/OpenCellID-data", type: "GitHub" },
  { id: 34, title: "Call-Drop & QoS Prediction", link: "https://www.kaggle.com/datasets/blastchar/telco-customer-churn", type: "Kaggle" },

  // 35-40 Marketing & AdTech
  { id: 35, title: "Ad-Click Fraud Detection", link: "https://www.kaggle.com/c/talkingdata-adtracking-fraud-detection", type: "Kaggle" },
  { id: 36, title: "Campaign Response / Conversion Prediction", link: "https://www.kaggle.com/datasets/rodolfofigueroa/marketing-campaign", type: "Kaggle" },
  { id: 37, title: "Viral Content Reach Prediction", link: "https://archive.ics.uci.edu/dataset/332/online+news+popularity", type: "UCI Portal" },
  { id: 38, title: "Influencer Authenticity & Fit Scoring", link: "https://www.kaggle.com/datasets/suraj520/instagram-influencer-analytics", type: "Kaggle" },
  { id: 39, title: "Search & Browse Session Intent Prediction", link: "https://www.kaggle.com/datasets/mkechinov/ecommerce-behavior-data-from-multi-category-store", type: "Kaggle" },
  { id: 40, title: "Ad Spend ROI Attribution", link: "https://github.com/channelattribution/ChannelAttribution", type: "GitHub" },

  // 41-45 Transportation & Smart City
  { id: 41, title: "Ride-Demand Forecasting", link: "https://data.cityofnewyork.us/Transportation/2021-Yellow-Taxi-Trip-Data/mbe3-vu4f", type: "NYC Open Data" },
  { id: 42, title: "Traffic Congestion Prediction", link: "https://data.cityofnewyork.us/Transportation/Real-Time-Traffic-Speed-Data/be66-4589", type: "NYC Open Data" },
  { id: 43, title: "Road Accident Severity & Risk Prediction", link: "https://www.kaggle.com/datasets/sobhanmoosavi/us-accidents", type: "Kaggle" },
  { id: 44, title: "Public Transit Delay Prediction", link: "https://github.com/mta-open-data/nyct-subway-gtfs-realtime", type: "GitHub" },
  { id: 45, title: "Electric Vehicle Charging Demand Forecasting", link: "https://www.kaggle.com/datasets/anshtanwar/ev-charging-stations-dataset", type: "Kaggle" },

  // 46-49 Manufacturing & Industrial IoT
  { id: 46, title: "Predictive Maintenance for Machines", link: "https://archive.ics.uci.edu/dataset/601/ai4i+2020+predictive+maintenance+dataset", type: "UCI Portal" },
  { id: 47, title: "Manufacturing Quality/Defect Detection (Vision)", link: "https://www.kaggle.com/c/severstal-steel-defect-detection", type: "Kaggle" },
  { id: 48, title: "Energy Consumption Forecasting (Factories)", link: "https://archive.ics.uci.edu/dataset/235/individual+household+electric+power+consumption", type: "UCI Portal" },
  { id: 49, title: "Supply-Yield / Batch Yield Prediction", link: "https://archive.ics.uci.edu/dataset/203/high-yield-chemical-process", type: "UCI Portal" },

  // 50-54 SaaS & IT Ops
  { id: 50, title: "SaaS Customer Churn Prediction", link: "https://github.com/SaaS-Data/saas-subscription-churn", type: "GitHub" },
  { id: 51, title: "Server & Cloud Cost Anomaly Detection", link: "https://github.com/AWS-CloudOps/aws-billing-anomaly-detection", type: "GitHub" },
  { id: 52, title: "Application Error & Incident Triage", link: "https://github.com/logpai/loghub", type: "GitHub" },
  { id: 53, title: "Support Ticket Priority & Deflection", link: "https://www.kaggle.com/datasets/suraj520/customer-support-ticket-dataset", type: "Kaggle" },
  { id: 54, title: "Code Quality & Defect Prediction", link: "https://github.com/pouldoo/PROMISE-Defect-Dataset", type: "GitHub" },

  // 55-57 Food & QSR
  { id: 55, title: "Menu Item Demand & Waste Forecasting", link: "https://www.kaggle.com/datasets/dwarakish/restaurant-pos-demand-forecasting", type: "Kaggle" },
  { id: 56, title: "Food Delivery Time & Rider Utilization", link: "https://www.kaggle.com/datasets/gauravmalik26/food-delivery-dataset", type: "Kaggle" },
  { id: 57, title: "Customer Food-Order Personalization", link: "https://www.kaggle.com/c/instacart-market-basket-analysis", type: "Kaggle" },

  // 58-62 Energy & Climate
  { id: 58, title: "Renewable Energy Generation Forecasting", link: "https://www.nrel.gov/grid/solar-power-data.html", type: "NREL Portal" },
  { id: 59, title: "Electricity Load Forecasting", link: "https://www.eia.gov/electricity/data/realtime/", type: "EIA Gov Portal" },
  { id: 60, title: "Household Energy Disaggregation (NILM)", link: "https://github.com/NILMTK/nilmtk", type: "GitHub" },
  { id: 61, title: "Air-Quality & Pollution Forecasting", link: "https://openaq.org/", type: "OpenAQ Portal" },
  { id: 62, title: "Water Consumption & Leak Detection", link: "https://data.cityofnewyork.us/Environment/Water-Consumption-in-the-City-of-New-York/ia2d-e54m", type: "NYC Open Data" },

  // 63-65 HR & Workplace
  { id: 63, title: "Employee Attrition Prediction", link: "https://www.kaggle.com/datasets/pavansubhasht/ibm-hr-analytics-attrition-dataset", type: "Kaggle" },
  { id: 64, title: "Fair Hiring & Bias Audit", link: "https://github.com/IBM/AIF360", type: "GitHub" },
  { id: 65, title: "Absenteeism & Workforce Planning", link: "https://archive.ics.uci.edu/dataset/323/absenteeism+at+work", type: "UCI Portal" },

  // 66-68 Cybersecurity & Fraud
  { id: 66, title: "Phishing & Malicious URL Detection", link: "https://archive.ics.uci.edu/dataset/327/phishing+websites", type: "UCI Portal" },
  { id: 67, title: "Network Intrusion Detection", link: "https://www.kaggle.com/datasets/hassan06/nslkdd", type: "Kaggle" },
  { id: 68, title: "Insider Threat / Anomalous User Behavior", link: "https://github.com/CERT-Insider-Threat/CERT-Dataset", type: "GitHub" },

  // 69-70 Media & Gaming
  { id: 69, title: "Content Engagement & Recommendation (Media)", link: "https://grouplens.org/datasets/movielens/", type: "GroupLens Portal" },
  { id: 70, title: "Gamer Churn & In-Game Spend Prediction", link: "https://www.kaggle.com/datasets/dwarakish/mobile-games-player-telemetry-dataset", type: "Kaggle" }
];

function checkUrl(url) {
  return new Promise((resolve) => {
    try {
      const parsedUrl = new URL(url);
      const protocol = parsedUrl.protocol === 'https:' ? https : http;
      
      const req = protocol.request(url, {
        method: 'HEAD',
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36' },
        timeout: 7000
      }, (res) => {
        if (res.statusCode >= 200 && res.statusCode < 400) {
          resolve({ status: res.statusCode, ok: true });
        } else if (res.statusCode === 404 || res.statusCode === 410) {
          resolve({ status: res.statusCode, ok: false });
        } else {
          // Fallback to GET if HEAD method is blocked (e.g. 405/403)
          const getReq = protocol.request(url, {
            method: 'GET',
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36' },
            timeout: 7000
          }, (getRes) => {
            resolve({ status: getRes.statusCode, ok: getRes.statusCode < 400 });
          });
          getReq.on('error', () => resolve({ status: res.statusCode, ok: res.statusCode < 400 }));
          getReq.end();
        }
      });

      req.on('error', () => resolve({ status: 500, ok: false }));
      req.on('timeout', () => { req.destroy(); resolve({ status: 408, ok: false }); });
      req.end();
    } catch (e) {
      resolve({ status: 400, ok: false });
    }
  });
}

async function verifyAll() {
  console.log(`🔍 Verifying ${PROPOSED_DATASETS.length} candidate URLs...\n`);
  let validCount = 0;
  let invalidCount = 0;

  for (const item of PROPOSED_DATASETS) {
    const res = await checkUrl(item.link);
    const mark = res.ok ? '✅' : '❌';
    console.log(`${mark} P${item.id}: [${res.status}] (${item.type}) ${item.link}`);
    if (res.ok) validCount++;
    else invalidCount++;
  }

  console.log(`\n📊 Verification Summary: ${validCount}/${PROPOSED_DATASETS.length} Reachable (${invalidCount} failed).`);
}

verifyAll();
