import { NextRequest, NextResponse } from 'next/server';
import { fetchRecentInstagramMedia } from '@/lib/meta';
import { getLocalCurrentDate, isTimestampWithinLocalDate } from '@/lib/scheduler';
import {
  getAllInstagramAuths,
  getProfile,
  getTasksForDates,
  getExpiredPendingTasks,
  updateTask,
  updateProfileStreak,
} from '@/lib/db';

// Safely calculate yesterday's date string
function getLocalYesterdayDate(todayStr: string): string {
  const parts = todayStr.split('-');
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);

  const date = new Date(year, month, day);
  date.setDate(date.getDate() - 1);

  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');

  return `${yyyy}-${mm}-${dd}`;
}

// GET or POST /api/cron/verify-posts
export async function GET(request: NextRequest) {
  return handleVerification(request);
}

export async function POST(request: NextRequest) {
  return handleVerification(request);
}

async function handleVerification(request: NextRequest) {
  // 1. Authorize the cron task (checks for standard Vercel Cron headers or secret key)
  const authHeader = request.headers.get('Authorization');
  const cronSecret = process.env.CRON_SECRET;
  const { searchParams } = new URL(request.url);
  const force = searchParams.get('force') === 'true'; // Override security for manual dev testing

  if (cronSecret && cronSecret !== 'placeholder-cron-secret' && !force) {
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized cron trigger.' }, { status: 401 });
    }
  }

  const logs: string[] = [];
  logs.push(`Cron post-verification started at ${new Date().toISOString()}`);

  try {
    // 2. Fetch all active Instagram authorization mappings from resilient data layer
    const auths = await getAllInstagramAuths();

    if (!auths || auths.length === 0) {
      logs.push('No Instagram auth profiles found in database.');
      return NextResponse.json({ success: true, logs });
    }

    logs.push(`Found ${auths.length} profiles to process.`);

    for (const auth of auths) {
      const profile = auth.profiles;
      if (!profile) continue;

      const profileId = profile.id;
      const timezone = profile.timezone || 'Europe/Dublin';
      const instagramAccountId = auth.instagram_business_account_id;
      const accessToken = auth.access_token;

      logs.push(`Processing user: @${profile.instagram_username || profileId} (${timezone})`);

      // Determine today and yesterday dates in their local timezone
      const localTodayStr = getLocalCurrentDate(timezone);
      const localYesterdayStr = getLocalYesterdayDate(localTodayStr);

      // 3. Fetch active pending tasks for this user for today and yesterday
      const pendingTasks = await getTasksForDates(profileId, 'PENDING', [localTodayStr, localYesterdayStr]);

      if (!pendingTasks || pendingTasks.length === 0) {
        logs.push(`No pending tasks found for @${profile.instagram_username} on ${localYesterdayStr} or ${localTodayStr}.`);
        
        // 4. Handle streak reset expiration for expired PENDING tasks older than yesterday
        const expiredTasks = await getExpiredPendingTasks(profileId, localYesterdayStr);

        if (expiredTasks && expiredTasks.length > 0) {
          logs.push(`Found ${expiredTasks.length} expired pending tasks. Resetting streak.`);
          
          // Mark expired tasks as FAILED
          for (const extask of expiredTasks) {
            await updateTask(extask.id, { status: 'FAILED' });
          }

          // Reset streak to 0
          await updateProfileStreak(profileId, 0, profile.max_streak);
        }
        continue;
      }

      logs.push(`Found ${pendingTasks.length} pending tasks to verify.`);

      // 5. Query latest posts from Meta API (or simulate in Sandbox Mode)
      let mediaItems = [];
      if (accessToken && accessToken.startsWith('mock-token-')) {
        // High-fidelity Sandbox Integration
        // Dynamically simulate Instagram posts matching the pending tasks to make manual validation testing work flawlessly!
        logs.push(`Sandbox mode: generating mock Instagram posts for @${profile.instagram_username || profileId}`);
        for (const task of pendingTasks) {
          mediaItems.push({
            id: `mock-media-${task.format.toLowerCase()}-${task.task_date}`,
            media_type: task.format === 'CAROUSEL' ? 'CAROUSEL_ALBUM' : (task.format === 'VIDEO' ? 'VIDEO' : 'IMAGE'),
            timestamp: `${task.task_date}T12:00:00Z`,
            permalink: `https://instagram.com/p/mock-${task.format.toLowerCase()}-${task.task_date}`,
          });
        }
      } else {
        try {
          mediaItems = await fetchRecentInstagramMedia(instagramAccountId, accessToken);
          logs.push(`Fetched ${mediaItems.length} recent posts from Instagram API.`);
        } catch (metaErr: any) {
          logs.push(`API failure fetching media for @${profile.instagram_username}: ${metaErr.message}`);
          continue;
        }
      }

      // 6. Match Logic
      for (const task of pendingTasks) {
        let matched = false;

        for (const media of mediaItems) {
          // Check if post falls on correct local calendar day
          const dateMatch = isTimestampWithinLocalDate(media.timestamp, task.task_date, timezone);
          
          // Check if media format matches required format
          // Expected: VIDEO (maps to Instagram VIDEO Reels), IMAGE (IMAGE), CAROUSEL (CAROUSEL_ALBUM)
          let formatMatch = false;
          if (task.format === 'VIDEO' && media.media_type === 'VIDEO') {
            formatMatch = true;
          } else if (task.format === 'IMAGE' && media.media_type === 'IMAGE') {
            formatMatch = true;
          } else if (task.format === 'CAROUSEL' && media.media_type === 'CAROUSEL_ALBUM') {
            formatMatch = true;
          }

          if (dateMatch && formatMatch) {
            logs.push(`MATCH FOUND: Matched task ${task.id} (${task.format}) with media ${media.id} on ${task.task_date}.`);
            
            // Update task to COMPLETED_AUTO
            const updated = await updateTask(task.id, {
              status: 'COMPLETED_AUTO',
              verified_at: new Date().toISOString(),
              meta_media_id: media.id,
            });

            if (updated) {
              matched = true;
              
              // Increment current streak in user profile
              const currentProfile = await getProfile(profileId);

              if (currentProfile) {
                const newStreak = currentProfile.current_streak + 1;
                const newMaxStreak = Math.max(newStreak, currentProfile.max_streak);
                
                await updateProfileStreak(profileId, newStreak, newMaxStreak);
              }
            }
            break; // Stop checking media items for this task once matched
          }
        }

        if (!matched) {
          logs.push(`No match found yet for task date ${task.task_date} (${task.format}).`);
        }
      }

      // 7. Cleanup expired tasks older than yesterday that were missed
      const expiredTasks = await getExpiredPendingTasks(profileId, localYesterdayStr);

      if (expiredTasks && expiredTasks.length > 0) {
        logs.push(`Marking ${expiredTasks.length} old pending tasks as expired FAILED.`);
        
        for (const extask of expiredTasks) {
          await updateTask(extask.id, { status: 'FAILED' });
        }

        // Reset streak to 0
        await updateProfileStreak(profileId, 0, profile.max_streak);
      }
    }

    logs.push('Verification cron completed successfully.');
    return NextResponse.json({ success: true, logs });
  } catch (error: any) {
    console.error('API /api/cron/verify-posts Exception:', error);
    logs.push(`FATAL CRON EXCEPTION: ${error.message || error}`);
    return NextResponse.json({ error: error.message || 'Cron task failed', logs }, { status: 500 });
  }
}
