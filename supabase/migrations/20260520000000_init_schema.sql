-- Create Profiles table containing core user state and streak tracking
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY, -- Will correspond directly to auth.users id
    instagram_username TEXT,
    niche TEXT NOT NULL,
    timezone TEXT DEFAULT 'Europe/Dublin' NOT NULL,
    current_streak INT DEFAULT 0 NOT NULL,
    max_streak INT DEFAULT 0 NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Store Meta Graph API credentials securely
CREATE TABLE IF NOT EXISTS public.instagram_auths (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    access_token TEXT NOT NULL, -- Stored securely on server-side
    instagram_business_account_id TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_profile_auth UNIQUE (profile_id)
);

-- Active daily tasks for the user's 7-day schedule
CREATE TABLE IF NOT EXISTS public.daily_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    task_date DATE NOT NULL, -- Logical date in user's local timezone (YYYY-MM-DD)
    title TEXT NOT NULL, -- e.g., "Film Behind-The-Scenes Setup"
    instructions TEXT NOT NULL, -- Short instruction on how to execute
    format TEXT NOT NULL CHECK (format IN ('VIDEO', 'IMAGE', 'CAROUSEL')), -- Reel, Single Post, Carousel
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'COMPLETED_MANUAL', 'COMPLETED_AUTO', 'FAILED')),
    verified_at TIMESTAMPTZ,
    meta_media_id TEXT, -- Linked Instagram post ID to prevent double verification
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_task_date_per_profile UNIQUE (profile_id, task_date)
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instagram_auths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_tasks ENABLE ROW LEVEL SECURITY;

-- Simple policies (authenticated users read/write their own records)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Users can manage their own profiles' AND tablename = 'profiles'
    ) THEN
        CREATE POLICY "Users can manage their own profiles" ON public.profiles
            FOR ALL USING (auth.uid() = id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Users can manage their own auth data' AND tablename = 'instagram_auths'
    ) THEN
        CREATE POLICY "Users can manage their own auth data" ON public.instagram_auths
            FOR ALL USING (auth.uid() = profile_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Users can manage their own daily tasks' AND tablename = 'daily_tasks'
    ) THEN
        CREATE POLICY "Users can manage their own daily tasks" ON public.daily_tasks
            FOR ALL USING (auth.uid() = profile_id);
    END IF;
END
$$;
