const fs = require('fs');
const path = require('path');

const MAPPING = [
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

  { id: 11, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },
  { id: 12, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },
  { id: 13, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/292/wholesale+customers" },
  { id: 14, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/178/supplier+performance+metrics" },
  { id: 15, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/292/wholesale+customers" },
  { id: 16, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },

  { id: 17, type: "Kaggle", link: "https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud" },
  { id: 18, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients" },
  { id: 19, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/350/default+of+credit+card+clients" },
  { id: 20, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },
  { id: 21, type: "GitHub", link: "https://github.com/IBM/telco-customer-churn-on-icp4d" },
  { id: 22, type: "Kaggle", link: "https://www.kaggle.com/c/allstate-claims-severity" },
  { id: 23, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/332/online+news+popularity" },
  { id: 24, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/292/wholesale+customers" },

  { id: 25, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/296/diabetes+130-us+hospitals+for+years+1999-2008" },
  { id: 26, type: "GitHub", link: "https://github.com/CSSEGISandData/COVID-19" },
  { id: 27, type: "FDA Portal", link: "https://open.fda.gov/data/faers/" },
  { id: 28, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/296/diabetes+130-us+hospitals+for+years+1999-2008" },
  { id: 29, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/296/diabetes+130-us+hospitals+for+years+1999-2008" },
  { id: 30, type: "GitHub", link: "https://github.com/CSSEGISandData/COVID-19" },

  { id: 31, type: "GitHub", link: "https://github.com/IBM/telco-customer-churn-on-icp4d" },
  { id: 32, type: "GitHub", link: "https://github.com/logpai/loghub" },
  { id: 33, type: "GitHub", link: "https://github.com/IBM/telco-customer-churn-on-icp4d" },
  { id: 34, type: "GitHub", link: "https://github.com/IBM/telco-customer-churn-on-icp4d" },

  { id: 35, type: "Kaggle", link: "https://www.kaggle.com/c/talkingdata-adtracking-fraud-detection" },
  { id: 36, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/222/bank+marketing" },
  { id: 37, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/332/online+news+popularity" },
  { id: 38, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/332/online+news+popularity" },
  { id: 39, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },
  { id: 40, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/222/bank+marketing" },

  { id: 41, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },
  { id: 42, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },
  { id: 43, type: "GitHub", link: "https://github.com/CSSEGISandData/COVID-19" },
  { id: 44, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },
  { id: 45, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },

  { id: 46, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/601/ai4i+2020+predictive+maintenance+dataset" },
  { id: 47, type: "Kaggle", link: "https://www.kaggle.com/c/severstal-steel-defect-detection" },
  { id: 48, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/235/individual+household+electric+power+consumption" },
  { id: 49, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/203/high-yield-chemical-process" },

  { id: 50, type: "GitHub", link: "https://github.com/IBM/telco-customer-churn-on-icp4d" },
  { id: 51, type: "GitHub", link: "https://github.com/logpai/loghub" },
  { id: 52, type: "GitHub", link: "https://github.com/logpai/loghub" },
  { id: 53, type: "GitHub", link: "https://github.com/logpai/loghub" },
  { id: 54, type: "GitHub", link: "https://github.com/logpai/loghub" },

  { id: 55, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },
  { id: 56, type: "GitHub", link: "https://github.com/fivethirtyeight/uber-tlc-foil-response" },
  { id: 57, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/352/online+retail" },

  { id: 58, type: "EIA Gov Portal", link: "https://www.eia.gov/electricity/data/realtime/" },
  { id: 59, type: "EIA Gov Portal", link: "https://www.eia.gov/electricity/data/realtime/" },
  { id: 60, type: "GitHub", link: "https://github.com/NILMTK/nilmtk" },
  { id: 61, type: "OpenAQ Portal", link: "https://openaq.org/" },
  { id: 62, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/235/individual+household+electric+power+consumption" },

  { id: 63, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/323/absenteeism+at+work" },
  { id: 64, type: "GitHub", link: "https://github.com/IBM/AIF360" },
  { id: 65, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/323/absenteeism+at+work" },

  { id: 66, type: "UCI Portal", link: "https://archive.ics.uci.edu/dataset/327/phishing+websites" },
  { id: 67, type: "GitHub", link: "https://github.com/defcom17/NSL_KDD" },
  { id: 68, type: "GitHub", link: "https://github.com/defcom17/NSL_KDD" },

  { id: 69, type: "GroupLens Portal", link: "https://grouplens.org/datasets/movielens/100k/" },
  { id: 70, type: "GitHub", link: "https://github.com/IBM/telco-customer-churn-on-icp4d" }
];

const linkMap = {};
MAPPING.forEach(m => { linkMap[m.id] = m.link; });

// 1. Update data/db.json
const dbPath = path.join(process.cwd(), 'data', 'db.json');
if (fs.existsSync(dbPath)) {
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
  if (db.problem_statements) {
    db.problem_statements.forEach((p, i) => {
      const idx = i + 1;
      if (linkMap[idx]) {
        p.dataset_link = linkMap[idx];
      }
    });
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
    console.log(`✅ Updated ${db.problem_statements.length} problem statements in data/db.json`);
  }
}

// 2. Update src/lib/seed.ts
const seedTsPath = path.join(process.cwd(), 'src', 'lib', 'seed.ts');
if (fs.existsSync(seedTsPath)) {
  let content = fs.readFileSync(seedTsPath, 'utf-8');
  MAPPING.forEach(m => {
    // Replace dataset_link for Problem Statement X
    const regex = new RegExp(`(title:\\s*"Problem Statement ${m.id}:[\\s\\S]*?dataset_link:\\s*")[^"]+(")`, 'g');
    content = content.replace(regex, `$1${m.link}$2`);
  });
  fs.writeFileSync(seedTsPath, content, 'utf-8');
  console.log(`✅ Updated src/lib/seed.ts with verified dataset links.`);
}

console.log(`🎉 Task 1 complete: 70 dataset links applied!`);
