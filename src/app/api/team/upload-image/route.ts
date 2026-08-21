import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import { cookies } from 'next/headers';
import { getSupabaseClient } from '@/lib/supabaseClient';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    let team_id = formData.get('team_id') as string | null;

    if (!team_id) {
      const cookieStore = cookies();
      const authCookie = cookieStore.get('team_auth')?.value;
      if (authCookie) {
        try {
          const parsed = JSON.parse(authCookie);
          team_id = parsed.teamId || parsed.id;
        } catch (e) {
          // ignore
        }
      }
    }

    if (!team_id) {
      team_id = 'default_team';
    }

    if (!file) {
      return NextResponse.json({ error: 'No image file uploaded.' }, { status: 400 });
    }

    const fileName = file.name || 'screenshot.png';
    const mimeType = file.type || '';

    const allowedMimeTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/svg+xml'];
    if (mimeType && !allowedMimeTypes.includes(mimeType.toLowerCase())) {
      return NextResponse.json({ error: 'Invalid file type. Please upload a PNG, JPG, WEBP, GIF, or SVG image.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length > 15 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size exceeds 15MB limit.' }, { status: 400 });
    }

    const safeCleanName = fileName.replace(/^.*[\\\/]/, '').replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniqueFileName = `${Date.now()}_${safeCleanName}`;
    const storagePath = `${team_id}/${uniqueFileName}`;

    let publicUrl = '';
    let uploadedToSupabase = false;

    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase.storage
          .from('project-photos')
          .upload(storagePath, buffer, {
            contentType: mimeType || 'image/png',
            upsert: true
          });

        if (!error && data) {
          const { data: pubData } = supabase.storage
            .from('project-photos')
            .getPublicUrl(storagePath);
          publicUrl = pubData.publicUrl;
          uploadedToSupabase = true;
        }
      } catch (e) {
        console.warn('[Image Upload] Supabase upload failed, using local storage fallback:', e);
      }
    }

    if (!uploadedToSupabase) {
      const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'screenshots', team_id);
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      const localFilePath = path.join(uploadDir, uniqueFileName);
      fs.writeFileSync(localFilePath, buffer);
      publicUrl = `/uploads/screenshots/${team_id}/${uniqueFileName}`;
    }

    return NextResponse.json({
      success: true,
      url: publicUrl,
      fileName,
      message: 'Screenshot uploaded successfully!'
    });
  } catch (error: any) {
    console.error('Error in upload-image API:', error);
    return NextResponse.json({ error: error.message || 'Failed to upload image' }, { status: 500 });
  }
}
