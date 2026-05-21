import { NextRequest, NextResponse } from 'next/server';
import { USER_ZERO_ID } from '@/app/api/profiles/setup/route';
import { getProfile, upsertProfile, upsertInstagramAuth } from '@/lib/db';

// POST /api/auth/instagram/mock
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { username } = body;

    if (!username) {
      return NextResponse.json({ error: 'Instagram username is required for linking.' }, { status: 400 });
    }

    // 1. Fetch User Zero profile, or if it doesn't exist, create a fallback
    let profile = await getProfile(USER_ZERO_ID);
    if (!profile) {
      profile = await upsertProfile({
        id: USER_ZERO_ID,
        niche: 'Irish Specialty Coffee & Cafes',
        timezone: 'Europe/Dublin',
        current_streak: 0,
        max_streak: 0,
        instagram_username: username,
      });
    } else {
      profile.instagram_username = username;
      await upsertProfile(profile);
    }

    // 2. Insert mock instagram auth mapping in db
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 60);

    await upsertInstagramAuth({
      profile_id: USER_ZERO_ID,
      access_token: `mock-token-${username}`,
      instagram_business_account_id: `mock-business-id-${username}`,
      expires_at: expiresAt.toISOString(),
    });

    return NextResponse.json({
      success: true,
      message: `Linked Sandbox account @${username} successfully!`,
      profile,
    });
  } catch (error: any) {
    console.error('API /api/auth/instagram/mock Exception:', error);
    return NextResponse.json({ error: error.message || 'Mock linkage failed' }, { status: 500 });
  }
}
