# JATTO TECH WORLD — Supabase, Admin Management & Google SEO Setup Guide

## 1. Setting Up Supabase Backend (Auth, PostgreSQL & Storage)

1. Create or open your project at [https://supabase.com/dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor** and run the entire contents of [`supabase/schema.sql`](supabase/schema.sql).
   - This creates all required tables (`user_roles`, `testimonials`, `customer_enquiries`, `announcements`, `site_content`, `blog_categories`, `blog_articles`, `seo_metadata`, `visitor_events`, `admin_activity_logs`), Row Level Security (RLS) policies, helper functions (`is_admin()`, `is_super_admin()`, `assign_admin_role()`), and Storage buckets (`testimonial-images`, `blog-images`, `website-media`).
3. Run [`supabase/seed.sql`](supabase/seed.sql) in the **SQL Editor** to populate initial testimonials, blog categories, 5 helpful NIN guides, and default SEO metadata.
4. Copy `.env.example` to `.env` and fill in your **Project URL** and **Anon Public Key** (from **Project Settings -> API**).
   - **SECURITY WARNING:** Never place your `service_role` key in `.env` for frontend exposure, `supabase-config.js`, or any browser code.

---

## 2. How to Create and Add Administrators Securely

Creating an ordinary user in Supabase Authentication **does NOT** automatically grant administrator privileges. Access is enforced by Row Level Security via `public.user_roles`.

### Adding Your First Super Admin (in Supabase Dashboard)
1. Go to **Supabase Dashboard -> Authentication -> Users -> Add User -> Create new user**.
2. Enter the administrator's email and password and click **Create user**.
3. Copy the new user's **User UID** (or note their email), then open **SQL Editor** and run:
   ```sql
   insert into public.user_roles (user_id, email, full_name, role, is_active)
   select id, email, 'Primary Administrator', 'super_admin', true
   from auth.users
   where email = 'YOUR_ADMIN_EMAIL@example.com'
   on conflict (user_id) do update
   set role = 'super_admin', is_active = true;
   ```
4. Sign in at `/admin` using that email and password.

### Adding Additional Administrators Later
- **Option A (From `/admin` Dashboard):**
  1. Create the user in **Supabase Dashboard -> Authentication -> Users**.
  2. Sign in to `/admin` as a `super_admin` or `admin`.
  3. Open **Admins & Roles**, enter the user's email, choose `admin` or `editor`, and click **Assign / Update Administrator Role**.
- **Option B (Directly in Supabase Dashboard):**
  1. Create the user in **Authentication -> Users**.
  2. Open **Table Editor -> `user_roles` -> Insert row**, paste their `user_id`, `email`, `full_name`, `role` (`super_admin`, `admin`, or `editor`), and `is_active = true`.
- **Revoking Access:** Set `is_active = false` in `/admin -> Admins & Roles` or delete/deactivate their row in `public.user_roles`.

---

## 3. Google Search Console Verification & Sitemap Submission

1. Open [Google Search Console](https://search.google.com/search-console/).
2. Click **Add property** and enter your live domain (e.g., `https://jattotechworld.com`).
3. Choose the **HTML tag** verification method (or DNS TXT record if using Domain property) and copy the verification `content` token.
4. Paste that token into `/admin -> SEO Management -> Google Search Console Verification Code` (or `GSC_VERIFICATION_CODE` in `.env`).
5. Click **Verify** inside Google Search Console. (Do not consider Search Console connected until Google confirms verification.)
6. Once verified, open **Sitemaps** in Google Search Console and submit:
   `https://jattotechworld.com/sitemap.xml`
7. Monitor **Performance** (impressions, clicks, average position, search queries) and **Pages** (indexed pages and indexing errors) directly in Search Console.

---

## 4. Google Business Profile Readiness

1. Visit [Google Business Profile](https://www.google.com/business/).
2. Ensure the exact business name (**JATTO TECH WORLD**), verified phone (`+2348073638878`), WhatsApp (`+2349020960415`), email (`jattotechworld@gmail.com`), and service area (**Nigeria**) match your website.
3. Only publish an address or operating hours after you have verified them in your Google Business Profile.

---

## 5. SEO & Performance Validation Tools

Test your live deployed domain with:
- [Google PageSpeed Insights](https://pagespeed.web.dev/)
- [Google Rich Results Test](https://search.google.com/test/rich-results)
- [Google Search Console](https://search.google.com/search-console/)
- [Google SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide)
