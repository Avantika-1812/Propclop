import { supabase } from '../lib/supabaseClient';
import { SavedProperty } from '../types';

export async function getSavedProperties(): Promise<SavedProperty[]> {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];
  const { data, error } = await supabase
    .from('saved_properties')
    .select('*, property:properties(*, broker:profiles(name, business_name, phone))')
    .eq('buyer_id', userData.user.id)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as unknown as SavedProperty[];
}

export async function isPropertySaved(propertyId: string): Promise<boolean> {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return false;
  const { data, error } = await supabase
    .from('saved_properties')
    .select('id')
    .eq('buyer_id', userData.user.id)
    .eq('property_id', propertyId)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function saveProperty(propertyId: string) {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error('You must be signed in to save a listing');
  const { error } = await supabase.from('saved_properties').insert({ buyer_id: userData.user.id, property_id: propertyId });
  if (error) throw error;
}

export async function unsaveProperty(propertyId: string) {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return;
  const { error } = await supabase
    .from('saved_properties')
    .delete()
    .eq('buyer_id', userData.user.id)
    .eq('property_id', propertyId);
  if (error) throw error;
}
