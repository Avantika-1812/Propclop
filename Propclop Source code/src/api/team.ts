import { supabase } from '../lib/supabaseClient';
import { TeamMember } from '../types';

export async function getTeamMembers(): Promise<TeamMember[]> {
  const { data, error } = await supabase.from('team_members').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data as TeamMember[];
}

export async function createTeamMember(input: { name: string; phone?: string; role?: string }) {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('team_members')
    .insert({ ...input, user_id: userData.user!.id })
    .select()
    .single();
  if (error) throw error;
  return data as TeamMember;
}

export async function deleteTeamMember(id: string) {
  const { error } = await supabase.from('team_members').delete().eq('id', id);
  if (error) throw error;
}
