import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

/** Public feed rows, read as a signed-out visitor: RLS exposes only open and in-discussion orders. */
export async function fetchFeedRows() {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const client = createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
  const { data, error } = await client
    .from("orders")
    .select("*")
    .in("status", ["open", "discussion"])
    .order("created_at", { ascending: false })
    .order("id")
    .limit(200);
  if (error) {
    console.error("feed read failed", error.message);
    throw new Error("feed_unavailable");
  }
  return data;
}
