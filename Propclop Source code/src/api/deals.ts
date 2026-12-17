import { supabase } from '../lib/supabaseClient';
import { Deal, DealStage } from '../types';

function computeCommission(value: number, percent: number) {
  return Math.round((value * percent) / 100);
}

export async function getDeals(): Promise<Deal[]> {
  const { data, error } = await supabase
    .from('deals')
    .select('*, contact:contacts(*), activity_logs(*), assigned_agent:team_members(*)')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data as unknown as Deal[];
}

export async function getDeal(id: string): Promise<Deal> {
  const { data, error } = await supabase
    .from('deals')
    .select('*, contact:contacts(*), activity_logs(*), assigned_agent:team_members(*)')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as unknown as Deal;
}

export async function assignAgent(dealId: string, agentId: string | null) {
  const { data, error } = await supabase
    .from('deals')
    .update({ assigned_agent_id: agentId })
    .eq('id', dealId)
    .select()
    .single();
  if (error) throw error;
  return data as Deal;
}

export async function createDeal(input: {
  contact_id?: string; property_name: string; property_value: number; commission_percent?: number;
}) {
  const { data: userData } = await supabase.auth.getUser();
  const percent = input.commission_percent ?? 2;
  const { data, error } = await supabase
    .from('deals')
    .insert({
      ...input,
      commission_percent: percent,
      expected_commission: computeCommission(input.property_value, percent),
      user_id: userData.user!.id,
    })
    .select()
    .single();
  if (error) throw error;

  await supabase.from('activity_logs').insert({ deal_id: data.id, message: 'Deal created' });
  return data as Deal;
}

export async function updateDealStage(deal: Deal, stage: DealStage) {
  const { data, error } = await supabase.from('deals').update({ stage }).eq('id', deal.id).select().single();
  if (error) throw error;

  if (stage !== deal.stage) {
    await supabase.from('activity_logs').insert({
      deal_id: deal.id,
      message: `Stage changed: ${deal.stage} -> ${stage}`,
    });
  }
  return data as Deal;
}

export async function deleteDeal(id: string) {
  const { error } = await supabase.from('deals').delete().eq('id', id);
  if (error) throw error;
}
