import { supabase } from '../lib/supabaseClient';
import { Contact } from '../types';

export async function getContacts(): Promise<Contact[]> {
  const { data, error } = await supabase
    .from('contacts')
    .select('*, notes(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as unknown as Contact[];
}

export async function getContact(id: string): Promise<Contact> {
  const { data, error } = await supabase
    .from('contacts')
    .select('*, notes(*)')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as unknown as Contact;
}

export async function createContact(input: Partial<Contact>) {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('contacts')
    .insert({ ...input, user_id: userData.user!.id })
    .select()
    .single();
  if (error) throw error;
  return data as Contact;
}

export async function updateContact(id: string, input: Partial<Contact>) {
  const { data, error } = await supabase.from('contacts').update(input).eq('id', id).select().single();
  if (error) throw error;
  return data as Contact;
}

export async function deleteContact(id: string) {
  const { error } = await supabase.from('contacts').delete().eq('id', id);
  if (error) throw error;
}

export async function addContactNote(contactId: string, content: string) {
  const { data, error } = await supabase.from('notes').insert({ contact_id: contactId, content }).select().single();
  if (error) throw error;
  await supabase.from('contacts').update({ last_contacted: new Date().toISOString() }).eq('id', contactId);
  return data;
}
