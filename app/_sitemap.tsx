import { Pagina404 } from "../components/Pagina404";

/**
 * O Expo Router cria /_sitemap sozinho (lista todas as rotas) quando o app não tem
 * esta rota. Ela existe só para tirar essa lista do ar em produção: mostra a 404.
 */
export default function SemSitemap() {
  return <Pagina404 />;
}
