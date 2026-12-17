/**
 * JATTO TECH WORLD — Public Client Configuration
 *
 * SECURITY NOTICE:
 * - Only use the Supabase Project URL and public ANON key here.
 * - NEVER place privileged admin/secret keys in any frontend file.
 * - If you run the Node server (`node server.js`) with a `.env` file, `/config.js`
 *   will automatically override these placeholders with your `.env` values.
 */
window.JTW_CONFIG = Object.assign(
  {
    SUPABASE_URL: 'https://jxflmbjlxduwqixksigz.supabase.co',
    SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp4ZmxtYmpseGR1d3FpeGtzaWd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4NjcwNDAsImV4cCI6MjExMjQ0MzA0MH0.q0Ftx9FQA_MMYSzrCFx6hxRdaa2KpxqdyTPzw3aj2WA',
    SITE_URL: window.location.origin,
    GA4_MEASUREMENT_ID: '',
    GSC_VERIFICATION_CODE: '',
  },
  window.JTW_CONFIG || {}
);
