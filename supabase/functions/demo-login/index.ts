import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const hashPassword = async (password: string): Promise<string> => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
  return Array.from(new Uint8Array(digest), (byte: number) => byte.toString(16).padStart(2, "0")).join("");
};

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (request.method !== "POST") {
      return jsonResponse({ success: false, message: "Request not supported." }, 405);
    }

    const payload = await request.json() as { userId?: string; password?: string };
    const userId = payload.userId?.trim() ?? "";
    const password = payload.password ?? "";

    if (!userId || !password || userId.length > 64 || password.length > 128) {
      return jsonResponse({ success: false, message: "We could not verify those details." }, 401);
    }

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );
    const { data: account, error } = await adminClient
      .from("demo_accounts")
      .select("account_holder_name, role, password_hash")
      .eq("user_id", userId)
      .maybeSingle();

    if (error || !account || account.password_hash !== await hashPassword(password)) {
      return jsonResponse({ success: false, message: "We could not verify those details." }, 401);
    }

    return jsonResponse({
      success: true,
      accountHolderName: account.account_holder_name,
      role: account.role,
    });
  } catch {
    return jsonResponse({ success: false, message: "We could not complete sign in right now." }, 500);
  }
});
