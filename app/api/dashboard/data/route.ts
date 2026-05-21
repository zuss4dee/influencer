import { NextRequest, NextResponse } from 'next/server';
import { USER_ZERO_ID } from '@/app/api/profiles/setup/route';
import { getProfile, getInstagramAuth, getTasks } from '@/lib/db';

function getLocalDateString(timezone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
}

// GET /api/dashboard/data
export async function GET(request: NextRequest) {
  try {
    const profile = await getProfile(USER_ZERO_ID);

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found. Please onboard first.' }, { status: 404 });
    }

    const igAuth = await getInstagramAuth(USER_ZERO_ID);
    const isConnected = !!igAuth;

    const tasks = await getTasks(USER_ZERO_ID);
    const localToday = getLocalDateString(profile.timezone || 'Europe/Dublin');

    // Derive today's task and upcoming tasks for the home screen
    const todayTask = tasks.find((t: any) => t.task_date === localToday) ?? null;
    const upcomingTasks = tasks.filter((t: any) => t.task_date !== localToday);

    return NextResponse.json({
      success: true,
      profile,
      isConnected,
      instagramUsername: profile.instagram_username,
      tasks: tasks || [],
      todayTask,
      upcomingTasks,
      localToday,
    });
  } catch (error: any) {
    console.error('API /api/dashboard/data Exception:', error);
    return NextResponse.json({ error: error.message || 'Failed to load dashboard data' }, { status: 500 });
  }
}
