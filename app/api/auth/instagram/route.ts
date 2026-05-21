import { NextRequest, NextResponse } from 'next/server';
import { exchangeShortLivedToken, getInstagramBusinessAccount } from '@/lib/meta';
import { getProfiles, upsertProfile, upsertInstagramAuth } from '@/lib/db';

// GET /api/auth/instagram
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');
  const errorDescription = searchParams.get('error_description');

  const appId = process.env.META_APP_ID;
  const redirectUri = process.env.META_REDIRECT_URI;

  if (error) {
    console.error('Meta OAuth error callback:', error, errorDescription);
    return NextResponse.redirect(
      new URL(`/home?auth=error&message=${encodeURIComponent(errorDescription || 'OAuth failed')}`, request.url)
    );
  }

  if (!code) {
    if (!appId || !redirectUri) {
      return NextResponse.json(
        { error: 'Server misconfigured. Missing META_APP_ID or META_REDIRECT_URI in env.' },
        { status: 500 }
      );
    }

    const scope = ['instagram_basic', 'pages_show_list', 'pages_read_engagement'].join(',');
    const metaAuthUrl = `https://www.facebook.com/v19.0/dialog/oauth?client_id=${appId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${scope}&response_type=code`;
    return NextResponse.redirect(metaAuthUrl);
  }

  try {
    const shortLivedResponse = await fetch(
      `https://graph.facebook.com/v19.0/oauth/access_token?client_id=${appId}&client_secret=${process.env.META_APP_SECRET}&redirect_uri=${encodeURIComponent(redirectUri || '')}&code=${code}`
    );

    if (!shortLivedResponse.ok) {
      const errorJson = await shortLivedResponse.json().catch(() => ({}));
      throw new Error(`Failed code exchange: ${errorJson.error?.message || shortLivedResponse.statusText}`);
    }

    const shortLivedData = await shortLivedResponse.json();
    const longLivedToken = await exchangeShortLivedToken(shortLivedData.access_token);
    const igAccount = await getInstagramBusinessAccount(longLivedToken);

    const profiles = await getProfiles();
    if (!profiles || profiles.length === 0) {
      throw new Error('No user profile found. Please onboard first.');
    }

    const profile = profiles[0];
    profile.instagram_username = igAccount.instagramUsername;
    await upsertProfile(profile);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 60);

    await upsertInstagramAuth({
      profile_id: profile.id,
      access_token: igAccount.pageAccessToken,
      instagram_business_account_id: igAccount.instagramAccountId,
      expires_at: expiresAt.toISOString(),
      updated_at: new Date().toISOString(),
    });

    return NextResponse.redirect(new URL('/home?auth=success', request.url));
  } catch (err: any) {
    console.error('OAuth Callback exception:', err);
    return NextResponse.redirect(
      new URL(`/home?auth=error&message=${encodeURIComponent(err.message || 'Verification failed')}`, request.url)
    );
  }
}
