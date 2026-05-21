/**
 * Meta Graph API Integration Client Wrapper
 * Handles read-only Instagram profile queries and post verification media feeds.
 */

const META_GRAPH_VERSION = 'v19.0';
const BASE_URL = 'https://graph.facebook.com';

export interface MetaPageData {
  id: string;
  name: string;
  access_token: string;
  category: string;
}

export interface InstagramBusinessAccount {
  instagramAccountId: string;
  instagramUsername: string;
  pageAccessToken: string;
  pageId: string;
}

export interface InstagramMediaItem {
  id: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  timestamp: string; // ISO-8601 string from Meta, e.g. "2026-05-20T12:00:00+0000"
  permalink: string;
}

/**
 * Exchanges a short-lived user access token for a long-lived (60 days) user access token.
 */
export async function exchangeShortLivedToken(shortLivedToken: string): Promise<string> {
  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;

  if (!appId || !appSecret) {
    throw new Error('Missing META_APP_ID or META_APP_SECRET environment variables.');
  }

  const params = new URLSearchParams({
    grant_type: 'fb_exchange_token',
    client_id: appId,
    client_secret: appSecret,
    fb_exchange_token: shortLivedToken,
  });

  const response = await fetch(`${BASE_URL}/${META_GRAPH_VERSION}/oauth/access_token?${params.toString()}`);
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error('Meta API Token Exchange Error:', errorData);
    throw new Error(`Meta token exchange failed: ${errorData.error?.message || response.statusText}`);
  }

  const data = await response.json();
  return data.access_token;
}

/**
 * Iterates through bound Facebook Pages to find and return the linked Instagram Business Account.
 * Returns the relevant page access token, page ID, and Instagram credentials.
 */
export async function getInstagramBusinessAccount(longLivedUserToken: string): Promise<InstagramBusinessAccount> {
  // Step 1: Get the list of pages managed by the user
  const pagesResponse = await fetch(
    `${BASE_URL}/${META_GRAPH_VERSION}/me/accounts?fields=id,name,access_token,category&access_token=${longLivedUserToken}`
  );

  if (!pagesResponse.ok) {
    const errorData = await pagesResponse.json().catch(() => ({}));
    throw new Error(`Failed to fetch Meta accounts: ${errorData.error?.message || pagesResponse.statusText}`);
  }

  const pagesData = await pagesResponse.json();
  const pages: MetaPageData[] = pagesData.data || [];

  if (pages.length === 0) {
    throw new Error('No Facebook Pages found managed by this account. Make sure a Facebook Page is set up.');
  }

  // Step 2: Loop through pages to find the connected Instagram Business account
  for (const page of pages) {
    const pageId = page.id;
    const pageAccessToken = page.access_token;

    const igResponse = await fetch(
      `${BASE_URL}/${META_GRAPH_VERSION}/${pageId}?fields=instagram_business_account&access_token=${pageAccessToken}`
    );

    if (!igResponse.ok) {
      continue; // Skip failing pages to be resilient
    }

    const igData = await igResponse.json();
    const instagramBusinessAccount = igData.instagram_business_account;

    if (instagramBusinessAccount && instagramBusinessAccount.id) {
      const instagramAccountId = instagramBusinessAccount.id;

      // Step 3: Fetch the Instagram Username for profile mapping
      const profileResponse = await fetch(
        `${BASE_URL}/${META_GRAPH_VERSION}/${instagramAccountId}?fields=username&access_token=${pageAccessToken}`
      );

      let instagramUsername = 'instagram_creator';
      if (profileResponse.ok) {
        const profileData = await profileResponse.json();
        instagramUsername = profileData.username || instagramUsername;
      }

      return {
        instagramAccountId,
        instagramUsername,
        pageAccessToken,
        pageId,
      };
    }
  }

  throw new Error('No Instagram Business Accounts found connected to your Facebook Pages. Verify your Instagram account is switched to Creator/Business and linked to a Facebook Page.');
}

/**
 * Fetches the user's latest 5 media entries from Instagram Graph API to match against task formats.
 */
export async function fetchRecentInstagramMedia(
  instagramAccountId: string,
  accessToken: string
): Promise<InstagramMediaItem[]> {
  const fields = 'id,media_type,timestamp,permalink';
  const limit = 5;

  const url = `${BASE_URL}/${META_GRAPH_VERSION}/${instagramAccountId}/media?fields=${fields}&limit=${limit}&access_token=${accessToken}`;
  const response = await fetch(url);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error('Meta fetchRecentInstagramMedia Error:', errorData);
    throw new Error(`Failed to fetch recent Instagram media: ${errorData.error?.message || response.statusText}`);
  }

  const data = await response.json();
  return data.data || [];
}
