import { NextRequest, NextResponse } from 'next/server';
import { generate7DayPlaybook } from '@/lib/gemini';
import { getLocalCurrentDate } from '@/lib/scheduler';
import { upsertProfile, deleteFutureTasks, upsertTasks } from '@/lib/db';

// Stable UUID representing User Zero in our local validation environment
export const USER_ZERO_ID = '00000000-0000-0000-0000-000000000000';

function addDaysToLocalDateString(dateStr: string, days: number): string {
  const parts = dateStr.split('-');
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);

  const date = new Date(year, month, day);
  date.setDate(date.getDate() + days);

  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');

  return `${yyyy}-${mm}-${dd}`;
}

// POST /api/profiles/setup
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { niche, timezone } = body;

    if (!niche) {
      return NextResponse.json({ error: 'Please enter a niche.' }, { status: 400 });
    }

    const resolvedTimezone = timezone || 'Europe/Dublin';

    // 1. Create or upsert the User Zero profile record
    let profile;
    try {
      profile = await upsertProfile({
        id: USER_ZERO_ID,
        instagram_username: null, // Connected during OAuth
        niche: niche,
        timezone: resolvedTimezone,
        current_streak: 0,
        max_streak: 0,
      });
    } catch (profileError: any) {
      console.error('Failed to create/upsert User Zero profile:', profileError);
      return NextResponse.json({ error: `Database upsert failed: ${profileError?.message || profileError}` }, { status: 500 });
    }

    // 2. Generate 7-day playbook tasks
    const generatedTasks = await generate7DayPlaybook(niche);

    // 3. Resolve calendar dates starting from today in target timezone
    const todayStr = getLocalCurrentDate(resolvedTimezone);

    const taskPayloads = generatedTasks.map((task) => {
      const targetDate = addDaysToLocalDateString(todayStr, task.dayNumber - 1);
      return {
        profile_id: USER_ZERO_ID,
        task_date: targetDate,
        title: task.title,
        instructions: task.instructions,
        format: task.format,
        status: 'PENDING',
      };
    });

    // 4. Delete future tasks and insert new schedule
    try {
      await deleteFutureTasks(USER_ZERO_ID, todayStr);
      await upsertTasks(taskPayloads);
    } catch (tasksUpsertError: any) {
      console.error('Failed to insert initial tasks:', tasksUpsertError);
      return NextResponse.json({ error: `Task generation failed: ${tasksUpsertError.message || tasksUpsertError}` }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      profile,
    });
  } catch (error: any) {
    console.error('API /api/profiles/setup Exception:', error);
    return NextResponse.json({ error: error.message || 'Setup failed' }, { status: 500 });
  }
}
