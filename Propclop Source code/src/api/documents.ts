import { supabase } from '../lib/supabaseClient';
import { DealDocument } from '../types';

export async function getDocuments(dealId: string): Promise<DealDocument[]> {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data as DealDocument[];
}

export async function addDocument(dealId: string, name: string) {
  const { data, error } = await supabase.from('documents').insert({ deal_id: dealId, name }).select().single();
  if (error) throw error;
  return data as DealDocument;
}

export async function toggleDocumentStatus(id: string, status: 'pending' | 'done') {
  const { data, error } = await supabase.from('documents').update({ status }).eq('id', id).select().single();
  if (error) throw error;
  return data as DealDocument;
}

export async function deleteDocument(id: string) {
  const { error } = await supabase.from('documents').delete().eq('id', id);
  if (error) throw error;
}

// deal-documents is a private bucket (ID proofs, title deeds), so file_url
// stores the storage path, never a URL — links are minted per view and expire.
export async function uploadDocumentFile(documentId: string, file: File): Promise<string> {
  const { data: userData } = await supabase.auth.getUser();
  const filePath = `${userData.user!.id}/${documentId}-${file.name}`;

  const { error: uploadError } = await supabase.storage.from('deal-documents').upload(filePath, file, { upsert: true });
  if (uploadError) throw uploadError;

  const { error } = await supabase.from('documents').update({ file_url: filePath }).eq('id', documentId);
  if (error) throw error;
  return filePath;
}

export async function getDocumentViewUrl(filePath: string): Promise<string> {
  const { data, error } = await supabase.storage.from('deal-documents').createSignedUrl(filePath, 60 * 10);
  if (error) throw error;
  return data.signedUrl;
}

export const DEFAULT_DOCUMENT_CHECKLIST = [
  'Buyer ID proof',
  'Seller ID proof',
  'Property title deed',
  'No-objection certificate',
  'Sale agreement (signed)',
  'Payment receipt',
];
