import puppeteer from '@cloudflare/puppeteer';

/**
 * Cloudflare Browser Rendering Worker API
 * Exposes POST /render endpoint to perform automated headless browser evaluations.
 */
export default {
  async fetch(request, env, ctx) {
    const urlObj = new URL(request.url);

    // Handle CORS Preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
      });
    }

    // Only handle POST /render or POST /
    if (request.method !== 'POST' || (urlObj.pathname !== '/render' && urlObj.pathname !== '/')) {
      return new Response(JSON.stringify({ error: 'Endpoint not found. Send POST /render with { url }.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      });
    }

    let reqBody;
    try {
      reqBody = await request.json();
    } catch (e) {
      return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      });
    }

    const targetUrl = reqBody?.url;
    if (!targetUrl || typeof targetUrl !== 'string' || !targetUrl.startsWith('http')) {
      return new Response(JSON.stringify({ error: 'Valid "url" string starting with http:// or https:// is required.' }), {
        status: 200, // Return 200 so caller never crashes
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      });
    }

    console.log(`🌐 [Cloudflare Worker] Starting browser render for URL: "${targetUrl}"`);
    const screenshots = [];
    const consoleErrors = [];

    let browser = null;
    try {
      // Launch browser using Cloudflare Browser Rendering binding
      browser = await puppeteer.launch(env.MYBROWSER || env.BROWSER);
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 800 });

      // Collect console errors
      page.on('console', msg => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text().substring(0, 300));
        }
      });

      // Navigate to page with timeout
      const navStart = Date.now();
      await page.goto(targetUrl, { waitUntil: 'networkidle2', timeout: 35000 }).catch(async () => {
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {});
      });
      const loadMs = Date.now() - navStart;

      const title = await page.title();
      const finalUrl = page.url();

      // Screenshot 1: Initial Page Load
      try {
        const imgBuffer = await page.screenshot({ type: 'jpeg', quality: 70 });
        const base64Data = imgBuffer.toString('base64');
        screenshots.push({
          label: 'Initial Page Load',
          dataUrl: `data:image/jpeg;base64,${base64Data}`
        });
      } catch (e) {
        console.warn(`[Worker] Initial screenshot error: ${e.message}`);
      }

      // Safe Human Interactions (Max 2 non-destructive actions)
      const DENYLIST = ['delete', 'remove', 'destroy', 'drop', 'purge', 'pay', 'buy', 'checkout', 'subscribe', 'submit', 'logout', 'sign out'];

      // 1. Fill first visible input with neutral value
      try {
        const inputs = await page.$$('input:not([type="hidden"]), textarea');
        for (const input of inputs.slice(0, 2)) {
          if (await input.isIntersectingViewport()) {
            await input.type('Sample Analytics Input');
            break;
          }
        }
      } catch (e) {}

      // 2. Click first visible primary button
      try {
        const buttons = await page.$$('button, a.btn, [role="button"]');
        for (const btn of buttons.slice(0, 4)) {
          const txt = (await (await btn.getProperty('innerText')).jsonValue() || '').toLowerCase().trim();
          const isDangerous = DENYLIST.some(d => txt.includes(d));
          if (!isDangerous && txt.length > 0) {
            await btn.click().catch(() => {});
            await new Promise(r => setTimeout(r, 1000));
            
            // Screenshot 2: Post-Interaction State
            const postBuffer = await page.screenshot({ type: 'jpeg', quality: 70 });
            screenshots.push({
              label: `After Interaction (${txt.substring(0, 30)})`,
              dataUrl: `data:image/jpeg;base64,${postBuffer.toString('base64')}`
            });
            break;
          }
        }
      } catch (e) {}

      await browser.close();

      return new Response(JSON.stringify({
        title: title || 'Demo Application',
        finalUrl: finalUrl || targetUrl,
        loadMs: loadMs,
        screenshots: screenshots,
        consoleErrors: consoleErrors
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      });

    } catch (err) {
      console.error(`❌ [Cloudflare Worker Error] Render failed: ${err.message}`);
      if (browser) {
        await browser.close().catch(() => {});
      }

      // Return 200 with error object so caller never crashes
      return new Response(JSON.stringify({
        error: err.message || 'Browser rendering failed or timed out.'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      });
    }
  }
};
