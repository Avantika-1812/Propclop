import { supabase } from '../lib/supabaseClient';
import { Lead, LeadStatus } from '../types';

export interface SubmitLeadInput {
  property_id: string;
  name: string;
  phone: string;
  email?: string;
  message?: string;
}

export async function submitLead(input: SubmitLeadInput) {
  // buyer_id and status are assigned by the database from the caller's
  // session; the client is only allowed to supply contact details.
  const { error } = await supabase.from('leads').insert(input);
  if (error) throw error;
}

export async function getMyLeads(): Promise<Lead[]> {
  const { data, error } = await supabase
    .from('leads')
    .select('*, property:properties(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as unknown as Lead[];
}

// --- Admin-only ---

// Includes the lister's contact so admins can follow up with the owner/broker from the inbox.
export async function getAllLeads(): Promise<Lead[]> {
  const { data, error } = await supabase
    .from('leads')
    .select('*, property:properties(*, lister:profiles(name, business_name, phone, role))')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as unknown as Lead[];
}

export async function updateLeadStatus(id: string, status: LeadStatus) {
  const { error } = await supabase.from('leads').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function updateLeadNotes(id: string, adminNotes: string) {
  const { error } = await supabase.from('leads').update({ admin_notes: adminNotes || null }).eq('id', id);
  if (error) throw error;
}

export async function getOwnerLeadCount(propertyId: string): Promise<number> {
  const { data, error } = await supabase.rpc('get_owner_lead_count', { prop_id: propertyId });
  if (error) throw error;
  return data as number;
}

// Claim a lead so two people on the propclop team don't call the same buyer. null releases it.
export async function assignLead(id: string, adminId: string | null) {
  const { error } = await supabase.from('leads').update({ assigned_admin_id: adminId }).eq('id', id);
  if (error) throw error;
}
