import { supabase } from '../lib/supabaseClient';
import { Property, PublicProperty } from '../types';
import { supportsRera } from './profile';

// Public broker details shown with listings. RERA is included once phase14 has added the column.
async function brokerFields(): Promise<string> {
  return (await supportsRera()) ? 'name, business_name, phone, rera_number' : 'name, business_name, phone';
}

export async function getProperties(): Promise<Property[]> {
  
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .eq('user_id', userData.user!.id)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Property[];
}

export async function getProperty(id: string): Promise<Property> {
  const { data, error } = await supabase.from('properties').select('*').eq('id', id).single();
  if (error) throw error;
  return data as Property;
}

export async function createProperty(input: Partial<Property>) {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('properties')
    .insert({ ...input, user_id: userData.user!.id })
    .select()
    .single();
  if (error) throw error;
  return data as Property;
}

export async function updateProperty(id: string, input: Partial<Property>) {
  const { data, error } = await supabase.from('properties').update(input).eq('id', id).select().single();
  if (error) throw error;
  return data as Property;
}

export async function deleteProperty(id: string) {
  const { error } = await supabase.from('properties').delete().eq('id', id);
  if (error) throw error;
}

export interface PublicPropertyFilters {
  location?: string;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  propertyType?: string;
  brokerId?: string;
  listingType?: 'sale' | 'rent';
  newDevelopmentOnly?: boolean;
  /** Cap the number of rows fetched (newest first) for small widgets like the homepage. */
  limit?: number;
}

export async function getPublicProperties(filters: PublicPropertyFilters = {}): Promise<PublicProperty[]> {
  let query = supabase
    .from('properties')
    .select(`*, broker:profiles(${await brokerFields()})`)
    .eq('is_public', true)
    .eq('status', 'available')
    .eq('verification_status', 'verified')
    .order('created_at', { ascending: false });

  if (filters.location) query = query.ilike('location', `%${filters.location}%`);
  if (filters.minPrice) query = query.gte('price', filters.minPrice);
  if (filters.maxPrice) query = query.lte('price', filters.maxPrice);
  if (filters.bedrooms) query = query.gte('bedrooms', filters.bedrooms);
  if (filters.propertyType) query = query.eq('property_type', filters.propertyType);
  if (filters.brokerId) query = query.eq('user_id', filters.brokerId);
  if (filters.listingType) query = query.eq('listing_type', filters.listingType);
  if (filters.newDevelopmentOnly) query = query.eq('is_new_development', true);
  if (filters.limit) query = query.limit(filters.limit);

  const { data, error } = await query;
  if (error) throw error;
  const properties = data as unknown as PublicProperty[];

  // Active boosts (boosted_until in the future) sort first; everything else
  // keeps its created_at-desc order from the query above.
  const now = Date.now();
  const isBoosted = (p: PublicProperty) => !!p.boosted_until && new Date(p.boosted_until).getTime() > now;
  return [...properties].sort((a, b) => Number(isBoosted(b)) - Number(isBoosted(a)));
}

export type SearchSort = 'recommended' | 'price_asc' | 'price_desc' | 'newest';

export interface SearchPage {
  items: PublicProperty[];
  total: number;
  hasMore: boolean;
}

// Same filters as getPublicProperties, applied to any properties query.
function applyPublicFilters(query: any, filters: PublicPropertyFilters) {
  let q = query.eq('is_public', true).eq('status', 'available').eq('verification_status', 'verified');
  if (filters.location) q = q.ilike('location', `%${filters.location}%`);
  if (filters.minPrice) q = q.gte('price', filters.minPrice);
  if (filters.maxPrice) q = q.lte('price', filters.maxPrice);
  if (filters.bedrooms) q = q.gte('bedrooms', filters.bedrooms);
  if (filters.propertyType) q = q.eq('property_type', filters.propertyType);
  if (filters.brokerId) q = q.eq('user_id', filters.brokerId);
  if (filters.listingType) q = q.eq('listing_type', filters.listingType);
  if (filters.newDevelopmentOnly) q = q.eq('is_new_development', true);
  return q;
}

// Paged search with sorting done by the database, so it stays fast with thousands of listings.
// "Recommended" pins active Featured (boosted) listings above everything else on the first page;
// the rest are newest first. featuredOnly returns just the boosted listings.
export async function searchPublicProperties(
  filters: PublicPropertyFilters & { featuredOnly?: boolean },
  sort: SearchSort,
  page: number,
  pageSize = 24
): Promise<SearchPage> {
  const fields = `*, broker:profiles(${await brokerFields()})`;
  const now = `"${new Date().toISOString()}"`;
  const from = page * pageSize;
  const to = from + pageSize - 1;

  if (filters.featuredOnly) {
    const { data, error, count } = await applyPublicFilters(supabase.from('properties').select(fields, { count: 'exact' }), filters)
      .gt('boosted_until', now)
      .order('boosted_until', { ascending: false })
      .range(from, to);
    if (error) throw error;
    return { items: data as PublicProperty[], total: count ?? 0, hasMore: to + 1 < (count ?? 0) };
  }

  let featured: PublicProperty[] = [];
  let featuredCount = 0;
  let rest = applyPublicFilters(supabase.from('properties').select(fields, { count: 'exact' }), filters);

  if (sort === 'recommended') {
    // Paid boosts are few by nature; fetch them all once and exclude them from the paged list.
    const boosted = await applyPublicFilters(supabase.from('properties').select(fields, { count: 'exact' }), filters)
      .gt('boosted_until', now)
      .order('boosted_until', { ascending: false })
      .limit(100);
    if (boosted.error) throw boosted.error;
    featured = boosted.data as PublicProperty[];
    featuredCount = boosted.count ?? featured.length;
    rest = rest.or(`boosted_until.is.null,boosted_until.lte.${now}`).order('created_at', { ascending: false });
  } else if (sort === 'price_asc') {
    rest = rest.order('price', { ascending: true }).order('created_at', { ascending: false });
  } else if (sort === 'price_desc') {
    rest = rest.order('price', { ascending: false }).order('created_at', { ascending: false });
  } else {
    rest = rest.order('created_at', { ascending: false });
  }

  const { data, error, count } = await rest.range(from, to);
  if (error) throw error;
  const restCount = count ?? 0;
  return {
    items: page === 0 ? [...featured, ...(data as PublicProperty[])] : (data as PublicProperty[]),
    total: featuredCount + restCount,
    hasMore: to + 1 < restCount,
  };
}

export async function getPublicBrokerProfile(brokerId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select(`id, ${await brokerFields()}`)
    .eq('id', brokerId)
    .single();
  if (error) throw error;
  return data as unknown as { id: string; name: string; business_name: string | null; phone: string | null; rera_number?: string | null };
}

export async function getPublicProperty(id: string): Promise<PublicProperty> {
  const { data, error } = await supabase
    .from('properties')
    .select(`*, broker:profiles(${await brokerFields()})`)
    .eq('id', id)
    .eq('is_public', true)
    .eq('status', 'available')
    .eq('verification_status', 'verified')
    .single();
  if (error) throw error;
  return data as unknown as PublicProperty;
}

export async function uploadPropertyPhoto(file: File): Promise<string> {
  const { data: userData } = await supabase.auth.getUser();
  // Storage keys reject some characters phones put in filenames (spaces, emoji, accents).
  const safeName = file.name.replace(/[^A-Za-z0-9._-]+/g, '-').slice(-80) || 'photo';
  const filePath = `${userData.user!.id}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabase.storage.from('property-photos').upload(filePath, file);
  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('property-photos').getPublicUrl(filePath);
  return data.publicUrl;
}

// Locations of every live listing, for search suggestions. Only the location column is read.
export async function getLiveLocations(): Promise<string[]> {
  const { data, error } = await supabase
    .from('properties')
    .select('location')
    .eq('is_public', true)
    .eq('status', 'available')
    .eq('verification_status', 'verified')
    .limit(2000);
  if (error) throw error;
  return (data as { location: string | null }[]).map((r) => r.location || '').filter(Boolean);
}
