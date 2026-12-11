// registra o service worker (arquivo separado para permitir uma política de segurança sem scripts inline)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("/sw.js").catch(function () {});
  });
}
