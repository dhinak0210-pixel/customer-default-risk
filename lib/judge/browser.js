/**
 * Shared Playwright Browser Singleton Instance Manager
 */

let browserInstance = null;
let isLaunching = false;

/**
 * Gets or initializes the shared Chromium Playwright browser singleton.
 */
export async function getBrowser(options = {}) {
  if (browserInstance) return browserInstance;
  if (isLaunching) {
    // Wait for in-flight launch
    for (let i = 0; i < 20; i++) {
      await new Promise(r => setTimeout(r, 250));
      if (browserInstance) return browserInstance;
    }
  }

  isLaunching = true;
  try {
    const nodeMajor = parseInt(process.versions.node.split('.')[0], 10);
    if (nodeMajor < 20) {
      console.warn(`⚠️ [Playwright Manager] Node.js version is ${process.version} (< 20). Falling back to HTTP Inspector for live demo testing.`);
      return null;
    }

    const { chromium } = await import('playwright');
    browserInstance = await chromium.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--no-first-run',
        '--no-zygote'
      ]
    });

    console.log('🌐 [Playwright Manager] Shared Chromium browser instance launched successfully.');
    return browserInstance;
  } catch (err) {
    console.warn(`⚠️ [Playwright Manager] Could not launch Playwright browser (${err.message}). Falling back to HTTP Inspector.`);
    return null;
  } finally {
    isLaunching = false;
  }
}

/**
 * Creates a new browser context with standard viewport and timeout defaults.
 */
export async function createPage(options = {}) {
  const browser = await getBrowser(options);
  if (!browser) return null;

  const isMobile = options.isMobile || false;
  const viewport = isMobile ? { width: 375, height: 667 } : { width: 1280, height: 800 };

  const context = await browser.newContext({
    viewport,
    userAgent: isMobile 
      ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Mobile/15E148 Safari/604.1'
      : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  });

  const page = await context.newPage();
  page.setDefaultTimeout(options.timeoutMs || 45000);
  page.setDefaultNavigationTimeout(options.timeoutMs || 45000);

  // Resource optimization: block heavy video/media requests
  if (options.blockMedia !== false) {
    await page.route('**/*', (route) => {
      const type = route.request().resourceType();
      if (type === 'media' || type === 'font') {
        route.abort();
      } else {
        route.continue();
      }
    });
  }

  return { context, page };
}

/**
 * Closes the shared Playwright browser instance.
 */
export async function closeBrowser() {
  if (browserInstance) {
    try {
      await browserInstance.close();
      console.log('🌐 [Playwright Manager] Shared Chromium browser instance closed.');
    } catch (e) {
      console.error('Error closing browser instance:', e);
    } finally {
      browserInstance = null;
    }
  }
}

process.on('exit', () => {
  closeBrowser().catch(() => {});
});
