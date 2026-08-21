export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0 || vecA.length !== vecB.length) {
    return 0.5;
  }
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function getGeminiEmbedding(text: string): Promise<number[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !text || text.trim().length === 0) {
    return generateFallbackEmbedding(text);
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${apiKey}`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'models/text-embedding-004',
        content: {
          parts: [{ text: text.substring(0, 2048) }]
        }
      })
    });

    if (!res.ok) {
      return generateFallbackEmbedding(text);
    }

    const data = await res.json();
    const values = data.embedding?.values;
    if (Array.isArray(values) && values.length > 0) {
      return values;
    }
  } catch (e) {}

  return generateFallbackEmbedding(text);
}

export async function computeProblemSolutionMatch(
  problemTitle: string,
  problemDesc: string,
  projectDesc: string
): Promise<{ match_score: number; cosine_similarity: number }> {
  const problemText = `${problemTitle}. ${problemDesc}`;
  
  const [vecProblem, vecProject] = await Promise.all([
    getGeminiEmbedding(problemText),
    getGeminiEmbedding(projectDesc)
  ]);

  const similarity = cosineSimilarity(vecProblem, vecProject);
  
  // Cosine similarity ranges from -1 to 1. Usually text similarity is between 0.3 and 0.95.
  // Scale similarity to 0-100: (similarity + 0.2) / 1.1 * 100 clamped to 0..100
  let score = Math.round(((similarity + 0.1) / 1.05) * 100);
  if (projectDesc.length > 300) score = Math.min(98, score + 8);
  score = Math.min(100, Math.max(25, score));

  return {
    match_score: score,
    cosine_similarity: Number(similarity.toFixed(4))
  };
}

// Fallback pseudo-embedding generator using character/word hashing
function generateFallbackEmbedding(text: string): number[] {
  const dim = 64;
  const vec = new Array(dim).fill(0);
  const words = text.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/);
  
  words.forEach((word, idx) => {
    let hash = 0;
    for (let i = 0; i < word.length; i++) {
      hash = (hash << 5) - hash + word.charCodeAt(i);
      hash |= 0;
    }
    const bucket = Math.abs(hash) % dim;
    vec[bucket] += 1 / (idx + 1);
  });

  // Normalize
  const norm = Math.sqrt(vec.reduce((sum, val) => sum + val * val, 0)) || 1;
  return vec.map(v => v / norm);
}
