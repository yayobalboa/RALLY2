
export const CONFIG = {
  supabaseUrl: "https://omqauenntcabckagxskf.supabase.co",
  supabaseKey: "sb_publishable_rHShmiERLf50B9LhQMhm6g_KLm90u8-",
  redirectUrl: "https://yayobalboa.github.io/RALLY2/",
  refreshSeconds: 30,
};

export const isConfigured = () =>
  CONFIG.supabaseUrl.startsWith("https://") &&
  CONFIG.supabaseUrl.endsWith(".supabase.co") &&
  CONFIG.supabaseKey.startsWith("sb_publishable_");
