/*
 * Static fallback for /config.js when served via VS Code Live Server or static hosting.
 * When running `node server.js`, /config.js is served dynamically from your .env file.
 * If you preview via Live Server, put your Supabase URL and ANON key in /supabase-config.js.
 */
window.JTW_CONFIG = window.JTW_CONFIG || {};
