import { NextRequest, NextResponse } from 'next/server';
import { getTaskById, updateTask, getProfile, updateProfileStreak } from '@/lib/db';

// POST /api/tasks/manual-complete
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { taskId } = body;

    if (!taskId) {
      return NextResponse.json({ error: 'Missing required taskId' }, { status: 400 });
    }

    // 1. Fetch the target task details
    const task = await getTaskById(taskId);

    if (!task) {
      return NextResponse.json({ error: 'Task not found in database.' }, { status: 404 });
    }

    if (task.status !== 'PENDING') {
      return NextResponse.json({
        success: true,
        message: 'Task is already verified or completed.',
        task,
      });
    }

    // 2. Mark task as manually completed in database
    const updatedTask = await updateTask(taskId, {
      status: 'COMPLETED_MANUAL',
      verified_at: new Date().toISOString(),
    });

    if (!updatedTask) {
      return NextResponse.json({ error: 'Failed to update task state in database.' }, { status: 500 });
    }

    // 3. Fetch user profile and increment current streak
    const profile = await getProfile(task.profile_id);

    if (profile) {
      const newStreak = profile.current_streak + 1;
      const newMaxStreak = Math.max(newStreak, profile.max_streak);

      await updateProfileStreak(task.profile_id, newStreak, newMaxStreak);
    }

    return NextResponse.json({
      success: true,
      message: 'Task marked completed manually.',
      task: updatedTask,
    });
  } catch (error: any) {
    console.error('API /api/tasks/manual-complete Exception:', error);
    return NextResponse.json({ error: error.message || 'Operation failed' }, { status: 500 });
  }
}
