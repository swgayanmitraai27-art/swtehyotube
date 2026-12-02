import { NextRequest, NextResponse } from 'next/server';
import { hasYouTubeUploadScope } from '@/lib/youtube';
import { adminDb } from '@/lib/firebase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const uid = searchParams.get('uid');

    if (!uid) {
      return NextResponse.json({ error: 'Missing uid parameter' }, { status: 400 });
    }

    const { connected, hasUploadScope } = await hasYouTubeUploadScope(uid);

    let uploadedHistory: Array<{
      videoId: string;
      fileName: string;
      title: string;
      publishAt: string;
      uploadedAt: number;
    }> = [];

    try {
      const snap = await adminDb
        .collection('users')
        .doc(uid)
        .collection('scheduled_uploads')
        .orderBy('uploadedAt', 'desc')
        .limit(100)
        .get();

      uploadedHistory = snap.docs.map((d) => {
        const data = d.data();
        return {
          videoId: data.videoId || d.id,
          fileName: data.fileName || '',
          title: data.title || '',
          publishAt: data.publishAt || '',
          uploadedAt: data.uploadedAt || 0,
        };
      });
    } catch (err) {
      console.warn('Could not fetch scheduled_uploads history:', err);
    }

    return NextResponse.json({
      success: true,
      connected,
      hasUploadScope,
      uploadedHistory,
    });
  } catch (error: any) {
    console.error('Upload status check error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to check upload status' }, { status: 500 });
  }
}
