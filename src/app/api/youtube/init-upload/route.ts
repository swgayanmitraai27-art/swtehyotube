import { NextRequest, NextResponse } from 'next/server';
import { initResumableYouTubeUpload } from '@/lib/youtube';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      uid,
      fileSize,
      mimeType,
      title,
      description,
      tags,
      categoryId,
      publishAt,
      privacyStatus,
      madeForKids,
    } = body;

    if (!uid) {
      return NextResponse.json({ error: 'Missing uid' }, { status: 400 });
    }
    if (!fileSize || Number(fileSize) <= 0) {
      return NextResponse.json({ error: 'Invalid video file size' }, { status: 400 });
    }
    if (!title || !String(title).trim()) {
      return NextResponse.json({ error: 'Video title is required' }, { status: 400 });
    }

    const result = await initResumableYouTubeUpload({
      userId: uid,
      fileSize: Number(fileSize),
      mimeType: mimeType || 'video/mp4',
      title: String(title).trim(),
      description: String(description || ''),
      tags: Array.isArray(tags) ? tags : [],
      categoryId: categoryId || '27',
      publishAt: publishAt || undefined,
      privacyStatus: privacyStatus || 'private',
      madeForKids: Boolean(madeForKids),
    });

    if (!result.success) {
      const status = result.code === 'NEED_UPLOAD_SCOPE' ? 403 : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json({
      success: true,
      uploadUrl: result.uploadUrl,
    });
  } catch (error: any) {
    console.error('Init upload error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to initialize YouTube upload' },
      { status: 500 }
    );
  }
}
