// Na Vercel, a montagem do site para se as chaves do Supabase não estiverem
// configuradas (Settings > Environment Variables). Sem essa trava, o site seria
// publicado em modo demonstração, sem login. Com ela, o deploy falha e o site
// que já está no ar continua o mesmo.
if (process.env.VERCEL) {
  const faltando = ["EXPO_PUBLIC_SUPABASE_URL", "EXPO_PUBLIC_SUPABASE_ANON_KEY"].filter((k) => !process.env[k]);
  if (faltando.length) {
    console.error(`\nFaltam variáveis de ambiente na Vercel: ${faltando.join(", ")}\n`);
    process.exit(1);
  }
  console.log("Variáveis do Supabase encontradas na Vercel.");
}
