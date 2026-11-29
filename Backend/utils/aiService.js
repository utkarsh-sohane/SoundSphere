/**
 * AI service. Calls Gemini or OpenAI when GEMINI_API_KEY or OPENAI_API_KEY is set.
 * Keys are read at call time so they work regardless of import order.
 */

export const hasAIProvider = () => Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY);

// Google retires model names and the popular ones are often overloaded,
// so try several in order. GEMINI_MODEL, when set, goes first.
const GEMINI_FALLBACKS = ['gemini-3.5-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3.5-flash-lite'];

async function callGeminiModel(model, key, prompt) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      // Key goes in a header, not the URL, so it never lands in request logs
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        // Newer models spend part of this budget on reasoning, so leave room
        generationConfig: { temperature: 0.8, maxOutputTokens: 4096, responseMimeType: 'application/json' }
      })
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${model}: ${res.status} ${data.error?.message || ''}`.trim());
  const text = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  if (!text) throw new Error(`${model}: empty response`);
  return text;
}

async function callGemini(prompt) {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error('No Gemini key');
  const models = [...new Set([process.env.GEMINI_MODEL?.trim(), ...GEMINI_FALLBACKS].filter(Boolean))];
  let lastError;
  for (const model of models) {
    try { return await callGeminiModel(model, key, prompt); }
    catch (err) {
      lastError = err;
      console.warn('Gemini', err.message);
      // A bad key will fail on every model, so stop early
      if (/\b(400|401|403)\b/.test(err.message) && !/model/i.test(err.message)) break;
    }
  }
  throw lastError;
}

async function callOpenAI(prompt) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('No OpenAI key');
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.8,
      max_tokens: 1024,
    })
  });
  if (!res.ok) throw new Error(`OpenAI error: ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

// Tries Gemini first, then OpenAI
export async function callAI(prompt) {
  if (process.env.GEMINI_API_KEY) {
    try { return await callGemini(prompt); }
    catch (err) { if (!process.env.OPENAI_API_KEY) throw err; }
  }
  if (process.env.OPENAI_API_KEY) return callOpenAI(prompt);
  throw new Error('No AI provider available');
}

const parseJSON = (raw, pattern) => {
  const match = raw.match(pattern);
  if (!match) throw new Error('Invalid AI response');
  return JSON.parse(match[0]);
};

export async function generatePlaylist(mood) {
  const prompt = `You are a music curator. A user wants a playlist for: "${mood}".
Generate a playlist as JSON with this exact structure:
{
  "title": "Short playlist title, no emoji",
  "description": "One sentence, no emoji",
  "tracks": [
    {"title": "Song Name", "artist": "Artist Name", "duration": "3:45"},
    ...8 more songs...
  ]
}
Only respond with valid JSON, no markdown.`;
  return parseJSON(await callAI(prompt), /\{[\s\S]*\}/);
}

export async function analyzeTaste(likedSongs, topArtists) {
  const prompt = `You are a music personality expert. Based on these liked songs and artists, analyze the user's music taste.
Liked songs: ${JSON.stringify(likedSongs?.slice(0, 20))}
Top artists: ${JSON.stringify(topArtists?.slice(0, 10))}

Respond with JSON matching this structure exactly, with no emoji anywhere:
{
  "title": "Short music personality title",
  "description": "2-3 sentence personality description",
  "genreBreakdown": [{"genre": "Name", "pct": 30}, ...5 genres...],
  "moodProfile": [{"mood": "Focused", "pct": 40}, ...4 moods...],
  "topArtists": ["Artist1", "Artist2", ...5 artists...],
  "insights": ["Insight 1", "Insight 2", "Insight 3", "Insight 4"]
}
Base everything on the songs given. Do not invent listening times or streaks. Only respond with valid JSON.`;
  return parseJSON(await callAI(prompt), /\{[\s\S]*\}/);
}

export async function recommendSongs(trackTitle, artist) {
  const prompt = `Recommend 8 songs similar to "${trackTitle}" by ${artist}.
Return JSON array:
[{"title": "Song", "artist": "Artist", "reason": "Brief why"}, ...]
Only respond with valid JSON array.`;
  return parseJSON(await callAI(prompt), /\[[\s\S]*\]/);
}
