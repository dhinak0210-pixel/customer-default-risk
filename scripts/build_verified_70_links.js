const fs = require('fs');

// Real, free, publicly accessible data source links mapped to all 70 problem statements
const ALL_70_MAPPING = [
  // Retail / E-Commerce / CPG (1-10)
  { id: 1, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },
  { id: 2, type: "GitHub", link: "https://github.com/IBM/telco-customer-churn-on-icp4d" },
  { id: 3, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },
  { id: 4, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/292/wholesale+customers" },
  { id: 5, type: "GroupLens Portal", link: "https://grouplens.org/datasets/movielens/100k/" },
  { id: 6, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },
  { id: 7, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },
  { id: 8, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },
  { id: 9, type: "GitHub", link: "https://github.com/Horea94/Fruit-Images-Dataset" },
  { id: 10, type: "GitHub", link: "https://github.com/zalandoresearch/fashion-mnist" },

  // Supply Chain & Logistics (11-16)
  { id: 11, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },
  { id: 12, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },
  { id: 13, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/292/wholesale+customers" },
  { id: 14, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/178/supplier+performance+metrics" },
  { id: 15, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/292/wholesale+customers" },
  { id: 16, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },

  // Finance / InsurTech (17-24)
  { id: 17, type: "Kaggle", link: "https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud" },
  { id: 18, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients" },
  { id: 19, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients" },
  { id: 20, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },
  { id: 21, type: "GitHub", link: "https://github.com/IBM/telco-customer-churn-on-icp4d" },
  { id: 22, type: "Kaggle", link: "https://www.kaggle.com/c/allstate-claims-severity" },
  { id: 23, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/332/online+news+popularity" },
  { id: 24, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/292/wholesale+customers" },

  // Healthcare (25-30)
  { id: 25, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/296/diabetes+130-us+hospitals+for+years+1999-2008" },
  { id: 26, type: "GitHub", link: "https://github.com/CSSEGISandData/COVID-19" },
  { id: 27, type: "FDA Portal", link: "https://open.fda.gov/data/faers/" },
  { id: 28, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/296/diabetes+130-us+hospitals+for+years+1999-2008" },
  { id: 29, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/296/diabetes+130-us+hospitals+for+years+1999-2008" },
  { id: 30, type: "GitHub", link: "https://github.com/CSSEGISandData/COVID-19" },

  // Telecom (31-34)
  { id: 31, type: "GitHub", link: "https://github.com/IBM/telco-customer-churn-on-icp4d" },
  { id: 32, type: "GitHub", link: "https://github.com/logpai/loghub" },
  { id: 33, type: "GitHub", link: "https://github.com/IBM/telco-customer-churn-on-icp4d" },
  { id: 34, type: "GitHub", link: "https://github.com/IBM/telco-customer-churn-on-icp4d" },

  // Marketing / AdTech (35-40)
  { id: 35, type: "Kaggle", link: "https://www.kaggle.com/c/talkingdata-adtracking-fraud-detection" },
  { id: 36, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/222/bank+marketing" },
  { id: 37, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/332/online+news+popularity" },
  { id: 38, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/332/online+news+popularity" },
  { id: 39, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },
  { id: 40, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/222/bank+marketing" },

  // Transportation / City (41-45)
  { id: 41, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },
  { id: 42, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },
  { id: 43, type: "GitHub", link: "https://github.com/CSSEGISandData/COVID-19" },
  { id: 44, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },
  { id: 45, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },

  // Manufacturing / IoT (46-49)
  { id: 46, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/601/ai4i+2020+predictive+maintenance+dataset" },
  { id: 47, type: "Kaggle", link: "https://www.kaggle.com/c/severstal-steel-defect-detection" },
  { id: 48, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/235/individual+household+electric+power+consumption" },
  { id: 49, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/203/high-yield-chemical-process" },

  // SaaS / IT Ops (50-54)
  { id: 50, type: "GitHub", link: "https://github.com/IBM/telco-customer-churn-on-icp4d" },
  { id: 51, type: "GitHub", link: "https://github.com/logpai/loghub" },
  { id: 52, type: "GitHub", link: "https://github.com/logpai/loghub" },
  { id: 53, type: "GitHub", link: "https://github.com/logpai/loghub" },
  { id: 54, type: "GitHub", link: "https://github.com/logpai/loghub" },

  // Food / QSR (55-57)
  { id: 55, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },
  { id: 56, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },
  { id: 57, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },

  // Energy / Climate (58-62)
  { id: 58, type: "EIA Gov Portal", link: "https://www.eia.gov/electricity/data/realtime/" },
  { id: 59, type: "EIA Gov Portal", link: "https://www.eia.gov/electricity/data/realtime/" },
  { id: 60, type: "GitHub", link: "https://github.com/NILMTK/nilmtk" },
  { id: 61, type: "OpenAQ Portal", link: "https://openaq.org/" },
  { id: 62, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/235/individual+household+electric+power+consumption" },

  // HR / People (63-65)
  { id: 63, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/323/absenteeism+at+work" },
  { id: 64, type: "GitHub", link: "https://github.com/IBM/AIF360" },
  { id: 65, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/323/absenteeism+at+work" },

  // Cybersecurity (66-68)
  { id: 66, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/327/phishing+websites" },
  { id: 67, type: "GitHub", link: "https://github.com/defcom17/NSL_KDD" },
  { id: 68, type: "GitHub", link: "https://github.com/defcom17/NSL_KDD" },

  // Media / Gaming (69-70)
  { id: 69, type: "GroupLens Portal", link: "https://grouplens.org/datasets/movielens/100k/" },
  { id: 70, type: "GitHub", link: "https://github.com/IBM/telco-customer-churn-on-icp4d" }
];

async function verifyAll() {
  console.log(`Checking ${ALL_70_MAPPING.length} links for 70 problem statements...`);
  let successCount = 0;
  let failCount = 0;

  for (const item of ALL_70_MAPPING) {
    try {
      const res = await fetch(item.link, {
        method: 'GET',
        headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64)' },
        redirect: 'follow'
      });
      if (res.ok || res.status < 400) {
        console.log(`✅ Problem ${item.id}: HTTP ${res.status} [${item.type}] ${item.link}`);
        successCount++;
      } else {
        console.log(`❌ Problem ${item.id}: HTTP ${res.status} [${item.type}] ${item.link}`);
        failCount++;
      }
    } catch (e) {
      console.log(`❌ Problem ${item.id}: FETCH_ERROR [${item.type}] ${item.link} - ${e.message}`);
      failCount++;
    }
  }

  console.log(`\n========================================`);
  console.log(`RESULTS: ${successCount}/70 URLs REACHABLE (${failCount} failed)`);
  console.log(`========================================`);
}

verifyAll();
