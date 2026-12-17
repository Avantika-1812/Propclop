export type UserRole = 'broker' | 'owner' | 'buyer' | 'admin';

export interface Profile {
  id: string;
  name: string;
  business_name?: string | null;
  phone?: string | null;
  rera_number?: string | null;
  role: UserRole;
}

export type ContactType = 'buyer' | 'seller' | 'investor';
export type ContactStatus = 'active' | 'stale' | 'closed';

export interface Note {
  id: string;
  contact_id: string;
  content: string;
  created_at: string;
}

export interface Contact {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  email?: string | null;
  type: ContactType;
  budget_min?: number | null;
  budget_max?: number | null;
  preferred_areas?: string | null;
  requirements?: string | null;
  status: ContactStatus;
  last_contacted?: string | null;
  created_at: string;
  notes?: Note[];
}

export type DealStage = 'inquiry' | 'site_visit' | 'negotiation' | 'closing' | 'closed' | 'lost';

export interface ActivityLog {
  id: string;
  deal_id: string;
  message: string;
  created_at: string;
}

export interface Deal {
  id: string;
  user_id: string;
  contact_id?: string | null;
  contact?: Contact | null;
  property_name: string;
  property_value: number;
  stage: DealStage;
  commission_percent: number;
  expected_commission: number;
  expected_close_date?: string | null;
  assigned_agent_id?: string | null;
  assigned_agent?: { id: string; name: string; phone?: string | null; role: string } | null;
  created_at: string;
  updated_at: string;
  activity_logs?: ActivityLog[];
}

export type PaymentType = 'advance' | 'partial' | 'full';
export type PaymentStatus = 'pending' | 'received';

export interface Payment {
  id: string;
  user_id: string;
  deal_id: string;
  deal?: Deal;
  amount: number;
  type: PaymentType;
  status: PaymentStatus;
  due_date?: string | null;
  received_date?: string | null;
  paid_by?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface TeamMember {
  id: string;
  user_id: string;
  name: string;
  phone?: string | null;
  role: string;
  created_at: string;
}

export type PropertyType = 'apartment' | 'villa' | 'plot' | 'commercial' | 'other';
export type PropertyStatus = 'available' | 'sold' | 'rented';
export type ListingSource = 'broker' | 'owner';
export type VerificationStatus = 'pending' | 'verified' | 'rejected';
export type ListingType = 'sale' | 'rent';

export interface Property {
  id: string;
  user_id: string;
  title: string;
  description?: string | null;
  property_type: PropertyType;
  listing_type: ListingType;
  price: number;
  area_sqft?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  location?: string | null;
  amenities?: string | null;
  photo_urls: string[];
  status: PropertyStatus;
  is_public: boolean;
  is_new_development: boolean;
  boosted_until?: string | null;
  listing_source: ListingSource;
  verification_status: VerificationStatus;
  verification_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicProperty extends Property {
  broker: { name: string; business_name: string | null; phone: string | null; rera_number?: string | null } | null;
}

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'closed';

export interface Lead {
  id: string;
  property_id: string;
  property?: (Property & { lister?: { name: string; business_name: string | null; phone: string | null; role: string } | null }) | null;
  buyer_id?: string | null;
  name: string;
  phone: string;
  email?: string | null;
  message?: string | null;
  status: LeadStatus;
  assigned_admin_id?: string | null;
  admin_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SavedProperty {
  id: string;
  buyer_id: string;
  property_id: string;
  property?: PublicProperty;
  created_at: string;
}

export type DocumentStatus = 'pending' | 'done';

export interface DealDocument {
  id: string;
  deal_id: string;
  name: string;
  status: DocumentStatus;
  file_url?: string | null;
  created_at: string;
}

export interface FinancingCheck {
  id: string;
  user_id: string;
  contact_id?: string | null;
  monthly_income: number;
  existing_emi: number;
  loan_amount_requested: number;
  tenure_years: number;
  interest_rate: number;
  max_eligible_loan: number;
  verdict: 'likely' | 'unlikely';
  created_at: string;
}
