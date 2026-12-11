# vexonommy

O dinheiro de vocês, num só lugar: cartões, contas fixas (aluguel, luz,
financiamento), reserva de emergência, gráficos 3D por finalidade e os gastos de
cada um. Funciona como **web app instalável** no iPhone e no Android, e também
como app nativo via Expo.

- Login com Google (Supabase Auth)
- Cada pessoa cria o próprio **espaço** e convida mais uma pelo código
- Tudo em tempo real entre as duas pessoas do espaço

## Rodar no computador

```bash
npm install --legacy-peer-deps
npx expo start          # aperte w para abrir no navegador
```

O Supabase já está configurado em `.env` / `.env.production`
(projeto `bensaobhmlagkjgiatdk`). A chave ali é a **publicável**, feita para
ficar no app.

## Publicar na Vercel (web app para o celular)

1. Suba esta pasta para um repositório no GitHub.
2. Em vercel.com: **Add New > Project**, escolha o repositório e clique em
   **Deploy**. O `vercel.json` já define instalação, build e pasta `dist`.
3. Anote o endereço gerado (ex.: `https://vexonommy.vercel.app`).

A cada `git push`, a Vercel publica de novo sozinha.

## Login com Google (uma vez só)

1. **Google Cloud Console** (console.cloud.google.com):
   - Crie um projeto e configure a **tela de consentimento OAuth** (tipo Externo,
     nome "vexonommy").
   - Em **Credenciais > Criar credenciais > ID do cliente OAuth**, tipo
     **Aplicativo da Web**.
   - **URI de redirecionamento autorizado:**
     `https://bensaobhmlagkjgiatdk.supabase.co/auth/v1/callback`
   - Copie o **Client ID** e o **Client Secret**.
   - Enquanto o app estiver "Em teste", adicione os e-mails de quem vai usar em
     **Usuários de teste** (ou clique em **Publicar app**).
2. **Supabase > Authentication > Sign In / Providers > Google**: ative e cole o
   Client ID e o Secret.
3. **Supabase > Authentication > URL Configuration**:
   - **Site URL:** o endereço da Vercel.
   - **Redirect URLs:** adicione `https://SEU-ENDERECO.vercel.app/**`,
     `http://localhost:8081/**` e `exp://**`.

## Instalar no celular

- **iPhone (Safari):** abra o endereço, toque em **Compartilhar** e depois
  **Adicionar à Tela de Início**.
- **Android (Chrome):** abra o endereço, menu **⋮** e depois **Instalar app**.

O ícone do gato aparece na tela inicial e o app abre em tela cheia.

## Primeiro uso

1. João entra com o Google e toca em **Criar meu espaço**.
2. Em **Ajustes** (engrenagem), copia o **código de convite** e envia para a Amanda.
3. Amanda entra com o Google dela, toca em **Tenho um código** e digita.
4. Cadastrem em Ajustes os cartões de cada um e as contas fixas.

Qualquer outra pessoa que entrar com o Google cria o próprio espaço, separado do
de vocês.

## Importar faturas

- **OFX e CSV:** lidos de verdade no aparelho (`lib/extratos.ts`). Só gastos entram:
  pagamentos de fatura, estornos e créditos ficam de fora. A finalidade é sugerida
  pela descrição e lançamentos repetidos já chegam desmarcados.
- **Prints e PDF:** aceitos, mas a leitura por IA ainda devolve exemplos (`lib/extract.ts`).

## Ainda falta

- **Leitura real de prints e PDF por IA.**
