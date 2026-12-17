import React, { useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import * as dealsApi from '../api/deals';
import * as paymentsApi from '../api/payments';
import * as teamApi from '../api/team';
import * as reportsApi from '../api/reports';
import { Button } from '../components/shared/Button';
import { usePlan } from '../hooks/usePlan';
import { UpgradeGate } from '../components/shared/UpgradeGate';

function ReportCard({ title, description, buttonLabel, onClick, loading }: {
  title: string; description: string; buttonLabel: string; onClick: () => void; loading: boolean;
}) {
  return (
    <div className="card p-4 flex flex-col gap-2">
      <h3 className="font-semibold">{title}</h3>
      <p className="text-sm text-gray-500 flex-1">{description}</p>
      <Button onClick={onClick} disabled={loading} className="w-fit">
        {loading ? 'Generating...' : buttonLabel}
      </Button>
    </div>
  );
}

export function ReportsPage() {
  useDocumentTitle('Reports');
  const [loadingReport, setLoadingReport] = useState<string | null>(null);
  const { limits, loading: planLoading } = usePlan();

  async function handlePaymentsReport() {
    setLoadingReport('payments');
    try {
      const payments = await paymentsApi.getPayments();
      reportsApi.exportPaymentsReport(payments);
    } finally {
      setLoadingReport(null);
    }
  }

  async function handleDealsReport() {
    setLoadingReport('deals');
    try {
      const deals = await dealsApi.getDeals();
      reportsApi.exportDealsReport(deals);
    } finally {
      setLoadingReport(null);
    }
  }

  async function handleTeamReport() {
    setLoadingReport('team');
    try {
      const [deals, team] = await Promise.all([dealsApi.getDeals(), teamApi.getTeamMembers()]);
      reportsApi.exportTeamPerformanceReport(deals, team);
    } finally {
      setLoadingReport(null);
    }
  }

  if (planLoading) return null;
  if (!limits.reports) return <UpgradeGate feature="CSV Reports" />;

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Reports</h1>
        <p className="text-sm text-gray-500">Download CSV reports — open directly in Excel or Google Sheets.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <ReportCard
          title="Payments Report"
          description="All logged payments with amount, status, type, and dates. Useful for tax filing and reconciliation."
          buttonLabel="Download CSV"
          onClick={handlePaymentsReport}
          loading={loadingReport === 'payments'}
        />
        <ReportCard
          title="Deals Report"
          description="Every deal with value, stage, commission, and assigned agent — a full pipeline export."
          buttonLabel="Download CSV"
          onClick={handleDealsReport}
          loading={loadingReport === 'deals'}
        />
        <ReportCard
          title="Team Performance Report"
          description="Deals assigned, deals closed, and commission earned per agent."
          buttonLabel="Download CSV"
          onClick={handleTeamReport}
          loading={loadingReport === 'team'}
        />
      </div>
    </div>
  );
}
