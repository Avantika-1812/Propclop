import { supabase } from '../lib/supabaseClient';

export interface ProfileUpdate {
  name?: string;
  business_name?: string | null;
  phone?: string | null;
  rera_number?: string | null;
}

let reraSupport: Promise<boolean> | null = null;

// The RERA column arrives with supabase/phase14_broker_rera.sql. Until that has been run,
// asking for the column would break every query that names it, so check once and cache.
export function supportsRera(): Promise<boolean> {
  if (!reraSupport) {
    reraSupport = Promise.resolve(
      supabase.from('profiles').select('rera_number').limit(1)
    ).then(({ error }) => !error || error.code !== '42703').catch(() => false);
  }
  return reraSupport;
}

export async function updateMyProfile(changes: ProfileUpdate): Promise<void> {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error('You need to be logged in.');
  const { error } = await supabase.from('profiles').update(changes).eq('id', userData.user.id);
  if (error) {
    if (error.code === '23514') throw new Error('That RERA number doesn\'t look right — use letters, numbers, / . - only.');
    throw error;
  }
}
