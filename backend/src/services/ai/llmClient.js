export function getAIProviderInfo() {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return {
      configured: true,
      provider: 'gemini',
      label: 'Google Gemini API (Live)',
    };
  }
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()) {
    return {
      configured: true,
      provider: 'openai',
      label: 'OpenAI API (Live)',
    };
  }
  return {
    configured: false,
    provider: 'local-demo',
    label: 'Local Intelligent Demo Mode (No external API key configured)',
  };
}

export async function callStructuredLLM({ systemPrompt, userPrompt, imageBase64 = null, imageMimeType = 'image/jpeg' }) {
  const provider = getAIProviderInfo();
  if (!provider.configured) {
    return null;
  }

  try {
    if (provider.provider === 'gemini') {
      const apiKey = process.env.GEMINI_API_KEY.trim();
      const parts = [{ text: `${systemPrompt}\n\n${userPrompt}\n\nRespond with valid JSON only.` }];
      if (imageBase64) {
        parts.push({
          inlineData: {
            mimeType: imageMimeType,
            data: imageBase64,
          },
        });
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (!response.ok) return null;
      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) return null;
      return JSON.parse(text);
    }

    if (provider.provider === 'openai') {
      const apiKey = process.env.OPENAI_API_KEY.trim();
      const userContent = imageBase64
        ? [
            { type: 'text', text: userPrompt },
            {
              type: 'image_url',
              image_url: { url: `data:${imageMimeType};base64,${imageBase64}` },
            },
          ]
        : userPrompt;

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: `${systemPrompt} Always reply with valid JSON.` },
            { role: 'user', content: userContent },
          ],
        }),
      });

      if (!response.ok) return null;
      const data = await response.json();
      const text = data?.choices?.[0]?.message?.content;
      if (!text) return null;
      return JSON.parse(text);
    }
  } catch (err) {
    console.warn('LLM provider call failed; falling back to local intelligent mode:', err.message);
  }

  return null;
}
