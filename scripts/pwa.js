// Depois do `expo export`, ajusta o dist/index.html para virar um web app instalável:
// manifesto, ícone do iPhone, tela cheia e registro do service worker.
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "dist", "index.html");
let html = fs.readFileSync(file, "utf8");

const head = `
    <meta name="theme-color" content="#060608" />
    <meta name="description" content="O dinheiro de vocês, num só lugar." />
    <link rel="manifest" href="/manifest.webmanifest?v=3" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="vexonommy" />
    <style>
      html, body { background:#060608; height:100%; margin:0; overscroll-behavior:none; }
      body { overflow:hidden; }
      #root { display:flex; height:100%; }
      /* Safari e Chrome no celular: altura real da tela, sem ficar atrás das barras do navegador */
      @supports (height: 100dvh) { html, body, #root { height:100dvh; } }
    </style>
`;

const sw = `
    <script>
      if ("serviceWorker" in navigator) {
        window.addEventListener("load", function () {
          navigator.serviceWorker.register("/sw.js").catch(function () {});
        });
      }
    </script>
`;

// Conteúdo para quem abre sem JavaScript (como o robô de verificação do Google):
// descreve o app e traz os links de privacidade e termos.
const semJs = `
    <noscript>
      <main style="max-width:640px;margin:0 auto;padding:40px 20px;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#fff">
        <h1>vexonommy</h1>
        <p>O dinheiro de vocês, num só lugar. App gratuito para organizar as finanças de duas pessoas:
        cartões de cada um, contas fixas (aluguel, luz, financiamento), importação de prints da fatura,
        gráficos de gastos por finalidade, reserva de emergência e divisão meio a meio.</p>
        <p>O login é feito com a conta Google; usamos apenas nome, e-mail e foto do perfil.</p>
        <p><a style="color:#b57bff" href="/privacidade.html">Política de Privacidade</a> ·
        <a style="color:#b57bff" href="/termos.html">Termos de Uso</a></p>
      </main>
    </noscript>
`;

html = html
  .replace(/<noscript>[\s\S]*?<\/noscript>/, "")
  .replace(/<body([^>]*)>/, (m) => `${m}${semJs}`)
  .replace(/<title>.*?<\/title>/, "<title>vexonommy</title>")
  .replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no" />')
  .replace("</head>", `${head}</head>`)
  .replace("</body>", `${sw}</body>`);

fs.writeFileSync(file, html);
console.log("PWA pronto: dist/index.html atualizado");
