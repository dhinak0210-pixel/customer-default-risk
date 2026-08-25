import { NextRequest, NextResponse } from 'next/server';
import { bulkAddProblemStatements } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

interface ParsedProblemInput {
  title: string;
  category: string;
  description: string;
  dataset_link?: string;
  prize?: string;
}

/**
 * Smart file text parser for Problem Statements that handles CSV, TSV, JSON, TXT, and PDF plain text buffers.
 */
function parseProblemFileContent(text: string, fileName: string): ParsedProblemInput[] {
  const problems: ParsedProblemInput[] = [];

  // 1. Try JSON parsing
  if (text.trim().startsWith('[') || text.trim().startsWith('{')) {
    try {
      const json = JSON.parse(text);
      const items = Array.isArray(json) ? json : [json];
      for (const item of items) {
        if (item.title || item.problem || item.name || item.description) {
          problems.push({
            title: item.title || item.problem || item.name || 'Untitled Problem',
            category: item.category || item.domain || item.track || 'Predictive Modeling',
            description: item.description || item.details || item.summary || item.title || 'No description provided.',
            dataset_link: item.dataset_link || item.dataset || item.link || '',
            prize: item.prize || item.reward || '₹35,000 / $420'
          });
        }
      }
      if (problems.length > 0) return problems;
    } catch (e) {}
  }

  // Clean PDF text artifacts if PDF
  let cleanText = text;
  if (fileName.toLowerCase().endsWith('.pdf') || text.includes('/Type /Page') || text.includes('stream')) {
    const textMatches = text.match(/\(([^)]+)\)\s*Tj/g) || text.match(/BT[\s\S]*?ET/g) || [];
    if (textMatches.length > 0) {
      cleanText = textMatches.map(m => m.replace(/[()]/g, '').replace(/Tj|BT|ET/g, '').trim()).join('\n');
    } else {
      cleanText = text.replace(/[\x00-\x1F\x7F-\xFF]+/g, ' ').replace(/\s{2,}/g, '\n');
    }
  }

  // 2. Line-by-line parsing (CSV, TSV, Pipe-delimited, TXT)
  const lines = cleanText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length === 0) return problems;

  let headers: string[] = [];
  const firstLine = lines[0].toLowerCase();

  // Detect CSV header row
  if (firstLine.includes('title') || firstLine.includes('problem') || firstLine.includes('category') || firstLine.includes('description')) {
    const delimiter = firstLine.includes('\t') ? '\t' : (firstLine.includes(',') ? ',' : (firstLine.includes(';') ? ';' : '|'));
    headers = lines[0].split(delimiter).map(h => h.trim().toLowerCase().replace(/[^a-z0-9_]/g, ''));
    lines.shift();
  }

  for (const line of lines) {
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;

    // Pipe-delimited: Title | Category | Description | Dataset | Prize
    if (line.includes('|')) {
      const parts = line.split('|').map(p => p.trim());
      if (parts.length >= 2) {
        problems.push({
          title: parts[0] || 'Untitled Problem',
          category: parts[1] || 'Predictive Modeling',
          description: parts[2] || parts[0],
          dataset_link: parts[3] || '',
          prize: parts[4] || '₹35,000 / $420'
        });
        continue;
      }
    }

    // CSV / TSV with headers
    const delimiter = line.includes('\t') ? '\t' : (line.includes(',') ? ',' : (line.includes(';') ? ';' : ''));
    if (delimiter && headers.length > 0) {
      const parts = line.split(delimiter).map(p => p.trim());
      const rowMap: Record<string, string> = {};
      headers.forEach((h, idx) => {
        if (parts[idx] !== undefined) rowMap[h] = parts[idx];
      });

      const title = rowMap.title || rowMap.problem || rowMap.name || parts[0] || '';
      const category = rowMap.category || rowMap.domain || rowMap.track || parts[1] || 'Predictive Modeling';
      const description = rowMap.description || rowMap.details || rowMap.summary || parts[2] || title;
      const dataset_link = rowMap.dataset_link || rowMap.dataset || rowMap.link || parts[3] || '';
      const prize = rowMap.prize || rowMap.reward || parts[4] || '₹35,000 / $420';

      if (title.length > 2) {
        problems.push({
          title,
          category,
          description,
          dataset_link,
          prize
        });
        continue;
      }
    }

    // Fallback: Line-by-line unstructured text (PDF / TXT)
    if (line.length >= 10 && !line.toLowerCase().startsWith('page ') && !line.toLowerCase().startsWith('hackathon')) {
      const cleanedLine = line.replace(/^\d+[\.\)]\s*/, '').trim();
      const colonSplit = cleanedLine.split(/:\s+/);
      
      let title = cleanedLine.substring(0, 70);
      let desc = cleanedLine;
      let category = 'Predictive Modeling';

      if (colonSplit.length >= 2) {
        title = colonSplit[0].trim();
        desc = colonSplit.slice(1).join(': ').trim();
      }

      problems.push({
        title,
        category,
        description: desc,
        dataset_link: '',
        prize: '₹35,000 / $420'
      });
    }
  }

  return problems;
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let parsedProblems: ParsedProblemInput[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;

      if (!file) {
        return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
      }

      const buffer = await file.arrayBuffer();
      const text = Buffer.from(buffer).toString('utf-8');
      parsedProblems = parseProblemFileContent(text, file.name);
    } else {
      const body = await request.json();
      if (Array.isArray(body.problems)) {
        parsedProblems = body.problems;
      } else if (body.text) {
        parsedProblems = parseProblemFileContent(body.text, body.fileName || 'problems.csv');
      }
    }

    if (!Array.isArray(parsedProblems) || parsedProblems.length === 0) {
      return NextResponse.json({
        error: 'No valid problem statements could be extracted from the file. Please ensure the CSV or PDF file contains titles and descriptions.'
      }, { status: 400 });
    }

    const created = bulkAddProblemStatements(parsedProblems);

    return NextResponse.json({
      success: true,
      message: `Successfully created ${created.length} problem statement(s) from uploaded file!`,
      count: created.length,
      problems: created
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Problem statement import failed' }, { status: 500 });
  }
}
