import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { readDb } from '@/lib/jsonDb';

const geminiApiKey = process.env.GEMINI_API_KEY || '';
const genAI = geminiApiKey ? new GoogleGenerativeAI(geminiApiKey) : null;

export async function POST(request: Request) {
  try {
    const { team_id, persona, question } = await request.json();

    if (!team_id || !persona || !question) {
      return NextResponse.json({ error: 'Missing required parameters.' }, { status: 400 });
    }

    const db = readDb();
    const team = db.teams.find(t => t.id === team_id);
    const submission = db.project_submissions.find(s => s.team_id === team_id);
    const problem = team && team.problem_statement_id ? db.problem_statements.find(p => p.id === team.problem_statement_id) : null;

    const projectTitle = submission ? submission.title : 'Data Analytics Project';
    const projectDesc = submission ? submission.description : 'Analytical model solution.';
    const problemTitle = problem ? problem.title : 'Data Analytics Challenge';

    let answer = '';

    try {
      const { callGroqAPI } = await import('@/lib/groq');
      const prompt = `You are a Senior Engineer acting as an official Hackathon Judge with the persona: "${persona}".
The team "${team?.team_name}" working on "${problemTitle}" has submitted:
Project Title: "${projectTitle}"
Project Description: "${projectDesc}"

The Team Leader is asking you directly:
"${question}"

Provide a concise, highly technical, encouraging, and actionable response (3-4 sentences max) speaking in character as ${persona}.`;

      answer = await callGroqAPI([
        { role: 'system', content: `You are an expert Hackathon Judge persona: ${persona}.` },
        { role: 'user', content: prompt }
      ], 'llama-3.3-70b-versatile');
    } catch (e) {
      console.warn('Groq API call failed, falling back to persona response engine:', e);
    }

    if (!answer) {
      // Fallback persona responses
      if (persona.includes('Google') || persona.includes('Data Eng')) {
        answer = `As a Google Sr. Data Engineer, I recommend ensuring your raw data pipelines handle null values gracefully using explicit schema validation. For your project "${projectTitle}", focus on feature transformation scalability and outlier filtering.`;
      } else if (persona.includes('Amazon') || persona.includes('ML')) {
        answer = `As an Amazon Lead ML Engineer, focus on cross-validation and hyperparameter tuning. For "${projectTitle}", make sure your evaluation metrics match the business objective (e.g. F1-score for imbalanced classes).`;
      } else if (persona.includes('Netflix') || persona.includes('Analyst')) {
        answer = `As a Netflix Sr. Analyst, quantify the expected ROI and cost-savings directly on your dashboard. Clearly show how "${projectTitle}" solves the core business bottleneck in ${problemTitle}.`;
      } else {
        answer = `As a Microsoft Staff Engineer, ensure your GitHub repository has a clear README with setup instructions, unit test coverage, and modular code separation for key preprocessing scripts.`;
      }
    }

    return NextResponse.json({ success: true, persona, answer });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
