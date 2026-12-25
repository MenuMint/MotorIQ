-- MOTORIQ business-owner profiles
-- Run this entire file once in Supabase Dashboard > SQL Editor.
create table if not exists public.business_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  business_name text not null check (char_length(business_name) between 2 and 100),
  category text not null,
  city text not null,
  state text not null,
  email text not null,
  website text,
  phone text,
  description text,
  approval_status text not null default 'pending' check (approval_status in ('pending','approved','rejected')),
  featured_tier text not null default 'none' check (featured_tier in ('none','featured','spotlight')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.business_profiles enable row level security;

drop policy if exists "Public can view approved business profiles" on public.business_profiles;
create policy "Public can view approved business profiles"
on public.business_profiles for select to anon, authenticated
using (approval_status = 'approved');

drop policy if exists "Owners can view their own profile" on public.business_profiles;
create policy "Owners can view their own profile"
on public.business_profiles for select to authenticated
using (owner_id = (select auth.uid()));

drop policy if exists "Owners can create their own profile" on public.business_profiles;
create policy "Owners can create their own profile"
on public.business_profiles for insert to authenticated
with check (owner_id = (select auth.uid()));

drop policy if exists "Owners can update their own profile" on public.business_profiles;
create policy "Owners can update their own profile"
on public.business_profiles for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

grant usage on schema public to anon, authenticated;
revoke select on public.business_profiles from anon;
grant select (id, business_name, category, city, state, website, phone, description, approval_status, featured_tier, created_at, updated_at)
  on public.business_profiles to anon;
grant select on public.business_profiles to authenticated;
grant insert (owner_id, business_name, category, city, state, email, website, phone, description)
  on public.business_profiles to authenticated;
grant update (business_name, category, city, state, email, website, phone, description)
  on public.business_profiles to authenticated;

create or replace function public.set_business_profile_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists business_profiles_updated_at on public.business_profiles;
create trigger business_profiles_updated_at
before update on public.business_profiles
for each row execute function public.set_business_profile_updated_at();

-- Admin review: in the SQL Editor, approve a profile only after checking it:
-- update public.business_profiles set approval_status = 'approved' where id = 'PROFILE_UUID';
-- To reject:
-- update public.business_profiles set approval_status = 'rejected' where id = 'PROFILE_UUID';
-- Never grant owners permission to change approval_status or featured_tier.
