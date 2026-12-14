// Supabase Edge Function untuk mengirim Web Push (VAPID) saat browser tertutup.
// Deploy: supabase functions deploy send-web-push
// Secret yang dibutuhkan:
//   supabase secrets set VAPID_PUBLIC_KEY="..." VAPID_PRIVATE_KEY="..." VAPID_SUBJECT="mailto:admin@kanukai.com"

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const publicKey = Deno.env.get("VAPID_PUBLIC_KEY") || "";
    const privateKey = Deno.env.get("VAPID_PRIVATE_KEY") || "";
    const subject = Deno.env.get("VAPID_SUBJECT") || "mailto:admin@kanukai.com";

    if (!publicKey || !privateKey) {
      return new Response(
        JSON.stringify({ error: "VAPID keys belum dikonfigurasi di Supabase Secrets." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);

    const { subscription, title, body, url } = await req.json();
    if (!subscription || !subscription.endpoint) {
      return new Response(
        JSON.stringify({ error: "PushSubscription tidak valid." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    await webpush.sendNotification(
      subscription,
      JSON.stringify({
        title: title || "KanuKai",
        body: body || "Ada pembaruan pesanan.",
        url: url || "index.html",
      }),
    );

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
