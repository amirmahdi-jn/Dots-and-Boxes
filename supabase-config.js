import { createClient } from "./supabase-client.js";
import { state } from "./state.js";

const SUPABASE_URL = "https://mwecufpscacfwofnpmtz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_2B5yYhOmAOijHl3tYIqPcA_gdh8S4o_";

if (!SUPABASE_URL.startsWith("https://") || SUPABASE_PUBLISHABLE_KEY.startsWith("YOUR_")) {
  state.gameSupabase = null;
} else {
  state.gameSupabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
}
