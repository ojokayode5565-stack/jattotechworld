-- ============================================================================
-- JATTO TECH WORLD — INITIAL SEED DATA (TESTIMONIALS, BLOG, SEO, CONTENT)
-- Run AFTER schema.sql in Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Default Published Testimonials (Image Accordion)
insert into public.testimonials (customer_name, location, service_tag, title, quote, rating, image_url, image_alt, is_published, display_order)
values
  (
    'Chidi Great',
    'Lagos, Nigeria',
    'Slip Retrieval in 10 Mins',
    'Standard & Smart PVC Slip Retrieval',
    'Needed my NIN slip retrieved for an urgent bank transaction. Jatto Tech World retrieved and delivered the high-res printable PDF in literally 10 minutes. Incredible speed!',
    5,
    'assets/proofs/proof 1.webp',
    'Proof of NIN Slip Retrieval delivered in 10 Minutes',
    true,
    1
  ),
  (
    'Emeka Maduka',
    'Abuja FCT',
    'CAC Business Registration (24-48h)',
    'CAC Business Name Incorporation',
    'Registered my multi-ventures logistics enterprise with CAC through them. The official certificate with TIN came out in 36 hours without stepping into any office. Top tier service.',
    5,
    'assets/proofs/proof 2.webp',
    'Proof of CAC Business Registration',
    true,
    2
  ),
  (
    'Fatima Aliyu',
    'London, UK',
    'DOB Modification (2-3 Weeks)',
    'Date of Birth (DOB) & Surname Modification',
    'They handled my Date of Birth modification smoothly within the 2 to 3 weeks timeline. All affidavit filings and newspaper screening were sorted, and the update reflected properly on the portal.',
    5,
    'assets/proofs/proof 3.webp',
    'Proof of Date of Birth Modification Approved on NIMC database',
    true,
    3
  ),
  (
    'Oyedola Ishola',
    'Lagos & Diaspora',
    'Passport Harmonization',
    'NIS Passport & Bank KYC Harmonization',
    'My international passport renewal was stuck because NIS showed Record Not Found on NIMC. Jatto Tech World harmonized my biometrics in a few days. Successfully renewed my passport!',
    5,
    'assets/proofs/proof 4.webp',
    'Proof of NIS International Passport NIN Harmonization',
    true,
    4
  ),
  (
    'Friday Emmumwen',
    'London, United Kingdom',
    'Diaspora Desk Client',
    'UK & Global Diaspora Remote Verification',
    'Living in London, I was stressed about traveling back to Nigeria for my NIN correction. Jatto Tech World sorted everything over WhatsApp while I sat in my living room. Truly dependable!',
    5,
    'assets/proofs/proof 5.webp',
    'Proof of Diaspora Client Verification and WhatsApp Dispatch',
    true,
    5
  )
on conflict do nothing;

-- 2. Default Blog Categories
insert into public.blog_categories (name, slug, description)
values
  ('NIN Services & Guides', 'nin-services-guides', 'Step-by-step guidance on NIN retrieval, verification, and NIMC procedures.'),
  ('NIN Modifications', 'nin-modifications', 'Helpful checklists for name correction, date of birth updates, address, and phone updates.'),
  ('Digital & Business Services', 'digital-business-services', 'Guides for CAC business registration and digital technology services in Nigeria.')
on conflict (slug) do nothing;

-- 3. Default Published Blog Articles (5 Helpful Resource Guides)
insert into public.blog_articles (title, slug, excerpt, content, category_id, featured_image_url, featured_image_alt, seo_title, meta_description, status, published_at)
values
  (
    'How to Retrieve Your NIN Slip in Nigeria',
    'how-to-retrieve-your-nin-slip-in-nigeria',
    'Learn how to retrieve your National Identification Number (NIN) slip in Nigeria, including official NIMC NINAuth digital access and fast retrieval assistance.',
    E'<h2>Understanding NIN Slip Retrieval</h2>\n<p>Your National Identification Number (NIN) slip is essential for banking, SIM registration, passport applications, and official verification across Nigeria. If you misplaced your slip or need a fresh printable copy, there are straightforward ways to recover it responsibly.</p>\n<h3>Official Free Digital Retrieval via NIMC</h3>\n<p>According to the <a href="https://nimc.gov.ng/" target="_blank" rel="noopener noreferrer">National Identity Management Commission (NIMC)</a>, NIN holders can download a digital copy of their NIN slip at no cost using the official <strong>NINAuth App</strong> available on the Google Play Store and Apple App Store. Inside the app, navigate to the dashboard options and select <em>NIN Slip</em> to download your verified copy.</p>\n<h3>Assisted Retrieval With JATTO TECH WORLD</h3>\n<p>If you experience difficulty accessing the mobile app, need guidance verifying your details, or require a clean, print-ready slip layout quickly, <a href="/nin-slip-retrieval">JATTO TECH WORLD NIN Slip Retrieval assistance</a> helps guide you through recovering your verified NIN slip efficiently.</p>\n<h3>What You Need Before Starting</h3>\n<ul><li>Your full legal name as registered on your NIN record.</li><li>Your date of birth or previously issued tracking/NIN reference if available.</li><li>Access to a verified phone number or email for delivery.</li></ul>\n<p>All verification records remain governed by NIMC systems. Need direct help? <a href="/contact-us">Start an enquiry with our team</a>.</p>',
    (select id from public.blog_categories where slug = 'nin-services-guides' limit 1),
    'assets/slide1_identity.jpg',
    'Customer reviewing NIN slip retrieval guidance',
    'How to Retrieve Your NIN Slip in Nigeria | JATTO TECH WORLD',
    'Step-by-step guide to retrieving your NIN slip in Nigeria via official NIMC channels like NINAuth or guided assistance from JATTO TECH WORLD.',
    'published',
    now() - interval '5 days'
  ),
  (
    'Understanding NIN Name Correction Procedures',
    'understanding-nin-name-correction-procedures',
    'A clear overview of NIMC requirements, supporting legal documents, and what to prepare before applying for a NIN name correction or rearrangement.',
    E'<h2>When Is a NIN Name Correction Needed?</h2>\n<p>Typographical errors, reversed first and surname order, or legal name changes after marriage can create mismatches between your NIN profile and your bank account or passport. Correcting your name ensures your identity documents align properly.</p>\n<h3>Official Supporting Documents Referenced by NIMC</h3>\n<p>On the official <a href="https://selfservicemodification.nimc.gov.ng" target="_blank" rel="noopener noreferrer">NIMC Self-Service Modification Portal</a>, name modification requests generally require verifiable legal documentation, which may include:</p>\n<ul><li>A <strong>Sworn Court Affidavit</strong> stating the reason for the name correction or change.</li><li>A <strong>Newspaper Extract / Publication</strong> announcing the change of name.</li><li>A <strong>Marriage Certificate</strong> (specifically where the update is due to marriage).</li><li>Another valid <strong>Government-issued ID</strong> matching the requested details.</li></ul>\n<h3>Important Approval Notice</h3>\n<p>All NIN name corrections and rearrangements are subject to applicable <a href="https://nimc.gov.ng/" target="_blank" rel="noopener noreferrer">NIMC</a> requirements and official approval. Ensure your supporting documents are clear, consistent, and free of conflicting spellings before submission.</p>\n<p>Need guidance preparing your name correction request? Visit our <a href="/nin-name-correction">NIN Name Correction Assistance page</a> or <a href="/contact-us">contact JATTO TECH WORLD</a>.</p>',
    (select id from public.blog_categories where slug = 'nin-modifications' limit 1),
    'assets/slide2_community.jpg',
    'NIN name correction documentation guidance',
    'Understanding NIN Name Correction Procedures in Nigeria | JATTO TECH WORLD',
    'Learn what supporting documents NIMC requires for NIN name correction or rearrangement and how to prepare your application properly.',
    'published',
    now() - interval '4 days'
  ),
  (
    'What to Know Before Requesting a NIN Date of Birth Modification',
    'what-to-know-before-requesting-nin-date-of-birth-modification',
    'Key facts about NIN Date of Birth corrections, National Population Commission (NPC) birth certificates, and NIMC approval rules.',
    E'<h2>Why Date of Birth Modifications Require Extra Care</h2>\n<p>Date of Birth (DOB) modification is one of the most strictly audited updates in Nigeria''s National Identity Database. Because age records affect passports, banking, pensions, and academic credentials, NIMC enforces rigorous verification.</p>\n<h3>NPC Birth Certificate &amp; Attestation Requirements</h3>\n<p>Per official <a href="https://nimc.gov.ng/" target="_blank" rel="noopener noreferrer">NIMC guidelines</a> and the <a href="https://selfservicemodification.nimc.gov.ng" target="_blank" rel="noopener noreferrer">NIMC Self-Service Modification Portal</a>:</p>\n<ul><li>Individuals born <strong>after 1992</strong> require a digitised <strong>National Population Commission (NPC) Birth Certificate</strong>.</li><li>Individuals born <strong>before 1992</strong> require a digitised <strong>NPC Attestation Certificate</strong>.</li><li>During portal submission, the NPC certificate number is verified directly against the NPC database to populate the corrected date of birth.</li></ul>\n<h3>Prepare Carefully Before Submitting</h3>\n<p>Verify that your NPC certificate details match your full name and official records before initiating a modification request. All modifications are subject to NIMC verification and approval.</p>\n<p>Explore our <a href="/nin-date-of-birth-modification">NIN Date of Birth Modification guide</a> for structured support.</p>',
    (select id from public.blog_categories where slug = 'nin-modifications' limit 1),
    'assets/slide4_diaspora.jpg',
    'NIN date of birth modification guidance',
    'What to Know Before Requesting a NIN Date of Birth Modification | JATTO TECH WORLD',
    'Essential checklist before applying for a NIN Date of Birth correction in Nigeria, including NPC birth certificate and attestation rules.',
    'published',
    now() - interval '3 days'
  ),
  (
    'How to Check Official NIMC Requirements',
    'how-to-check-official-nimc-requirements',
    'How to verify authentic NIMC rules, self-service portal guidelines, and device-binding warnings directly from official sources.',
    E'<h2>Always Verify Against Official NIMC Resources</h2>\n<p>Identity rules and portal procedures can be updated from time to time. Checking official channels protects you from outdated information and unnecessary delays.</p>\n<h3>Key Official NIMC Portals</h3>\n<ul><li><strong>Main NIMC Website:</strong> <a href="https://nimc.gov.ng/" target="_blank" rel="noopener noreferrer">https://nimc.gov.ng/</a> for official announcements, enrolment centre directories, and policy notices.</li><li><strong>Self-Service Modification Portal:</strong> <a href="https://selfservicemodification.nimc.gov.ng" target="_blank" rel="noopener noreferrer">https://selfservicemodification.nimc.gov.ng</a> for online demographic updates.</li></ul>\n<h3>Watch Out for the Portal Device &amp; Browser Rule</h3>\n<p>NIMC advises users that a Self-Service Modification account is tied to the specific device and web browser used during registration. Clearing browser data or switching devices frequently can trigger account locks that require an unlinking process.</p>\n<p>JATTO TECH WORLD is an independent technology and digital services business—not a government agency—and helps customers understand and navigate these procedures transparently. <a href="/nin-services">View our NIN Services overview</a>.</p>',
    (select id from public.blog_categories where slug = 'nin-services-guides' limit 1),
    'assets/slide3_business.jpg',
    'Checking official NIMC requirements guide',
    'How to Check Official NIMC Requirements | JATTO TECH WORLD',
    'Find official NIMC websites, self-service portal instructions, and key verification guidelines before starting your NIN service.',
    'published',
    now() - interval '2 days'
  ),
  (
    'Common NIN Modification Mistakes to Avoid',
    'common-nin-modification-mistakes-to-avoid',
    'Avoid common errors during NIN name, phone number, address, and date of birth updates that lead to delays or rejected applications.',
    E'<h2>Top Mistakes That Delay NIN Modifications</h2>\n<p>Many delays during NIN data updates happen because of avoidable errors in supporting documents or portal inputs. Keeping these best practices in mind saves time and effort.</p>\n<h3>1. Mismatched Names Across Supporting Documents</h3>\n<p>Ensure your court affidavit, newspaper publication, and valid ID use consistent spelling and name order.</p>\n<h3>2. Incorrect Phone Number Formatting</h3>\n<p>When updating your phone number on NIMC''s self-service platform, remember to enter the digits without the leading zero after the Nigerian country code (<code>+234</code>).</p>\n<h3>3. Switching Devices During Self-Service Applications</h3>\n<p>Because NIMC''s self-service portal binds your session to the original browser and device, switching phones or clearing browser cache mid-process can lock your access.</p>\n<h3>4. Unreadable Document Scans</h3>\n<p>Blurry photographs of utility bills, affidavits, or NPC certificates frequently cause verification setbacks. Always upload crisp, legible scans.</p>\n<p>Need reliable guidance? <a href="/contact-us">Reach out to JATTO TECH WORLD</a>—remember, all modifications remain subject to NIMC requirements and approval.</p>',
    (select id from public.blog_categories where slug = 'nin-modifications' limit 1),
    'assets/slide1_identity.jpg',
    'Common NIN modification mistakes to avoid',
    'Common NIN Modification Mistakes to Avoid | JATTO TECH WORLD',
    'Discover the most frequent mistakes applicants make during NIN name, DOB, address, and phone number updates and how to avoid them.',
    'published',
    now() - interval '1 day'
  )
on conflict (slug) do nothing;

-- 4. Default Dynamic Site Content Blocks (About Us is strictly locked/excluded)
insert into public.site_content (content_key, section_label, title, body, metadata, is_published)
values
  (
    'promo_banner',
    'Promotional Highlight',
    'Reliable NIN Assistance & Digital Services Across Nigeria and the Diaspora',
    'Fast, transparent guidance for NIN slip retrieval, demographic modification enquiries, and CAC business registration.',
    '{"cta_label": "Start Enquiry", "cta_url": "#contact"}'::jsonb,
    true
  ),
  (
    'google_integrations',
    'Google Search Console & Analytics Config',
    'Search Console & GA4 Configuration',
    'Configure optional Google Search Console verification code and Google Analytics 4 Measurement ID.',
    '{"gsc_verification_code": "", "ga4_measurement_id": ""}'::jsonb,
    true
  )
on conflict (content_key) do nothing;

-- 5. Default SEO Metadata for Public Pages
insert into public.seo_metadata (page_path, page_name, seo_title, meta_description, robots_directive)
values
  ('/', 'Homepage', 'JATTO TECH WORLD | NIN Assistance & Digital Services in Nigeria', 'JATTO TECH WORLD provides customer-focused NIN-related assistance and digital services in Nigeria. Professional guidance, reliable service and customer satisfaction.', 'index, follow'),
  ('/about-us', 'About Us', 'About Us | JATTO TECH WORLD — We Do It Right!', 'Learn about JATTO TECH WORLD, our mission, vision, NIN-related assistance, digital services, commitment, and brand promise.', 'index, follow'),
  ('/nin-services', 'NIN Services', 'NIN Services & Guidance in Nigeria | JATTO TECH WORLD', 'Explore NIN-related assistance including slip retrieval, name correction, date-of-birth modification, address and phone updates subject to NIMC requirements.', 'index, follow'),
  ('/nin-slip-retrieval', 'NIN Slip Retrieval', 'NIN Slip Retrieval Assistance | JATTO TECH WORLD', 'Get reliable assistance with NIN slip retrieval in Nigeria alongside official NIMC digital retrieval references.', 'index, follow'),
  ('/nin-name-correction', 'NIN Name Correction', 'NIN Name Correction & Modification Assistance | JATTO TECH WORLD', 'Understand official NIMC requirements and get professional assistance with NIN name correction or rearrangement in Nigeria.', 'index, follow'),
  ('/nin-date-of-birth-modification', 'NIN Date of Birth Modification', 'NIN Date of Birth Modification Guidance | JATTO TECH WORLD', 'Guidance on NIN date-of-birth correction, NPC birth certificate and attestation requirements subject to NIMC approval.', 'index, follow'),
  ('/nin-address-update', 'NIN Address & Phone Update', 'NIN Address & Phone Number Update Assistance | JATTO TECH WORLD', 'Assistance with NIN residential address updates and phone number updates following official NIMC documentation guidelines.', 'index, follow'),
  ('/digital-services', 'Digital Services', 'Digital & Technology Services & CAC Registration | JATTO TECH WORLD', 'Discover CAC business registration and other customer-focused digital and technology services from JATTO TECH WORLD.', 'index, follow'),
  ('/contact-us', 'Contact Us', 'Contact Us | JATTO TECH WORLD Support & Enquiries', 'Contact JATTO TECH WORLD via phone (08073638878), WhatsApp (09020960415), email, or our online enquiry form.', 'index, follow'),
  ('/blog', 'Blog & Resources', 'Blog & NIN Resource Guides | JATTO TECH WORLD', 'Read helpful articles and official reference guides on NIN slip retrieval, name corrections, DOB updates, and NIMC procedures.', 'index, follow')
on conflict (page_path) do nothing;
