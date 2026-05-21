import { supabaseAdmin } from './supabase';
import fs from 'fs';
import path from 'path';

// Construct the JSON DB file path inside the workspace
const DB_FILE = path.join(process.cwd(), 'local_db.json');

// Helper to initialize local DB if it doesn't exist
function initLocalDb() {
  if (!fs.existsSync(DB_FILE)) {
    const initialData = {
      profiles: [],
      instagram_auths: [],
      daily_tasks: [],
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
  }
}

// Read the JSON file synchronously
function readLocalDb() {
  initLocalDb();
  try {
    const content = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(content);
  } catch (err) {
    console.error('Error reading local_db.json, using clean state:', err);
    return { profiles: [], instagram_auths: [], daily_tasks: [] };
  }
}

// Write to the JSON file synchronously
function writeLocalDb(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing to local_db.json:', err);
  }
}

// Helper to check if Supabase URL is using placeholder keys
export const isPlaceholderDb = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  return url.includes('placeholder-project') || anonKey === 'placeholder-anon-key' || !url;
};

// --- DATA LAYER ACTIONS ---

export async function getProfile(profileId: string): Promise<any> {
  if (!isPlaceholderDb()) {
    try {
      const { data, error } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('id', profileId)
        .single();
      if (!error && data) return data;
    } catch (e) {
      console.warn('Real Supabase query failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  return db.profiles.find((p: any) => p.id === profileId) || null;
}

export async function getProfiles(): Promise<any[]> {
  if (!isPlaceholderDb()) {
    try {
      const { data, error } = await supabaseAdmin.from('profiles').select('*').limit(1);
      if (!error && data) return data;
    } catch (e) {
      console.warn('Real Supabase query failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  return db.profiles;
}

export async function upsertProfile(profile: any): Promise<any> {
  if (!isPlaceholderDb()) {
    try {
      const { data, error } = await supabaseAdmin
        .from('profiles')
        .upsert(profile, { onConflict: 'id' })
        .select('*')
        .single();
      if (!error && data) return data;
    } catch (e) {
      console.warn('Real Supabase upsert failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  const idx = db.profiles.findIndex((p: any) => p.id === profile.id);
  const newProfile = {
    ...profile,
    created_at: profile.created_at || new Date().toISOString(),
  };
  if (idx >= 0) {
    db.profiles[idx] = { ...db.profiles[idx], ...newProfile };
  } else {
    db.profiles.push(newProfile);
  }
  writeLocalDb(db);
  return newProfile;
}

export async function getInstagramAuth(profileId: string): Promise<any> {
  if (!isPlaceholderDb()) {
    try {
      const { data, error } = await supabaseAdmin
        .from('instagram_auths')
        .select('instagram_business_account_id, updated_at')
        .eq('profile_id', profileId)
        .single();
      if (!error && data) return data;
    } catch (e) {
      console.warn('Real Supabase query failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  return db.instagram_auths.find((a: any) => a.profile_id === profileId) || null;
}

export async function getAllInstagramAuths(): Promise<any[]> {
  if (!isPlaceholderDb()) {
    try {
      const { data, error } = await supabaseAdmin
        .from('instagram_auths')
        .select('*, profiles(*)');
      if (!error && data) return data;
    } catch (e) {
      console.warn('Real Supabase query failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  return db.instagram_auths.map((auth: any) => {
    const profile = db.profiles.find((p: any) => p.id === auth.profile_id);
    return { ...auth, profiles: profile || null };
  });
}

export async function upsertInstagramAuth(auth: any): Promise<any> {
  if (!isPlaceholderDb()) {
    try {
      const { data, error } = await supabaseAdmin
        .from('instagram_auths')
        .upsert(auth)
        .select('*');
      if (!error) return auth;
    } catch (e) {
      console.warn('Real Supabase upsert failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  const idx = db.instagram_auths.findIndex((a: any) => a.profile_id === auth.profile_id);
  const newAuth = {
    id: auth.id || `auth-${Date.now()}`,
    ...auth,
    updated_at: new Date().toISOString(),
  };
  if (idx >= 0) {
    db.instagram_auths[idx] = { ...db.instagram_auths[idx], ...newAuth };
  } else {
    db.instagram_auths.push(newAuth);
  }
  writeLocalDb(db);
  return newAuth;
}

export async function getTasks(profileId: string): Promise<any[]> {
  if (!isPlaceholderDb()) {
    try {
      const { data, error } = await supabaseAdmin
        .from('daily_tasks')
        .select('*')
        .eq('profile_id', profileId)
        .order('task_date', { ascending: true });
      if (!error && data) return data;
    } catch (e) {
      console.warn('Real Supabase query failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  return db.daily_tasks
    .filter((t: any) => t.profile_id === profileId)
    .sort((a: any, b: any) => a.task_date.localeCompare(b.task_date));
}

export async function getTaskById(taskId: string): Promise<any> {
  if (!isPlaceholderDb()) {
    try {
      const { data, error } = await supabaseAdmin
        .from('daily_tasks')
        .select('*')
        .eq('id', taskId)
        .single();
      if (!error && data) return data;
    } catch (e) {
      console.warn('Real Supabase query failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  return db.daily_tasks.find((t: any) => t.id === taskId) || null;
}

export async function updateTask(taskId: string, updates: any): Promise<any> {
  if (!isPlaceholderDb()) {
    try {
      const { data, error } = await supabaseAdmin
        .from('daily_tasks')
        .update(updates)
        .eq('id', taskId)
        .select('*')
        .single();
      if (!error && data) return data;
    } catch (e) {
      console.warn('Real Supabase update failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  const idx = db.daily_tasks.findIndex((t: any) => t.id === taskId);
  if (idx >= 0) {
    db.daily_tasks[idx] = { ...db.daily_tasks[idx], ...updates };
    writeLocalDb(db);
    return db.daily_tasks[idx];
  }
  return null;
}

export async function deleteFutureTasks(profileId: string, startDateStr: string): Promise<void> {
  if (!isPlaceholderDb()) {
    try {
      await supabaseAdmin
        .from('daily_tasks')
        .delete()
        .eq('profile_id', profileId)
        .gte('task_date', startDateStr);
      return;
    } catch (e) {
      console.warn('Real Supabase delete failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  db.daily_tasks = db.daily_tasks.filter(
    (t: any) => !(t.profile_id === profileId && t.task_date >= startDateStr)
  );
  writeLocalDb(db);
}

export async function upsertTasks(tasks: any[]): Promise<any[]> {
  if (!isPlaceholderDb()) {
    try {
      const { data, error } = await supabaseAdmin
        .from('daily_tasks')
        .upsert(tasks, { onConflict: 'profile_id,task_date' })
        .select('*');
      if (!error && data) return data;
    } catch (e) {
      console.warn('Real Supabase upsert failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  const result: any[] = [];
  for (const task of tasks) {
    const idx = db.daily_tasks.findIndex(
      (t: any) => t.profile_id === task.profile_id && t.task_date === task.task_date
    );
    const newTask = {
      id: task.id || `task-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      created_at: new Date().toISOString(),
      ...task,
    };
    if (idx >= 0) {
      db.daily_tasks[idx] = { ...db.daily_tasks[idx], ...newTask };
    } else {
      db.daily_tasks.push(newTask);
    }
    result.push(newTask);
  }
  writeLocalDb(db);
  return result;
}

export async function getTasksForDates(
  profileId: string,
  status: string,
  dates: string[]
): Promise<any[]> {
  if (!isPlaceholderDb()) {
    try {
      const { data, error } = await supabaseAdmin
        .from('daily_tasks')
        .select('*')
        .eq('profile_id', profileId)
        .eq('status', status)
        .in('task_date', dates);
      if (!error && data) return data;
    } catch (e) {
      console.warn('Real Supabase query failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  return db.daily_tasks.filter(
    (t: any) => t.profile_id === profileId && t.status === status && dates.includes(t.task_date)
  );
}

export async function getExpiredPendingTasks(profileId: string, yesterdayStr: string): Promise<any[]> {
  if (!isPlaceholderDb()) {
    try {
      const { data, error } = await supabaseAdmin
        .from('daily_tasks')
        .select('*')
        .eq('profile_id', profileId)
        .eq('status', 'PENDING')
        .lt('task_date', yesterdayStr);
      if (!error && data) return data;
    } catch (e) {
      console.warn('Real Supabase query failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  return db.daily_tasks.filter(
    (t: any) => t.profile_id === profileId && t.status === 'PENDING' && t.task_date < yesterdayStr
  );
}

export async function updateProfileStreak(
  profileId: string,
  streak: number,
  maxStreak: number
): Promise<void> {
  if (!isPlaceholderDb()) {
    try {
      await supabaseAdmin
        .from('profiles')
        .update({ current_streak: streak, max_streak: maxStreak })
        .eq('id', profileId);
      return;
    } catch (e) {
      console.warn('Real Supabase update failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  const idx = db.profiles.findIndex((p: any) => p.id === profileId);
  if (idx >= 0) {
    db.profiles[idx].current_streak = streak;
    db.profiles[idx].max_streak = maxStreak;
    writeLocalDb(db);
  }
}

export async function updateProfileNiche(
  profileId: string,
  niche: string,
  timezone: string
): Promise<void> {
  if (!isPlaceholderDb()) {
    try {
      await supabaseAdmin
        .from('profiles')
        .update({ niche, timezone })
        .eq('id', profileId);
      return;
    } catch (e) {
      console.warn('Real Supabase update failed, falling back to local JSON DB:', e);
    }
  }

  const db = readLocalDb();
  const idx = db.profiles.findIndex((p: any) => p.id === profileId);
  if (idx >= 0) {
    db.profiles[idx].niche = niche;
    db.profiles[idx].timezone = timezone;
    writeLocalDb(db);
  }
}
