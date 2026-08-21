import { createAgent } from './framework.js';
import { callLLM } from '../judge/callLLM.js';
import { getGeminiEmbedding, cosineSimilarity } from '../../src/lib/embeddings';
import { readDb } from '../../src/lib/jsonDb';

export const ideaProtectionAgent = createAgent({
  name: 'Idea Protection & Originality Agent',
  role: 'Originality & Integrity Safeguard',
  timeoutMs: 30000,
  async run(ctx) {
    const { team, submission, problem, githubStats } = ctx;

    const db = readDb();
    const allIdeas = db.round_1_ideas || [];
    const teamIdea = allIdeas.find(i => i.team_id === team.id);

    const ideaText = [
      teamIdea?.title || '',
      teamIdea?.problem_understanding || '',
      teamIdea?.approach || '',
      teamIdea?.deck_text || '',
      submission?.description || ''
    ].filter(Boolean).join(' ');

    const flags = [];
    let highestSimilarity = 0;
    let matchedTeamName = '';

    // 1. Internal Cross-Team Plagiarism & Similarity Check
    if (ideaText.trim().length > 30) {
      try {
        const teamEmbedding = await getGeminiEmbedding(ideaText);

        const otherTeams = db.teams.filter(t => t.id !== team.id && !t.is_admin);
        for (const other of otherTeams) {
          const otherIdea = allIdeas.find(i => i.team_id === other.id);
          const otherText = [
            otherIdea?.title || '',
            otherIdea?.problem_understanding || '',
            otherIdea?.approach || '',
            otherIdea?.deck_text || ''
          ].filter(Boolean).join(' ');

          if (otherText.trim().length > 30) {
            const otherEmbedding = await getGeminiEmbedding(otherText);
            const sim = cosineSimilarity(teamEmbedding, otherEmbedding);
            if (sim > highestSimilarity) {
              highestSimilarity = sim;
              matchedTeamName = other.team_name;
            }
          }
        }
      } catch (err) {
        console.warn('[IdeaProtectionAgent] Embedding similarity check warning:', err);
      }
    }

    let plagiarismFlagged = false;
    if (highestSimilarity > 0.85) {
      plagiarismFlagged = true;
      flags.push(`High submission similarity (${(highestSimilarity * 100).toFixed(1)}%) with team "${matchedTeamName}"`);
    } else if (highestSimilarity > 0.75) {
      flags.push(`Moderate similarity (${(highestSimilarity * 100).toFixed(1)}%) with team "${matchedTeamName}"`);
    }

    // 2. Generic / Tutorial Content & Specificity Check via LLM
    let specificityScore = 80;
    let llmFeedback = 'Original solution with domain-specific architecture.';
    try {
      const systemPrompt = `You are the Idea Protection & Integrity Agent for a high-stakes Data/AI Hackathon.
Your task is to judge whether a team's submission is an ORIGINAL, SUBSTANTIVE, and PROBLEM-SPECIFIC solution vs a GENERIC, TUTORIAL-STYLE, or COPY-PASTE answer.

Return ONLY a JSON object with this structure:
{
  "specificity_score": number (0-100, where 90+ is highly custom & problem-specific, <50 is generic/tutorial copy),
  "is_generic": boolean,
  "repo_mismatch": boolean,
  "feedback": "string concise evaluation",
  "detected_issues": ["list of flags if any"]
}`;

      const userText = `
Problem Statement: ${problem?.title || 'Data Challenge'}
Category: ${problem?.category || 'Analytics'}
Problem Mission: ${problem?.challenge || 'Build an ML model'}

Team's Proposal:
Title: ${teamIdea?.title || 'N/A'}
Understanding: ${teamIdea?.problem_understanding || submission?.description || 'N/A'}
Approach: ${teamIdea?.approach || 'N/A'}
Deck Text Excerpt: ${(teamIdea?.deck_text || '').substring(0, 1000)}

GitHub Repository Summary:
Languages: ${JSON.stringify(githubStats?.languages || {})}
Recent Commits: ${githubStats?.commits?.length || 0}
README Length: ${(githubStats?.readme || '').length} chars
`;

      const rawLlm = await callLLM(systemPrompt, userText, true);
      const jsonMatch = rawLlm.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        specificityScore = typeof parsed.specificity_score === 'number' ? parsed.specificity_score : 80;
        if (parsed.is_generic) flags.push('Generic tutorial-style submission detected');
        if (parsed.repo_mismatch) flags.push('Description-vs-repo implementation mismatch');
        if (Array.isArray(parsed.detected_issues)) {
          parsed.detected_issues.forEach((issue) => {
            if (issue && !flags.includes(issue)) flags.push(issue);
          });
        }
        if (parsed.feedback) llmFeedback = parsed.feedback;
      }
    } catch (err) {
      console.warn('[IdeaProtectionAgent] LLM specificity check warning:', err);
    }

    // 3. Description vs Repo Consistency Check
    if (githubStats) {
      if (githubStats.exists === false) {
        flags.push('Claimed repo unreachable or private');
      } else if (githubStats.commits && githubStats.commits.length === 0) {
        flags.push('Empty repository with zero commits');
      }
    }

    // 4. Calculate Final Originality Score
    let originalityScore = Math.round((specificityScore * 0.6) + ((1 - Math.min(1, highestSimilarity)) * 40));
    if (plagiarismFlagged) originalityScore = Math.max(30, originalityScore - 25);
    if (flags.length > 2) originalityScore = Math.max(20, originalityScore - 15);
    originalityScore = Math.min(100, Math.max(10, originalityScore));

    return {
      score: originalityScore,
      feedback: llmFeedback,
      raw: {
        originality_score: originalityScore,
        specificity_score: specificityScore,
        highest_similarity: Number(highestSimilarity.toFixed(4)),
        matched_team: matchedTeamName || null,
        flags
      },
      meta: {
        status: 'COMPLETED',
        originality_score: originalityScore,
        specificity_score: specificityScore,
        anomaly_flags: flags
      }
    };
  }
});
