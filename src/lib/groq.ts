export interface GroqChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function callGroqAPI(
  messages: GroqChatMessage[],
  model: string = 'llama-3.1-70b-versatile',
  responseFormatJson: boolean = false
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY || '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';

  if (!apiKey) {
    throw new Error('GROQ_API_KEY is missing');
  }

  const payload: any = {
    model,
    messages,
    temperature: 0.2
  };

  if (responseFormatJson) {
    payload.response_format = { type: 'json_object' };
  }

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Groq API error ${res.status}: ${errorText}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || '';
  return content;
}
