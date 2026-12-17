import { Payment, Deal, TeamMember } from '../types';

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportPaymentsReport(payments: Payment[]) {
  const rows: (string | number)[][] = [
    ['Deal', 'Amount (₹)', 'Type', 'Status', 'Paid By', 'Due Date', 'Received Date', 'Created At'],
    ...payments.map((p) => [
      p.deal?.property_name || '—',
      p.amount,
      p.type,
      p.status,
      p.paid_by || '—',
      p.due_date ? new Date(p.due_date).toLocaleDateString('en-IN') : '—',
      p.received_date ? new Date(p.received_date).toLocaleDateString('en-IN') : '—',
      new Date(p.created_at).toLocaleDateString('en-IN'),
    ]),
  ];
  downloadCsv(`payments-report-${Date.now()}.csv`, rows);
}

export function exportDealsReport(deals: Deal[]) {
  const rows: (string | number)[][] = [
    ['Property', 'Contact', 'Value (₹)', 'Stage', 'Commission %', 'Expected Commission (₹)', 'Agent', 'Created At', 'Updated At'],
    ...deals.map((d) => [
      d.property_name,
      d.contact?.name || '—',
      d.property_value,
      d.stage,
      d.commission_percent,
      d.expected_commission,
      d.assigned_agent?.name || 'Unassigned',
      new Date(d.created_at).toLocaleDateString('en-IN'),
      new Date(d.updated_at).toLocaleDateString('en-IN'),
    ]),
  ];
  downloadCsv(`deals-report-${Date.now()}.csv`, rows);
}

export function exportTeamPerformanceReport(deals: Deal[], team: TeamMember[]) {
  const rows: (string | number)[][] = [['Agent', 'Deals Assigned', 'Deals Closed', 'Total Commission Earned (₹)']];

  const unassigned = deals.filter((d) => !d.assigned_agent_id);
  team.forEach((member) => {
    const memberDeals = deals.filter((d) => d.assigned_agent_id === member.id);
    const closed = memberDeals.filter((d) => d.stage === 'closed');
    const totalCommission = closed.reduce((sum, d) => sum + d.expected_commission, 0);
    rows.push([member.name, memberDeals.length, closed.length, totalCommission]);
  });

  if (unassigned.length) {
    const closedUnassigned = unassigned.filter((d) => d.stage === 'closed');
    const totalCommission = closedUnassigned.reduce((sum, d) => sum + d.expected_commission, 0);
    rows.push(['Unassigned', unassigned.length, closedUnassigned.length, totalCommission]);
  }

  downloadCsv(`team-performance-${Date.now()}.csv`, rows);
}
