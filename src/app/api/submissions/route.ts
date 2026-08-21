import { NextRequest, NextResponse } from 'next/server';
import { getProjectSubmission, saveProjectSubmission, readDb } from '@/lib/jsonDb';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const team_id = searchParams.get('team_id');

    if (!team_id) {
      return NextResponse.json({ error: 'team_id query parameter is required' }, { status: 400 });
    }

    const submission = getProjectSubmission(team_id);
    return NextResponse.json({ success: true, submission });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch submission' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { team_id, team_name, title, description, demo_link, github_url, photos } = body;

    // 1. Check Required Fields
    if (!team_id || !title || !description || !demo_link || !github_url) {
      return NextResponse.json({ error: 'Project title, description, demo link, and GitHub repository URL are all required.' }, { status: 400 });
    }

    // 2. Validate Description Length (Min 200 Characters)
    if (description.trim().length < 200) {
      return NextResponse.json({ 
        error: `Project description must be at least 200 characters long (currently ${description.trim().length} chars). Please explain what you built, your approach, tech stack, and analytical insights in detail.` 
      }, { status: 400 });
    }

    // 3. Validate Live Demo Link (Public HTTP/HTTPS URL, No Localhost)
    const demoUrlLower = demo_link.trim().toLowerCase();
    if (!demoUrlLower.startsWith('http://') && !demoUrlLower.startsWith('https://')) {
      return NextResponse.json({ error: 'Live Demo Link must be a valid public web URL starting with http:// or https://' }, { status: 400 });
    }
    if (demoUrlLower.includes('localhost') || demoUrlLower.includes('127.0.0.1')) {
      return NextResponse.json({ error: 'Live Demo Link cannot be a localhost address. It must be publicly accessible on the internet for AI agent judging.' }, { status: 400 });
    }

    // 4. Validate GitHub URL
    const githubUrlLower = github_url.trim().toLowerCase();
    if (!githubUrlLower.startsWith('https://github.com/')) {
      return NextResponse.json({ error: 'GitHub Repository Link must be a valid public GitHub URL (e.g. https://github.com/username/repository)' }, { status: 400 });
    }

    // 5. Validate Photos Count (Min 1, Max 6)
    const photoList = Array.isArray(photos) ? photos : [];
    if (photoList.length < 1) {
      return NextResponse.json({ error: 'At least 1 project screenshot / photo is required for submission.' }, { status: 400 });
    }
    if (photoList.length > 6) {
      return NextResponse.json({ error: 'Maximum 6 project screenshots / photos allowed.' }, { status: 400 });
    }

    // Save Submission
    const result = saveProjectSubmission(
      team_id,
      {
        title,
        description,
        demo_link,
        github_url,
        photos: photoList
      },
      team_name
    );

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: 'Project submitted successfully!',
      submission: result.submission
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to process project submission' }, { status: 500 });
  }
}
