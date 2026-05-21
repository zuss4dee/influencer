import { redirect } from 'next/navigation';
import { getProfile } from '@/lib/db';

// USER_ZERO_ID — single-user beta mode
const USER_ZERO_ID = '00000000-0000-0000-0000-000000000000';

export default async function RootPage() {
  const profile = await getProfile(USER_ZERO_ID);

  if (profile?.niche) {
    // Profile exists and is set up — go to home
    redirect('/home');
  } else {
    // No profile yet — show welcome
    redirect('/welcome');
  }
}
