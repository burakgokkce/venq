// Public Supabase settings. The publishable key is meant to be public; access
// is enforced by Supabase Auth, RLS and the RPC checks in supabase/migrations.
window.VENQ_CONFIG = {
  supabaseUrl: "https://lpeczcgnxojgfxaxnwdf.supabase.co",
  supabaseAnonKey: "sb_publishable_VoEj5c-nI1mvVur0SkqKuA_LonWXhNK",
  releaseBucket: "releases",
  // Owner account for the password-only admin panel (Supabase e-mail sign-in).
  adminEmail: "burakgokkce@gmail.com",
  // Where "e-mail us" for a paid plan goes.
  contactEmail: "hello@getvenqai.com",
  releaseFile: "ctx-macos-arm64.tar.gz",
  appFile: "Venq-macos-arm64.dmg",
  appFileWin: "Venq-windows-x64-setup.exe",
  releaseFileWin: "ctx-windows-x64.zip",
};
