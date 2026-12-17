import { getDeals } from './deals';
import { getProperties } from './properties';

export interface MarketData {
  avgPricePerSqft: number | null;
  avgDaysToClose: number | null;
  propertyTypeBreakdown: { type: string; count: number }[];
  topLocations: { location: string; avgPrice: number; count: number }[];
  closedDealsCount: number;
  totalPipelineValue: number;
}

export async function getMarketIntelligence(): Promise<MarketData> {
  const [deals, properties] = await Promise.all([getDeals(), getProperties()]);

  // Avg price per sqft (from properties with both fields set)
  const withSqft = properties.filter((p) => p.area_sqft && p.area_sqft > 0);
  const avgPricePerSqft = withSqft.length
    ? Math.round(withSqft.reduce((sum, p) => sum + p.price / p.area_sqft!, 0) / withSqft.length)
    : null;

  // Avg days from deal creation to closing (for closed deals)
  const closedDeals = deals.filter((d) => d.stage === 'closed');
  const daysToCloseList = closedDeals.map((d) => {
    const created = new Date(d.created_at).getTime();
    const closed = new Date(d.updated_at).getTime();
    return Math.max(0, Math.round((closed - created) / (1000 * 60 * 60 * 24)));
  });
  const avgDaysToClose = daysToCloseList.length
    ? Math.round(daysToCloseList.reduce((a, b) => a + b, 0) / daysToCloseList.length)
    : null;

  // Property type breakdown
  const typeCounts: Record<string, number> = {};
  properties.forEach((p) => {
    typeCounts[p.property_type] = (typeCounts[p.property_type] || 0) + 1;
  });
  const propertyTypeBreakdown = Object.entries(typeCounts).map(([type, count]) => ({ type, count }));

  // Top locations by avg price
  const locationGroups: Record<string, number[]> = {};
  properties.forEach((p) => {
    if (!p.location) return;
    if (!locationGroups[p.location]) locationGroups[p.location] = [];
    locationGroups[p.location].push(p.price);
  });
  const topLocations = Object.entries(locationGroups)
    .map(([location, prices]) => ({
      location,
      avgPrice: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
      count: prices.length,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const totalPipelineValue = deals
    .filter((d) => !['closed', 'lost'].includes(d.stage))
    .reduce((sum, d) => sum + d.property_value, 0);

  return {
    avgPricePerSqft,
    avgDaysToClose,
    propertyTypeBreakdown,
    topLocations,
    closedDealsCount: closedDeals.length,
    totalPipelineValue,
  };
}
