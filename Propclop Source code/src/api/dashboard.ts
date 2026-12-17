import { supabase } from '../lib/supabaseClient';
import { Deal, Contact, Payment } from '../types';

export interface DashboardData {
  activeDealsCount: number;
  hotLeadsCount: number;
  pendingCommission: number;
  closedThisMonthCount: number;
  staleContactsCount: number;
  recentActivity: { id: string; message: string; dealName: string; createdAt: string }[];
}

export async function getDashboard(): Promise<DashboardData> {
  const [dealsRes, contactsRes, paymentsRes, activityRes] = await Promise.all([
    supabase.from('deals').select('*'),
    supabase.from('contacts').select('*'),
    supabase.from('payments').select('*'),
    supabase.from('activity_logs').select('*, deal:deals(property_name)').order('created_at', { ascending: false }).limit(5),
  ]);

  if (dealsRes.error) throw dealsRes.error;
  if (contactsRes.error) throw contactsRes.error;
  if (paymentsRes.error) throw paymentsRes.error;
  if (activityRes.error) throw activityRes.error;

  const deals = dealsRes.data as Deal[];
  const contacts = contactsRes.data as Contact[];
  const payments = paymentsRes.data as Payment[];

  const activeDeals = deals.filter((d) => !['closed', 'lost'].includes(d.stage));
  const hotLeads = deals.filter((d) => ['negotiation', 'closing'].includes(d.stage));
  const pendingCommission = payments.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amount, 0);

  const now = new Date();
  const closedThisMonth = deals.filter((d) => {
    if (d.stage !== 'closed') return false;
    const u = new Date(d.updated_at);
    return u.getMonth() === now.getMonth() && u.getFullYear() === now.getFullYear();
  });

  const staleContacts = contacts.filter((c) => {
    if (c.status !== 'active') return false;
    if (!c.last_contacted) return true;
    const days = (now.getTime() - new Date(c.last_contacted).getTime()) / (1000 * 60 * 60 * 24);
    return days > 7;
  });

  const recentActivity = (activityRes.data as any[]).map((a) => ({
    id: a.id,
    message: a.message,
    dealName: a.deal?.property_name || 'Unknown deal',
    createdAt: a.created_at,
  }));

  return {
    activeDealsCount: activeDeals.length,
    hotLeadsCount: hotLeads.length,
    pendingCommission,
    closedThisMonthCount: closedThisMonth.length,
    staleContactsCount: staleContacts.length,
    recentActivity,
  };
}
