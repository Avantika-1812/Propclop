import React, { useEffect, useState } from 'react';
import { formatPrice } from '../lib/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getMarketIntelligence, MarketData } from '../api/market';
import { usePlan } from '../hooks/usePlan';
import { UpgradeGate } from '../components/shared/UpgradeGate';

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-bold mt-1 text-gray-900">{value}</p>
    </div>
  );
}

export function MarketPage() {
  useDocumentTitle('Market Intelligence');
  const [data, setData] = useState<MarketData | null>(null);
  const [loading, setLoading] = useState(true);
  const { limits, loading: planLoading } = usePlan();

  useEffect(() => {
    getMarketIntelligence().then(setData).finally(() => setLoading(false));
  }, []);

  if (planLoading) return null;
  if (!limits.marketIntelligence) return <UpgradeGate feature="Market Intelligence" />;
  if (loading) return <p className="text-gray-500">Loading market data...</p>;
  if (!data) return <p className="text-gray-500">Could not load market data.</p>;

  return (
    <div className="flex flex-col gap-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Market Intelligence</h1>
        <p className="text-sm text-gray-500">Insights generated from your own properties and deals.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Avg Price / Sqft" value={data.avgPricePerSqft ? `₹${data.avgPricePerSqft.toLocaleString('en-IN')}` : 'No data'} />
        <StatCard label="Avg Days to Close" value={data.avgDaysToClose !== null ? `${data.avgDaysToClose} days` : 'No data'} />
        <StatCard label="Deals Closed" value={data.closedDealsCount} />
        <StatCard label="Active Pipeline Value" value={formatPrice(data.totalPipelineValue)} />
      </div>

      <div className="card p-4">
        <h2 className="font-semibold mb-3">Top Locations</h2>
        {data.topLocations.length === 0 ? (
          <p className="text-sm text-gray-400">Add properties with locations to see this breakdown.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-gray-500">
              <tr><th className="py-1">Location</th><th className="py-1">Listings</th><th className="py-1">Avg Price</th></tr>
            </thead>
            <tbody>
              {data.topLocations.map((loc) => (
                <tr key={loc.location} className="border-t">
                  <td className="py-2">{loc.location}</td>
                  <td className="py-2">{loc.count}</td>
                  <td className="py-2">{formatPrice(loc.avgPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card p-4">
        <h2 className="font-semibold mb-3">Property Type Breakdown</h2>
        {data.propertyTypeBreakdown.length === 0 ? (
          <p className="text-sm text-gray-400">Add properties to see this breakdown.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {data.propertyTypeBreakdown.map((t) => (
              <div key={t.type} className="flex items-center justify-between text-sm">
                <span className="capitalize">{t.type}</span>
                <span className="font-medium">{t.count}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
