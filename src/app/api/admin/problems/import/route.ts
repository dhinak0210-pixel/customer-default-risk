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
 * Extracts plain text from a PDF Buffer using pdf-parse.
 */
async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    const { PDFParse } = require('pdf-parse');
    const parser = new PDFParse({ data: buffer });
    await parser.load();
    const text = await parser.getText();
    if (text && text.trim().length > 0) {
      return text;
    }
  } catch (e1) {
    try {
      const pdfParse = require('pdf-parse');
      if (typeof pdfParse === 'function') {
        const res = await pdfParse(buffer);
        if (res && res.text) return res.text;
      }
    } catch (e2) {}
  }

  // Fallback: Strip PDF binary stream tags and extract ascii string tokens
  const rawStr = buffer.toString('utf-8');
  const textMatches = rawStr.match(/\(([^)]+)\)\s*Tj/g) || rawStr.match(/BT[\s\S]*?ET/g) || [];
  if (textMatches.length > 0) {
    return textMatches.map(m => m.replace(/[()]/g, '').replace(/Tj|BT|ET/g, '').trim()).join('\n');
  }
  return rawStr.replace(/[\x00-\x1F\x7F-\xFF]+/g, ' ').replace(/\s{2,}/g, '\n');
}

/**
 * Smart parser for Problem Statements extracted from PDF, CSV, TSV, JSON, or TXT.
 */
function parseProblemFileContent(text: string): ParsedProblemInput[] {
  const problems: ParsedProblemInput[] = [];
  const trimmed = text.trim();

  // 1. Check JSON array format
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const json = JSON.parse(trimmed);
      const items = Array.isArray(json) ? json : [json];
      for (const item of items) {
        if (item.title || item.problem || item.name || item.description) {
          problems.push({
            title: (item.title || item.problem || item.name || 'Untitled Problem').trim(),
            category: (item.category || item.domain || item.track || 'Predictive Modeling').trim(),
            description: (item.description || item.details || item.summary || item.title || 'No description provided.').trim(),
            dataset_link: (item.dataset_link || item.dataset || item.link || '').trim(),
            prize: (item.prize || item.reward || '₹35,000 / $420').trim()
          });
        }
      }
      if (problems.length > 0) return problems;
    } catch (e) {}
  }

  // 2. Check Key-Value Block Format (Common in PDFs)
  const hasBlockStructure = /title:|problem\s*\d+|challenge\s*\d+|track:|category:|description:|overview:/i.test(text);

  if (hasBlockStructure) {
    const blocks = text.split(/(?=\b(?:Problem\s*Statement|\bProblem\b|\bChallenge\b|\bPS\b)\s*\d+[:\.\s]|\bTitle:\s*)/i).filter(b => b.trim().length > 0);

    for (const block of blocks) {
      const lines = block.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      if (lines.length === 0) continue;

      let title = '';
      let category = 'Predictive Modeling';
      let descriptionParts: string[] = [];
      let dataset_link = '';
      let prize = '₹35,000 / $420';

      for (const line of lines) {
        if (/^(title|problem\s*name|problem\s*statement|challenge|name)[:\-\s]+/i.test(line)) {
          title = line.replace(/^(title|problem\s*name|problem\s*statement|challenge|name)[:\-\s]+/i, '').trim();
        } else if (/^(category|track|domain|field|area)[:\-\s]+/i.test(line)) {
          category = line.replace(/^(category|track|domain|field|area)[:\-\s]+/i, '').trim();
        } else if (/^(description|overview|details|problem\s*details|summary|background)[:\-\s]+/i.test(line)) {
          const descStart = line.replace(/^(description|overview|details|problem\s*details|summary|background)[:\-\s]+/i, '').trim();
          if (descStart) descriptionParts.push(descStart);
        } else if (/^(dataset|dataset\s*link|data\s*url|link|url)[:\-\s]+/i.test(line) || /^https?:\/\//i.test(line)) {
          dataset_link = line.replace(/^(dataset|dataset\s*link|data\s*url|link|url)[:\-\s]+/i, '').trim();
        } else if (/^(prize|reward|bounty)[:\-\s]+/i.test(line)) {
          prize = line.replace(/^(prize|reward|bounty)[:\-\s]+/i, '').trim();
        } else {
          if (!title) {
            const cleanHeader = line.replace(/^(problem\s*statement|problem|challenge|ps)\s*\d+[:\.\s]*/i, '').trim();
            if (cleanHeader.length > 3) {
              title = cleanHeader;
              continue;
            }
          }
          descriptionParts.push(line);
        }
      }

      const fullDescription = descriptionParts.join(' ').trim();
      if (title || fullDescription) {
        problems.push({
          title: title || (fullDescription ? fullDescription.substring(0, 60) + '...' : 'Untitled Problem'),
          category: category || 'Predictive Modeling',
          description: fullDescription || title || 'No description provided.',
          dataset_link,
          prize
        });
      }
    }

    if (problems.length > 0) return problems;
  }

  // 3. Line-by-line CSV / Pipe / Delimited Format
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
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

    // Unstructured text fallback: preserve full text line
    if (line.length >= 10 && !line.toLowerCase().startsWith('page ') && !line.toLowerCase().startsWith('hackathon')) {
      const cleanedLine = line.replace(/^\d+[\.\)]\s*/, '').trim();
      const colonSplit = cleanedLine.split(/:\s+/);

      let title = cleanedLine;
      let desc = cleanedLine;

      if (colonSplit.length >= 2) {
        title = colonSplit[0].trim();
        desc = colonSplit.slice(1).join(': ').trim();
      }

      problems.push({
        title: title.length > 80 ? title.substring(0, 75) + '...' : title,
        category: 'Predictive Modeling',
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

      const buffer = Buffer.from(await file.arrayBuffer());
      let text = '';

      if (file.name.toLowerCase().endsWith('.pdf')) {
        text = await extractPdfText(buffer);
      } else {
        text = buffer.toString('utf-8');
      }

      parsedProblems = parseProblemFileContent(text);
    } else {
      const body = await request.json();
      if (Array.isArray(body.problems)) {
        parsedProblems = body.problems;
      } else if (body.text) {
        parsedProblems = parseProblemFileContent(body.text);
      }
    }

    if (!Array.isArray(parsedProblems) || parsedProblems.length === 0) {
      return NextResponse.json({
        error: 'No valid problem statements could be extracted from the file. Please ensure the CSV or PDF file contains problem titles and descriptions.'
      }, { status: 400 });
    }

    const created = bulkAddProblemStatements(parsedProblems);

    return NextResponse.json({
      success: true,
      message: `Successfully imported ${created.length} problem statement(s) from uploaded file!`,
      count: created.length,
      problems: created
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Problem statement import failed' }, { status: 500 });
  }
}
