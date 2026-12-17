import { supabase } from '../lib/supabaseClient';
import { Property, Profile, VerificationStatus } from '../types';

export type AdminProperty = Property & {
  lister?: { name: string; business_name: string | null; phone: string | null; role: string } | null;
};

const WITH_LISTER = '*, lister:profiles(name, business_name, phone, role)';

// Only listings that are trying to go live need review. A broker's private CRM properties
// (not public) and sold/rented homes stay out of the queue until they're made public.
export async function getPendingProperties(): Promise<AdminProperty[]> {
  const { data, error } = await supabase
    .from('properties')
    .select(WITH_LISTER)
    .eq('verification_status', 'pending')
    .eq('is_public', true)
    .eq('status', 'available')
    .order('updated_at', { ascending: true });
  if (error) throw error;
  return data as unknown as AdminProperty[];
}

export async function getRecentlyReviewedProperties(limit = 30): Promise<AdminProperty[]> {
  const { data, error } = await supabase
    .from('properties')
    .select(WITH_LISTER)
    .neq('verification_status', 'pending')
    .order('updated_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data as unknown as AdminProperty[];
}

export async function setVerificationStatus(id: string, status: VerificationStatus, notes?: string) {
  const { error } = await supabase.rpc('admin_set_verification', { prop_id: id, new_status: status, notes: notes || null });
  if (error) throw error;
}

export async function getAllUsers(): Promise<Profile[]> {
  const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data as Profile[];
}

// Requires supabase/phase16. Admin-only on the server; broker/owner/buyer only.
export async function setUserRole(userId: string, role: 'broker' | 'owner' | 'buyer') {
  const { error } = await supabase.rpc('admin_set_role', { target_user: userId, new_role: role });
  if (error) {
    if (error.code === 'PGRST202') throw new Error('Run supabase/phase16_listing_reports.sql to enable role changes.');
    throw error;
  }
}
