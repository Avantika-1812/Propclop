import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getSubscriptionStatus } from '../api/subscription';

export type PlanKey = 'free' | 'growth' | 'scale';

export interface PlanLimits {
  contacts: number | null;
  activeDeals: number | null;
  teamSeats: number | null;
  publicListings: number | null;
  marketIntelligence: boolean;
  buyerFinancing: boolean;
  reports: boolean;
}

export const PLAN_LIMITS: Record<PlanKey, PlanLimits> = {
  free: { contacts: 20, activeDeals: 5, teamSeats: 1, publicListings: 1, marketIntelligence: false, buyerFinancing: false, reports: false },
  growth: { contacts: null, activeDeals: null, teamSeats: 3, publicListings: 10, marketIntelligence: true, buyerFinancing: true, reports: true },
  scale: { contacts: null, activeDeals: null, teamSeats: null, publicListings: null, marketIntelligence: true, buyerFinancing: true, reports: true },
};

export function usePlan() {
  const { session } = useAuth();
  const [plan, setPlan] = useState<PlanKey>('free');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session) {
      setLoading(false);
      return;
    }
    getSubscriptionStatus(session.user.id).then((sub) => {
      setPlan((sub.plan as PlanKey) || 'free');
      setLoading(false);
    });
  }, [session]);

  return { plan, limits: PLAN_LIMITS[plan], loading };
}
