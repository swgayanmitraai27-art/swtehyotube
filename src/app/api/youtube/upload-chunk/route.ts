import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(req: NextRequest) {
  try {
    const uploadUrl = req.headers.get('x-upload-url') || '';
    const contentRange = req.headers.get('x-content-range') || '';
    const contentType = req.headers.get('x-content-type') || 'video/mp4';
    const uid = req.headers.get('x-uid') || '';
    const encodedFileName = req.headers.get('x-file-name') || '';
    const fileName = encodedFileName ? decodeURIComponent(encodedFileName) : '';
    const publishAt = req.headers.get('x-publish-at') || '';
    const encodedTitle = req.headers.get('x-title') || '';
    const title = encodedTitle ? decodeURIComponent(encodedTitle) : '';

    if (!uploadUrl.startsWith('https://www.googleapis.com/upload/youtube/v3/videos')) {
      return NextResponse.json(
        { success: false, error: 'Invalid YouTube resumable upload URL.' },
        { status: 400 }
      );
    }

    if (!contentRange) {
      return NextResponse.json(
        { success: false, error: 'Missing x-content-range header.' },
        { status: 400 }
      );
    }

    const chunkBuffer = await req.arrayBuffer();
    if (!chunkBuffer || chunkBuffer.byteLength === 0) {
      return NextResponse.json({ success: false, error: 'Empty upload chunk.' }, { status: 400 });
    }

    const googleRes = await fetch(uploadUrl, {
      method: 'PUT',
      redirect: 'manual',
      headers: {
        'Content-Length': String(chunkBuffer.byteLength),
        'Content-Range': contentRange,
        'Content-Type': contentType,
      },
      body: chunkBuffer,
    });

    // 308 Resume Incomplete means chunk uploaded successfully and more chunks follow
    if (googleRes.status === 308) {
      return NextResponse.json({
        success: true,
        status: 'uploading',
        range: googleRes.headers.get('range') || '',
      });
    }

    const rawText = await googleRes.text();
    let parsed: any = {};
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      parsed = {};
    }

    if (!googleRes.ok) {
      const reason = parsed?.error?.errors?.[0]?.reason || '';
      const message = parsed?.error?.message || rawText || `YouTube upload error (${googleRes.status})`;
      let code = 'UPLOAD_FAILED';
      if (reason === 'uploadLimitExceeded') code = 'UPLOAD_LIMIT_EXCEEDED';
      if (reason === 'quotaExceeded') code = 'QUOTA_EXCEEDED';

      return NextResponse.json(
        { success: false, code, error: message },
        { status: googleRes.status >= 400 ? googleRes.status : 500 }
      );
    }

    // Final chunk completed (200 or 201)
    const videoId = parsed?.id || '';
    if (uid && videoId) {
      try {
        await adminDb
          .collection('users')
          .doc(uid)
          .collection('scheduled_uploads')
          .doc(videoId)
          .set({
            videoId,
            fileName,
            title: title || parsed?.snippet?.title || fileName,
            publishAt: parsed?.status?.publishAt || publishAt || '',
            privacyStatus: parsed?.status?.privacyStatus || 'private',
            uploadedAt: Date.now(),
          });
      } catch (fsErr) {
        console.warn('Could not persist scheduled upload log:', fsErr);
      }
    }

    return NextResponse.json({
      success: true,
      status: 'completed',
      videoId,
      youtubeUrl: videoId ? `https://www.youtube.com/watch?v=${videoId}` : '',
      publishAt: parsed?.status?.publishAt || publishAt || '',
      privacyStatus: parsed?.status?.privacyStatus || 'private',
    });
  } catch (error: any) {
    console.error('Upload chunk proxy error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Chunk upload failed' },
      { status: 500 }
    );
  }
}
