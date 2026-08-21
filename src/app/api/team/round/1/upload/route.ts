import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { readDb, saveRound1Idea, getRound1Idea, getSettings } from '@/lib/jsonDb';
import { extractDeckContent } from '@/lib/judge/deckExtractor';
import { getSupabaseClient } from '@/lib/supabaseClient';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const team_id = formData.get('team_id') as string | null;

    if (!team_id) {
      return NextResponse.json({ error: 'team_id is required.' }, { status: 400 });
    }

    const db = readDb();
    const team = db.teams.find(t => t.id === team_id);
    if (!team) {
      return NextResponse.json({ error: 'Team not found.' }, { status: 404 });
    }

    const settings = getSettings();
    if (settings.round_1_open === false) {
      return NextResponse.json({ error: 'Round 1 submission window is closed.' }, { status: 403 });
    }

    if (!file) {
      return NextResponse.json({ error: 'No presentation file was uploaded.' }, { status: 400 });
    }

    const fileName = file.name || 'presentation_deck.pptx';
    const lowerName = fileName.toLowerCase();
    const mimeType = file.type || '';

    // File validation: extension & size limit (50 MB)
    const MAX_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json({
        error: `File size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the 50 MB limit.`
      }, { status: 400 });
    }

    // Explicitly reject executable / script / HTML extensions (Prompt 5)
    const FORBIDDEN_EXTENSIONS = ['.exe', '.bat', '.sh', '.cmd', '.html', '.htm', '.svg', '.js', '.py', '.php'];
    if (FORBIDDEN_EXTENSIONS.some(ext => lowerName.endsWith(ext))) {
      return NextResponse.json({
        error: 'Security alert: Executable or script files are strictly prohibited.'
      }, { status: 400 });
    }

    if (lowerName.endsWith('.ppt') && !lowerName.endsWith('.pptx')) {
      return NextResponse.json({
        error: 'Old binary .ppt format detected. Please save and upload as .pptx or .pdf.'
      }, { status: 400 });
    }

    const allowedExtensions = ['.pptx', '.pdf', '.key'];
    const isAllowed = allowedExtensions.some(ext => lowerName.endsWith(ext));
    if (!isAllowed) {
      return NextResponse.json({
        error: 'Invalid file format. Please upload a .pptx or .pdf presentation file.'
      }, { status: 400 });
    }

    // Convert File to Buffer
    const fileArrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(fileArrayBuffer);

    // Step A: Parse slide text & slide count
    const extractionResult = await extractDeckContent(buffer, fileName, mimeType);
    if (!extractionResult.success) {
      return NextResponse.json({
        error: extractionResult.error || 'Failed to extract text from presentation deck.'
      }, { status: 400 });
    }

    // Step B: Storage Upload (Supabase Bucket 'idea-decks' with team-isolated pathing)
    let publicUrl = '';
    const supabase = getSupabaseClient();
    const safeCleanName = fileName.replace(/^.*[\\\/]/, '').replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniqueFileName = `${Date.now()}_${safeCleanName}`;
    const storagePath = `${team_id}/${uniqueFileName}`; // Team-isolated path {team_id}/...

    let uploadedToSupabase = false;

    if (supabase) {
      try {
        const { data, error } = await supabase.storage
          .from('idea-decks')
          .upload(storagePath, buffer, {
            contentType: mimeType || 'application/octet-stream',
            upsert: true
          });

        if (!error && data) {
          const { data: pubData } = supabase.storage
            .from('idea-decks')
            .getPublicUrl(storagePath);
          publicUrl = pubData.publicUrl;
          uploadedToSupabase = true;
        }
      } catch (e) {
        console.warn('Supabase bucket upload failed, using local storage fallback:', e);
      }
    }

    // Local filesystem fallback if Supabase unavailable or failed
    if (!uploadedToSupabase) {
      const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'decks', team_id);
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      const localFilePath = path.join(uploadDir, uniqueFileName);
      fs.writeFileSync(localFilePath, buffer);
      publicUrl = `/uploads/decks/${team_id}/${uniqueFileName}`;
    }

    // Step C: Persist to round_1_ideas DB
    const existingIdea = getRound1Idea(team_id);
    const updatedIdea = saveRound1Idea(team_id, {
      title: existingIdea?.title || `${team.team_name} Idea Proposal`,
      problem_understanding: existingIdea?.problem_understanding || 'Deck Uploaded',
      approach: existingIdea?.approach || 'Deck Uploaded',
      plan_24h: existingIdea?.plan_24h || 'Deck Uploaded',
      pitch_link: existingIdea?.pitch_link,
      attachments: existingIdea?.attachments,
      deck_url: publicUrl,
      deck_pages: extractionResult.pageCount,
      deck_text: extractionResult.text,
      deck_filename: fileName
    });

    return NextResponse.json({
      success: true,
      message: `🎉 Presentation deck "${fileName}" (${extractionResult.pageCount} slides) uploaded successfully!`,
      idea: updatedIdea,
      deck_url: publicUrl,
      deck_pages: extractionResult.pageCount,
      deck_filename: fileName,
      text_length: extractionResult.text.length
    });
  } catch (error: any) {
    console.error('Error handling deck upload:', error);
    return NextResponse.json({
      error: error.message || 'Internal server error processing deck upload'
    }, { status: 500 });
  }
}
