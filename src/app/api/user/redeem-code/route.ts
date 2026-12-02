import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function safeEquals(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { uid, code } = body as { uid?: string; code?: string };

    if (!uid) {
      return NextResponse.json({ success: false, error: 'User login required.' }, { status: 400 });
    }

    const rawCode = String(code || '').trim();
    if (!rawCode) {
      return NextResponse.json({ success: false, error: 'Please enter a valid access code.' }, { status: 400 });
    }

    const normalizedUpper = rawCode.toUpperCase();

    // 1. Check server environment variables (UNLIMITED_REDEEM_CODE / UNLIMITED_REDEEM_CODES)
    const envRaw = [
      process.env.UNLIMITED_REDEEM_CODE || '',
      process.env.UNLIMITED_REDEEM_CODES || '',
    ]
      .join(',')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    let matched = envRaw.some((secret) => safeEquals(rawCode.toUpperCase(), secret.toUpperCase()));
    let creditsToGrant = 9999999;
    let grantUnlimited = true;
    let planToGrant = 'custom_bulk';

    // 2. Fallback: Check Firestore server-only `promo_codes` collection
    let firestorePromoConfigured = false;
    if (!matched) {
      try {
        const promoSnap = await adminDb.collection('promo_codes').limit(1).get();
        firestorePromoConfigured = !promoSnap.empty;

        const docUpper = await adminDb.collection('promo_codes').doc(normalizedUpper).get();
        const docExact = docUpper.exists ? docUpper : await adminDb.collection('promo_codes').doc(rawCode).get();

        if (docExact.exists) {
          const data = docExact.data() || {};
          if (data.active !== false) {
            matched = true;
            grantUnlimited = data.unlimited !== false;
            creditsToGrant = typeof data.credits === 'number' ? data.credits : 9999999;
            planToGrant = data.plan || 'custom_bulk';
          }
        }
      } catch (err) {
        console.warn('Could not check promo_codes collection:', err);
      }
    }

    if (!matched) {
      if (envRaw.length === 0 && !firestorePromoConfigured) {
        return NextResponse.json(
          {
            success: false,
            error:
              'Server par UNLIMITED_REDEEM_CODE configured nahi hai. Vercel Environment Variables mein UNLIMITED_REDEEM_CODE set karein (ya Firestore me promo_codes collection add karein).',
          },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { success: false, error: 'Invalid or expired access code.' },
        { status: 400 }
      );
    }

    // 3. Upgrade user in Firestore
    const userRef = adminDb.collection('users').doc(uid);
    const now = Date.now();
    await userRef.set(
      {
        credits: creditsToGrant,
        unlimitedCredits: grantUnlimited,
        plan: planToGrant,
        planExpiresAt: now + 100 * 365 * 24 * 60 * 60 * 1000,
        redeemedAt: now,
        updatedAt: now,
      },
      { merge: true }
    );

    return NextResponse.json({
      success: true,
      credits: creditsToGrant,
      unlimitedCredits: grantUnlimited,
      plan: planToGrant,
      message: '🎉 Unlimited Credits & Full Channel Automation Unlocked!',
    });
  } catch (error: any) {
    console.error('Redeem code error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to redeem code' },
      { status: 500 }
    );
  }
}
