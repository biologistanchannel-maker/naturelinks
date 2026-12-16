import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = import.meta.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error("Supabase URL and publishable key must be set in .env.local.");
}

export const createClient = () =>
  createBrowserClient(supabaseUrl, supabasePublishableKey);
