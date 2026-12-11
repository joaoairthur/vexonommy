// Depois do `expo export`, ajusta o dist/index.html para virar um web app instalável:
// manifesto, ícone do iPhone, tela cheia e registro do service worker.
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "dist", "index.html");
let html = fs.readFileSync(file, "utf8");

const head = `
    <meta name="theme-color" content="#060608" />
    <meta name="description" content="O dinheiro de vocês, num só lugar." />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="vexonommy" />
    <style>html,body{background:#060608;}</style>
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

html = html
  .replace(/<title>.*?<\/title>/, "<title>vexonommy</title>")
  .replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no" />')
  .replace("</head>", `${head}</head>`)
  .replace("</body>", `${sw}</body>`);

fs.writeFileSync(file, html);
console.log("PWA pronto: dist/index.html atualizado");
