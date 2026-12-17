import { supabase } from '../lib/supabaseClient';
import { Payment } from '../types';

export async function getPayments(): Promise<Payment[]> {
  const { data, error } = await supabase
    .from('payments')
    .select('*, deal:deals(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as unknown as Payment[];
}

export async function createPayment(input: {
  deal_id: string; amount: number; type: 'advance' | 'partial' | 'full'; paid_by?: string; notes?: string;
}) {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('payments')
    .insert({ ...input, user_id: userData.user!.id })
    .select()
    .single();
  if (error) throw error;
  return data as Payment;
}

export async function markPaymentReceived(id: string) {
  const { data, error } = await supabase
    .from('payments')
    .update({ status: 'received', received_date: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as Payment;
}

export async function deletePayment(id: string) {
  const { error } = await supabase.from('payments').delete().eq('id', id);
  if (error) throw error;
}

export async function getFinanceSummary() {
  const { data, error } = await supabase.from('payments').select('*');
  if (error) throw error;

  const payments = data as Payment[];
  const totalPending = payments.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amount, 0);
  const totalReceived = payments.filter((p) => p.status === 'received').reduce((s, p) => s + p.amount, 0);

  const now = new Date();
  const thisMonthReceived = payments
    .filter((p) => {
      if (p.status !== 'received' || !p.received_date) return false;
      const d = new Date(p.received_date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((s, p) => s + p.amount, 0);

  return { totalPending, totalReceived, thisMonthReceived };
}
