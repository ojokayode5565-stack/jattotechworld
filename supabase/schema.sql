-- ============================================================================
-- JATTO TECH WORLD — SUPABASE POSTGRESQL SCHEMA, RLS POLICIES & STORAGE
-- Run this script in Supabase Dashboard -> SQL Editor
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. USER ROLES & ADMIN ACCESS CONTROL
-- NOTE: Creating an ordinary Supabase Auth user does NOT grant admin access.
-- An administrator must explicitly have an active row in public.user_roles.
-- ----------------------------------------------------------------------------
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null default 'editor' check (role in ('super_admin', 'admin', 'editor')),
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_roles_updated_at on public.user_roles;
create trigger trg_user_roles_updated_at
before update on public.user_roles
for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.is_active = true
      and ur.role in ('super_admin', 'admin', 'editor')
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.is_active = true
      and ur.role in ('super_admin', 'admin')
  );
$$;

alter table public.user_roles enable row level security;

drop policy if exists "Users can view own role" on public.user_roles;
create policy "Users can view own role"
on public.user_roles
for select
to authenticated
using (auth.uid() = user_id or public.is_super_admin());

drop policy if exists "Super admins manage roles" on public.user_roles;
create policy "Super admins manage roles"
on public.user_roles
for all
to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

-- Helper RPC to assign or update an admin role by email (only callable by super_admin)
create or replace function public.assign_admin_role(
  target_email text,
  target_role text default 'admin',
  target_name text default null,
  target_active boolean default true
)
returns public.user_roles
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  found_user auth.users%rowtype;
  result_row public.user_roles%rowtype;
begin
  if not public.is_super_admin() then
    raise exception 'Only super_admin or admin users can assign roles';
  end if;

  if target_role not in ('super_admin', 'admin', 'editor') then
    raise exception 'Invalid role: %', target_role;
  end if;

  select * into found_user
  from auth.users
  where lower(email) = lower(trim(target_email))
  limit 1;

  if found_user.id is null then
    raise exception 'No Supabase Auth user found with email %. Create the user in Supabase Auth first.', target_email;
  end if;

  insert into public.user_roles (user_id, email, full_name, role, is_active, created_by)
  values (found_user.id, found_user.email, coalesce(target_name, found_user.email), target_role, target_active, auth.uid())
  on conflict (user_id) do update
  set role = excluded.role,
      full_name = coalesce(nullif(excluded.full_name, ''), public.user_roles.full_name),
      is_active = excluded.is_active,
      updated_at = now()
  returning * into result_row;

  return result_row;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. TESTIMONIALS (IMAGE ACCORDION)
-- ----------------------------------------------------------------------------
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  location text,
  service_tag text,
  title text not null,
  quote text not null,
  rating integer not null default 5 check (rating between 1 and 5),
  image_url text,
  image_alt text,
  is_published boolean not null default false,
  display_order integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_testimonials_updated_at on public.testimonials;
create trigger trg_testimonials_updated_at
before update on public.testimonials
for each row execute function public.set_updated_at();

alter table public.testimonials enable row level security;

drop policy if exists "Public view published testimonials" on public.testimonials;
create policy "Public view published testimonials"
on public.testimonials
for select
to anon, authenticated
using (is_published = true or public.is_admin());

drop policy if exists "Admins manage testimonials" on public.testimonials;
create policy "Admins manage testimonials"
on public.testimonials
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. CUSTOMER ENQUIRIES
-- ----------------------------------------------------------------------------
create table if not exists public.customer_enquiries (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  phone text not null check (char_length(trim(phone)) >= 6),
  email text,
  location_desk text,
  applicant_category text,
  services text[] not null default '{}',
  notes text,
  source_channel text not null default 'web_wizard',
  status text not null default 'pending' check (status in ('pending', 'contacted', 'resolved')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_customer_enquiries_updated_at on public.customer_enquiries;
create trigger trg_customer_enquiries_updated_at
before update on public.customer_enquiries
for each row execute function public.set_updated_at();

alter table public.customer_enquiries enable row level security;

drop policy if exists "Public submit enquiries" on public.customer_enquiries;
create policy "Public submit enquiries"
on public.customer_enquiries
for insert
to anon, authenticated
with check (status = 'pending');

drop policy if exists "Admins read and manage enquiries" on public.customer_enquiries;
create policy "Admins read and manage enquiries"
on public.customer_enquiries
for select
to authenticated
using (public.is_admin());

drop policy if exists "Admins update enquiries" on public.customer_enquiries;
create policy "Admins update enquiries"
on public.customer_enquiries
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Admins delete enquiries" on public.customer_enquiries;
create policy "Admins delete enquiries"
on public.customer_enquiries
for delete
to authenticated
using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. WEBSITE ANNOUNCEMENTS
-- ----------------------------------------------------------------------------
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  badge_label text not null default 'Notice',
  title text not null,
  message text not null,
  link_url text,
  link_label text,
  is_published boolean not null default false,
  display_order integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_announcements_updated_at on public.announcements;
create trigger trg_announcements_updated_at
before update on public.announcements
for each row execute function public.set_updated_at();

alter table public.announcements enable row level security;

drop policy if exists "Public view published announcements" on public.announcements;
create policy "Public view published announcements"
on public.announcements
for select
to anon, authenticated
using (is_published = true or public.is_admin());

drop policy if exists "Admins manage announcements" on public.announcements;
create policy "Admins manage announcements"
on public.announcements
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. DYNAMIC WEBSITE CONTENT (EXCLUDING PROTECTED OFFICIAL ABOUT US)
-- ----------------------------------------------------------------------------
create table if not exists public.site_content (
  id uuid primary key default gen_random_uuid(),
  content_key text not null unique check (content_key <> 'about_us_official'),
  section_label text not null,
  title text,
  body text,
  metadata jsonb not null default '{}'::jsonb,
  is_published boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_content_updated_at on public.site_content;
create trigger trg_site_content_updated_at
before update on public.site_content
for each row execute function public.set_updated_at();

alter table public.site_content enable row level security;

drop policy if exists "Public view published site content" on public.site_content;
create policy "Public view published site content"
on public.site_content
for select
to anon, authenticated
using (is_published = true or public.is_admin());

drop policy if exists "Admins manage site content" on public.site_content;
create policy "Admins manage site content"
on public.site_content
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. BLOG CATEGORIES & ARTICLES
-- ----------------------------------------------------------------------------
create table if not exists public.blog_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now()
);

alter table public.blog_categories enable row level security;

drop policy if exists "Public view categories" on public.blog_categories;
create policy "Public view categories"
on public.blog_categories
for select
to anon, authenticated
using (true);

drop policy if exists "Admins manage categories" on public.blog_categories;
create policy "Admins manage categories"
on public.blog_categories
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create table if not exists public.blog_articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  content text not null,
  category_id uuid references public.blog_categories(id) on delete set null,
  featured_image_url text,
  featured_image_alt text,
  seo_title text,
  meta_description text,
  social_image_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'scheduled')),
  published_at timestamptz,
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_blog_articles_status_pub on public.blog_articles (status, published_at desc);

drop trigger if exists trg_blog_articles_updated_at on public.blog_articles;
create trigger trg_blog_articles_updated_at
before update on public.blog_articles
for each row execute function public.set_updated_at();

alter table public.blog_articles enable row level security;

drop policy if exists "Public view published articles" on public.blog_articles;
create policy "Public view published articles"
on public.blog_articles
for select
to anon, authenticated
using (
  (status = 'published' and (published_at is null or published_at <= now()))
  or (status = 'scheduled' and published_at is not null and published_at <= now())
  or public.is_admin()
);

drop policy if exists "Admins manage articles" on public.blog_articles;
create policy "Admins manage articles"
on public.blog_articles
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. SEO METADATA MANAGEMENT
-- ----------------------------------------------------------------------------
create table if not exists public.seo_metadata (
  id uuid primary key default gen_random_uuid(),
  page_path text not null unique,
  page_name text not null,
  seo_title text not null,
  meta_description text not null,
  canonical_url text,
  og_image_url text,
  og_image_alt text,
  robots_directive text not null default 'index, follow',
  structured_data jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_seo_metadata_updated_at on public.seo_metadata;
create trigger trg_seo_metadata_updated_at
before update on public.seo_metadata
for each row execute function public.set_updated_at();

alter table public.seo_metadata enable row level security;

drop policy if exists "Public view public seo metadata" on public.seo_metadata;
create policy "Public view public seo metadata"
on public.seo_metadata
for select
to anon, authenticated
using (page_path not like '/admin%' or public.is_admin());

drop policy if exists "Admins manage seo metadata" on public.seo_metadata;
create policy "Admins manage seo metadata"
on public.seo_metadata
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 8. PRIVACY-CONSCIOUS VISITOR ANALYTICS
-- Stores anonymous random visitor_hash (no IP addresses or personal info)
-- ----------------------------------------------------------------------------
create table if not exists public.visitor_events (
  id uuid primary key default gen_random_uuid(),
  visitor_hash text not null,
  session_id text not null,
  page_path text not null,
  page_title text,
  referrer text,
  landing_page text,
  device_category text not null default 'Desktop' check (device_category in ('Mobile', 'Tablet', 'Desktop')),
  browser_category text not null default 'Other',
  os_category text not null default 'Other',
  country_region text,
  created_at timestamptz not null default now()
);

create index if not exists idx_visitor_events_created_at on public.visitor_events (created_at desc);
create index if not exists idx_visitor_events_page_path on public.visitor_events (page_path);

alter table public.visitor_events enable row level security;

drop policy if exists "Public log anonymous page views" on public.visitor_events;
create policy "Public log anonymous page views"
on public.visitor_events
for insert
to anon, authenticated
with check (char_length(trim(page_path)) > 0 and page_path not like '/admin%');

drop policy if exists "Admins read visitor analytics" on public.visitor_events;
create policy "Admins read visitor analytics"
on public.visitor_events
for select
to authenticated
using (public.is_admin());

drop policy if exists "Admins delete visitor analytics" on public.visitor_events;
create policy "Admins delete visitor analytics"
on public.visitor_events
for delete
to authenticated
using (public.is_super_admin());

-- ----------------------------------------------------------------------------
-- 9. IMMUTABLE ADMINISTRATIVE ACTIVITY LOGS
-- ----------------------------------------------------------------------------
create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users(id) on delete set null,
  admin_email text,
  action_type text not null,
  entity_type text not null,
  entity_id text,
  summary text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_logs_created_at on public.admin_activity_logs (created_at desc);

alter table public.admin_activity_logs enable row level security;

drop policy if exists "Admins view activity logs" on public.admin_activity_logs;
create policy "Admins view activity logs"
on public.admin_activity_logs
for select
to authenticated
using (public.is_admin());

drop policy if exists "Admins insert activity logs" on public.admin_activity_logs;
create policy "Admins insert activity logs"
on public.admin_activity_logs
for insert
to authenticated
with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 10. SUPABASE STORAGE BUCKETS & SECURITY POLICIES
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('testimonial-images', 'testimonial-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('blog-images', 'blog-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('website-media', 'website-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read website media buckets" on storage.objects;
create policy "Public read website media buckets"
on storage.objects
for select
to anon, authenticated
using (bucket_id in ('testimonial-images', 'blog-images', 'website-media'));

drop policy if exists "Admins upload website media" on storage.objects;
create policy "Admins upload website media"
on storage.objects
for insert
to authenticated
with check (
  bucket_id in ('testimonial-images', 'blog-images', 'website-media')
  and public.is_admin()
);

drop policy if exists "Admins update website media" on storage.objects;
create policy "Admins update website media"
on storage.objects
for update
to authenticated
using (
  bucket_id in ('testimonial-images', 'blog-images', 'website-media')
  and public.is_admin()
)
with check (
  bucket_id in ('testimonial-images', 'blog-images', 'website-media')
  and public.is_admin()
);

drop policy if exists "Admins delete website media" on storage.objects;
create policy "Admins delete website media"
on storage.objects
for delete
to authenticated
using (
  bucket_id in ('testimonial-images', 'blog-images', 'website-media')
  and public.is_admin()
);

-- ----------------------------------------------------------------------------
-- 11. EXPLICIT SCHEMA, TABLE & RPC GRANTS (ENFORCED BY RLS ABOVE)
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on
  public.testimonials,
  public.announcements,
  public.site_content,
  public.blog_categories,
  public.blog_articles,
  public.seo_metadata
to anon, authenticated;

grant insert on
  public.customer_enquiries,
  public.visitor_events
to anon, authenticated;

grant select, insert, update, delete on
  public.user_roles,
  public.testimonials,
  public.customer_enquiries,
  public.announcements,
  public.site_content,
  public.blog_categories,
  public.blog_articles,
  public.seo_metadata,
  public.visitor_events,
  public.admin_activity_logs
to authenticated;

grant execute on function
  public.is_admin(),
  public.is_super_admin(),
  public.assign_admin_role(text, text, text, boolean)
to authenticated;

