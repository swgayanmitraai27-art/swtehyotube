import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { DEFAULT_CREATOR_PERSONA } from '@/lib/constants';
import { generateVideoUploadMetadata } from '@/lib/gemini';
import { CreatorPersonaConfig } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface VideoInputItem {
  id: string;
  fileName: string;
  dayNumber: number | null;
  topicHint: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      uid,
      videos,
      isShort = true,
      language = '',
      channelAbout = '',
      channelNiche = '',
      appLink,
      websiteLink,
      extraInstructions = '',
      fixedFooter = '',
    } = body as {
      uid?: string;
      videos: VideoInputItem[];
      isShort?: boolean;
      language?: string;
      channelAbout?: string;
      channelNiche?: string;
      appLink?: string;
      websiteLink?: string;
      extraInstructions?: string;
      fixedFooter?: string;
    };

    if (!Array.isArray(videos) || videos.length === 0) {
      return NextResponse.json({ error: 'No videos provided for metadata generation.' }, { status: 400 });
    }

    let persona: CreatorPersonaConfig = { ...DEFAULT_CREATOR_PERSONA };
    if (uid) {
      try {
        const userDoc = await adminDb.collection('users').doc(uid).get();
        const userData = userDoc.data() || {};
        const personaDoc = await adminDb.collection('users').doc(uid).collection('settings').doc('persona').get();
        if (personaDoc.exists) {
          persona = { ...DEFAULT_CREATOR_PERSONA, ...(personaDoc.data() as Partial<CreatorPersonaConfig>) };
        } else {
          persona = {
            ...DEFAULT_CREATOR_PERSONA,
            channelName: userData.channelTitle || 'My Channel',
            creatorName: userData.displayName || 'Creator',
          };
        }
      } catch (err) {
        console.warn('Could not load persona for video meta generation:', err);
      }
    }

    // Limit to 15 per API call so serverless execution stays fast; UI batches automatically if > 15
    const batch = videos.slice(0, 15);
    const results: Record<string, { title: string; description: string; tags: string[] }> = {};

    const concurrency = 3;
    for (let i = 0; i < batch.length; i += concurrency) {
      const slice = batch.slice(i, i + concurrency);
      const generated = await Promise.all(
        slice.map(async (item) => {
          const meta = await generateVideoUploadMetadata({
            fileName: item.fileName,
            dayNumber: item.dayNumber,
            topicHint: item.topicHint,
            persona,
            isShort,
            language: language || persona.languageMode,
            channelAbout,
            channelNiche,
            appLink,
            websiteLink,
            extraInstructions,
            fixedFooter,
          });
          return { id: item.id, meta };
        })
      );
      for (const entry of generated) {
        results[entry.id] = entry.meta;
      }
    }

    return NextResponse.json({ success: true, metadataById: results });
  } catch (error: any) {
    console.error('Generate video metadata error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to generate video metadata' },
      { status: 500 }
    );
  }
}
