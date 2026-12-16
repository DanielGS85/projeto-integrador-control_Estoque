# Kemia · API (Next.js)

Backend do aplicativo Expo: rotas de API e regras RN01 a RN12.
Next.js (App Router) na Vercel e Supabase (Postgres). A interface principal está em `mobile/`.

## Rodar local
```bash
cd web
npm install
cp .env.example .env.local     # preencha as chaves do Supabase
npm run dev                    # http://localhost:3000
```
Confira `http://localhost:3000/api/saude`: deve responder `{"ok":true,"banco":true,...}`.

## Criar um Supabase novo para demonstração
1. Crie um projeto no Supabase e espere o banco ficar disponível.
2. No **SQL Editor**, execute o conteúdo de cada arquivo inteiro, nesta ordem:
   - `supabase/schema.sql` (tabelas e regras do banco)
   - `supabase/seed.sql` (10 produtos de demonstração, locais e endereços)
   - `supabase/migracao-web.sql` (segurança RLS, saldos iniciais e duas requisições de demonstração)
   - `supabase/migracao-estoque-demo.sql` (função de restauração e carga dos dez produtos)
3. Use schema, seed e migração web apenas num projeto vazio. Para um banco Kemia existente com os dados antigos, execute apenas `migracao-estoque-demo.sql`: ela substitui os itens, saldos e movimentos pela base de demonstração de dez produtos. A restauração apaga operações e itens cadastrados depois.
4. O catálogo contém cimento (saco de 50 kg), argamassa (saco de 20 kg), tinta (lata de 3,6 L) e sete itens do Anexo A.
5. Em **Project Settings → API**, copie a Project URL e a chave secreta de servidor (service role/secret key).

## Publicar tudo na Vercel (um projeto)
Importe o repositório e configure **Root Directory** `web`, framework **Next.js**.
Em **Settings → General**, habilite **Include source files outside of the Root Directory** para o build acessar `mobile/`.
O comando `npm run build` exporta o Expo para web, copia os arquivos estáticos e compila Next.js com a API. A página inicial abre o app Expo; as rotas `/api/*` continuam no mesmo domínio.

Em **Environment Variables**, configure:
   - `NEXT_PUBLIC_SUPABASE_URL`: Project URL do novo Supabase.
   - `SUPABASE_SERVICE_ROLE_KEY`: chave secreta do novo Supabase. Mantenha-a apenas no servidor; não use a chave publishable/anon.
   - `SUPPORT_RESET_TOKEN`: token aleatório longo para autorizar Suporte → Restaurar.
Não configure MQTT. O app Expo publicado usa o mesmo domínio da API; não precisa de `EXPO_PUBLIC_API_URL` na Vercel.

Faça o deploy e teste `https://SEU-PROJETO.vercel.app/api/saude`; a resposta deve incluir `{"ok":true,"banco":true,"locais":6}`. Acesse `https://SEU-PROJETO.vercel.app` para abrir o app.

Depois de criar ou mudar variáveis, faça Redeploy. Nunca coloque a chave secreta no GitHub, no app mobile ou em documentação.

Para executar o Expo Go localmente conectado ao backend publicado, defina `EXPO_PUBLIC_API_URL=https://SEU-PROJETO.vercel.app` em `mobile/.env`. Sem essa variável, o Expo local usa a demonstração local.
O endpoint de restauração exige `SUPPORT_RESET_TOKEN`; o operador o informa na tela Suporte. Não coloque esse token no app nem no Git.
As entradas permitem informar vários volumes, com até 100 unidades em cada volume; o saldo no banco é mantido em unidades físicas.

Não configure MQTT se não for usar os LEDs. O fluxo de estoque funciona sem ele.

## Rotas da API
| Rota | O que faz | Regras |
|---|---|---|
| `GET /api/saude` | API, banco e variáveis | |
| `GET /api/app` | snapshot do estoque para o app Expo | |
| `GET/POST /api/itens` | lista com curva ABC e saldo; cadastra item e recalcula a curva | RN02, RN03, RN04, RN05 |
| `GET /api/enderecos` | endereços e item guardado em cada um | RN01, RN07 |
| `POST /api/guarda/plano` | sugere endereço(s) para a guarda | RN02, RN03, RN07, RN08 |
| `POST /api/guarda` | confirma a guarda com dupla leitura | RN06, RN02, RN07, RN08, RN12 |
| `GET/POST /api/requisicoes` | lista e cria requisições | RN09 |
| `GET /api/requisicoes/{id}` | requisição + próximo passo (FIFO) | RN07 |
| `POST /api/requisicoes/{id}/separar` | `acao`: iniciar, confirmar, nao_localizado, expirar | RN06, RN07, RN09, RN12 |
| `POST /api/devolucao` | `acao`: plano, guardar, pendente | RN10, RN06 |
| `POST /api/luz` | comando de LED opcional | |
| `GET /api/indicadores` | números do painel | |
| `POST /api/restaurar` | repõe dez produtos e os saldos iniciais; requer token de suporte | |

Erro de regra volta como **422** `{"erro","rn"}`; entrada inválida **400**; falha interna **500**. Dá para testar no Postman com esses status.
O cabeçalho opcional `x-usuario` vira o `usuario` do movimento.

## Como as regras chegam à API
`src/lib/almox.ts`, `abc.ts` e `endereco.ts` são cópias das regras do app (fonte única: `mobile/src/almox.ts` e `src/lib`),
porque a API é publicada separadamente da interface Expo. Depois de mudar uma regra:
```bash
npm run sync:web     # na raiz: copia para web/src/lib
npm run check:web    # confere se está em dia
```
A API é sem estado: cada requisição carrega o estado do Postgres, aplica a regra e grava só o que mudou (`src/lib/repo.ts`).

## Testes
Na raiz: `npm test`. `web/test/repo.test.ts` roda as regras sobre um banco em memória, regravando e relendo entre os passos
(como acontece na Vercel): FIFO, dupla leitura, não localizado, devolução, cadastro, expiração.

## Ainda não tem
- Login com senha (hoje só a matrícula, sem validação). O usuário real viria do Supabase Auth.
- Fotos (Supabase Storage) e a tabela `tarefa_luz` (a luz sai direto, sem fila).
