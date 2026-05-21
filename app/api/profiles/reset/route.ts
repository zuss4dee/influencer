import { NextRequest, NextResponse } from 'next/server';
import { USER_ZERO_ID } from '@/app/api/profiles/setup/route';
import { deleteFutureTasks, updateProfileStreak } from '@/lib/db';
import fs from 'fs';
import path from 'path';

// POST /api/profiles/reset
// Clears all tasks and resets streak for User Zero (demo reset action)
export async function POST(request: NextRequest) {
  try {
    const today = new Date().toISOString().split('T')[0];

    // Delete all tasks from today onwards
    await deleteFutureTasks(USER_ZERO_ID, '2000-01-01'); // clear everything

    // Reset streak
    await updateProfileStreak(USER_ZERO_ID, 0, 0);

    // Also clear the profile from local_db to force fresh onboarding
    const dbPath = path.join(process.cwd(), 'local_db.json');
    if (fs.existsSync(dbPath)) {
      const raw = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
      raw.profiles = raw.profiles.filter((p: any) => p.id !== USER_ZERO_ID);
      raw.instagram_auths = raw.instagram_auths.filter((a: any) => a.profile_id !== USER_ZERO_ID);
      raw.daily_tasks = raw.daily_tasks.filter((t: any) => t.profile_id !== USER_ZERO_ID);
      fs.writeFileSync(dbPath, JSON.stringify(raw, null, 2), 'utf-8');
    }

    return NextResponse.json({ success: true, message: 'Demo reset complete. Redirecting to welcome.' });
  } catch (error: any) {
    console.error('API /api/profiles/reset Exception:', error);
    return NextResponse.json({ error: error.message || 'Reset failed' }, { status: 500 });
  }
}
