var SUPABASE_URL = "https://mcdpdrgkvssvuzjcqcfq.supabase.co";
var SUPABASE_KEY = "sb_publishable_i9Sn8FwEgYh_dIpJSQdlkA_E4AcNtWB";
// Opsional: isi dengan VAPID Public Key jika Edge Function send-web-push sudah dideploy
var KANUKAI_VAPID_PUBLIC_KEY = "";

var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
