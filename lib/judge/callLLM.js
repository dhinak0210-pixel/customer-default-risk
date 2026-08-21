// Native global fetch used in Node 18+

export async function callLLM(systemPrompt, userText, jsonMode = false, maxRetries = 3) {
  const groqApiKey = process.env.GROQ_API_KEY || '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';
  const geminiApiKey = process.env.GEMINI_API_KEY;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[LLM Agent] Sending prompt (Attempt ${attempt}/${maxRetries})...`);

      if (groqApiKey) {
        const payload = {
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userText }
          ],
          temperature: 0.2
        };

        if (jsonMode) {
          payload.response_format = { type: 'json_object' };
        }

        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${groqApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          const data = await res.json();
          const content = data.choices?.[0]?.message?.content || '';
          console.log(`[LLM Agent] Received response from Groq API (${content.length} chars)`);
          return content;
        } else {
          console.warn(`[LLM Agent] Groq API returned status ${res.status}`);
        }
      }

      if (geminiApiKey) {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`;
        const prompt = `${systemPrompt}\n\n${userText}`;
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2 }
          })
        });

        if (res.ok) {
          const data = await res.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
          console.log(`[LLM Agent] Received response from Gemini API (${text.length} chars)`);
          return text;
        }
      }
    } catch (err) {
      console.error(`[LLM Agent Error] Attempt ${attempt} failed: ${err.message}`);
    }

    if (attempt < maxRetries) {
      const delayMs = Math.pow(2, attempt) * 1000;
      console.log(`[LLM Agent Backoff] Waiting ${delayMs}ms before retry...`);
      await new Promise(r => setTimeout(r, delayMs));
    }
  }

  throw new Error('LLM call failed after max retries.');
}
