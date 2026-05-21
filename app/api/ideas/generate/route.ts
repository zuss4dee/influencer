import { NextRequest, NextResponse } from 'next/server';
import { generate7DayPlaybook } from '@/lib/gemini';
import { getLocalCurrentDate } from '@/lib/scheduler';
import { getProfiles, deleteFutureTasks, upsertTasks, updateProfileNiche } from '@/lib/db';

// Safely increment local YYYY-MM-DD date strings without timezone shifts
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

// POST /api/ideas/generate
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    let { profileId, niche, timezone } = body;

    // Resolve profile details from DB if not provided in request
    if (!profileId) {
      const profiles = await getProfiles();

      if (!profiles || profiles.length === 0) {
        return NextResponse.json({ error: 'No user profile found in database. Create a profile first.' }, { status: 404 });
      }
      profileId = profiles[0].id;
      niche = niche || profiles[0].niche;
      timezone = timezone || profiles[0].timezone;
    }

    if (!niche) {
      return NextResponse.json({ error: 'Niche is required to generate a playbook.' }, { status: 400 });
    }

    const resolvedTimezone = timezone || 'Europe/Dublin';

    // 1. Generate 7-day playbook tasks using Gemini client
    const generatedTasks = await generate7DayPlaybook(niche);

    // 2. Resolve target logical calendar dates starting from today in user's timezone
    const todayStr = getLocalCurrentDate(resolvedTimezone);

    // 3. Format into payload
    const taskPayloads = generatedTasks.map((task) => {
      const targetDate = addDaysToLocalDateString(todayStr, task.dayNumber - 1);
      return {
        profile_id: profileId,
        task_date: targetDate,
        title: task.title,
        instructions: task.instructions,
        format: task.format,
        status: 'PENDING',
      };
    });

    // 4. Delete existing future pending tasks to prevent overlap and upsert new playbook
    await deleteFutureTasks(profileId, todayStr);
    const insertedTasks = await upsertTasks(taskPayloads);

    // 5. Update user profile niche if modified
    await updateProfileNiche(profileId, niche, resolvedTimezone);

    return NextResponse.json({
      success: true,
      niche,
      timezone: resolvedTimezone,
      tasks: insertedTasks,
    });
  } catch (error: any) {
    console.error('API /api/ideas/generate Exception:', error);
    return NextResponse.json({ error: error.message || 'Playbook generation failed' }, { status: 500 });
  }
}
