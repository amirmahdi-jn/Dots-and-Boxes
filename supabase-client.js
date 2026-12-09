let createClient;

try {
  ({ createClient } = await import("https://esm.sh/@supabase/supabase-js@2?bundle"));
} catch (_) {
  ({ createClient } = await import("https://unpkg.com/@supabase/supabase-js@2?module"));
}

export { createClient };
