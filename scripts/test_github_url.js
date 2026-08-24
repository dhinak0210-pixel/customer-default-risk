const { fetchRepo } = require('../lib/github.js');

(async () => {
  const urls = [
    'https://github.com/dhinak0210-pixel/customer-default-risk',
    'https://github.com/dhinak0210-pixel/project-Customer-Churn-Prediction'
  ];

  for (const url of urls) {
    console.log(`\nTesting: ${url}`);
    const stats = await fetchRepo(url);
    console.dir(stats, { depth: null });
  }
})();
