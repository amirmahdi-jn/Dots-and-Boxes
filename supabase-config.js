const SUPABASE_URL = "https://mwecufpscacfwofnpmtz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_2B5yYhOmAOijHl3tYIqPcA_gdh8S4o_";

if (!window.supabase || !SUPABASE_URL.startsWith("https://") || SUPABASE_PUBLISHABLE_KEY.startsWith("YOUR_")) {
  window.gameSupabase = null;
} else {
  window.gameSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
}
