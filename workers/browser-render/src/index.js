import { launch } from "@cloudflare/playwright";

export default {
  async fetch(request, env, ctx) {
    const urlObj = new URL(request.url);

    // Handle CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    if (request.method !== "POST" || urlObj.pathname !== "/render") {
      return new Response(JSON.stringify({ error: "Route not found. Use POST /render" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const headers = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    };

    let targetUrl;
    try {
      const body = await request.json();
      targetUrl = body.url;
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid JSON body. Required format: { \"url\": \"https://...\" }" }),
        { status: 200, headers }
      );
    }

    if (!targetUrl || typeof targetUrl !== "string") {
      return new Response(
        JSON.stringify({ error: "Missing 'url' string parameter in request body." }),
        { status: 200, headers }
      );
    }

    // Check for localhost / local network / auth URLs
    const lowerUrl = targetUrl.toLowerCase();
    if (
      lowerUrl.includes("localhost") ||
      lowerUrl.includes("127.0.0.1") ||
      lowerUrl.includes("0.0.0.0") ||
      lowerUrl.includes("192.168.") ||
      lowerUrl.includes("10.") ||
      lowerUrl.includes("172.16.")
    ) {
      return new Response(
        JSON.stringify({
          error: "blocked",
          reason: "Localhost and internal private network URLs are prohibited.",
          screenshots: [],
        }),
        { status: 200, headers }
      );
    }

    let browser;
    const startTime = Date.now();
    const consoleErrors = [];
    const screenshots = [];

    try {
      // Launch browser via Cloudflare Browser Rendering binding
      browser = await launch(env.BROWSER, { keep_alive: 60000 });
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        userAgent:
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 CloudflareBrowserAgent/1.0",
      });

      const page = await context.newPage();

      // Collect console errors
      page.on("console", (msg) => {
        if (msg.type() === "error") {
          consoleErrors.push(msg.text());
        }
      });

      // Block heavy media/fonts for speed unless necessary
      await page.route("**/*", (route) => {
        const resourceType = route.request().resourceType();
        if (["media", "font"].includes(resourceType)) {
          return route.abort();
        }
        return route.continue();
      });

      // Navigate to target URL with 40s timeout
      await page.goto(targetUrl, {
        waitUntil: "networkidle",
        timeout: 40000,
      });

      const title = await page.title();
      const finalUrl = page.url();
      const loadMs = Date.now() - startTime;

      // Initial Page Screenshot
      const initialBuffer = await page.screenshot({ fullPage: false, type: "png" });
      const initialDataUrl = `data:image/png;base64,${initialBuffer.toString("base64")}`;
      screenshots.push({
        label: "Initial Page Load",
        dataUrl: initialDataUrl,
      });

      // Safe Interaction 1: Click first visible primary button
      try {
        const button = await page
          .locator("button:visible, a.btn:visible, .btn:visible, [role='button']:visible")
          .first();
        if (await button.isVisible({ timeout: 2000 })) {
          const btnText = (await button.textContent()) || "button";
          const lowerText = btnText.toLowerCase();
          // Never click destructive actions
          if (
            !lowerText.includes("delete") &&
            !lowerText.includes("pay") &&
            !lowerText.includes("buy") &&
            !lowerText.includes("remove") &&
            !lowerText.includes("confirm")
          ) {
            await button.click({ timeout: 3000 });
            await page.waitForTimeout(1000);
            const btnBuffer = await page.screenshot({ fullPage: false, type: "png" });
            screenshots.push({
              label: `After clicking button: ${btnText.slice(0, 30).trim()}`,
              dataUrl: `data:image/png;base64,${btnBuffer.toString("base64")}`,
            });
          }
        }
      } catch (err) {
        // Safe click failed, ignore gracefully
      }

      // Safe Interaction 2: Fill first visible input with neutral value
      try {
        const input = await page
          .locator("input[type='text']:visible, input[type='search']:visible, textarea:visible")
          .first();
        if (await input.isVisible({ timeout: 2000 })) {
          await input.fill("Hackathon Demo Verification", { timeout: 3000 });
          await page.waitForTimeout(500);
          const inputBuffer = await page.screenshot({ fullPage: false, type: "png" });
          screenshots.push({
            label: "After filling text input",
            dataUrl: `data:image/png;base64,${inputBuffer.toString("base64")}`,
          });
        }
      } catch (err) {
        // Safe input fill failed, ignore gracefully
      }

      return new Response(
        JSON.stringify({
          title: title || "Untitled Page",
          finalUrl: finalUrl || targetUrl,
          loadMs,
          screenshots,
          consoleErrors,
        }),
        { status: 200, headers }
      );
    } catch (err) {
      return new Response(
        JSON.stringify({
          error: err.message || "Execution error during page rendering",
          screenshots: [],
          consoleErrors,
        }),
        { status: 200, headers }
      );
    } finally {
      if (browser) {
        await browser.close().catch(() => {});
      }
    }
  },
};
