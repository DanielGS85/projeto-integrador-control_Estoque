# Kemia · web e API (Next.js)

Web (cadastros, guarda, separação, devolução, painel) e API (onde ficam as regras RN01 a RN12) do Projeto Integrador.
Next.js (App Router) na Vercel, Supabase (Postgres) e MQTT para o ESP32.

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

## Publicar na Vercel usando esse banco
1. Em vercel.com, escolha **Add New → Project** e importe o repositório.
2. Defina **Root Directory** como `web` e confira a branch que será publicada.
3. Em **Environment Variables**, configure:
   - `NEXT_PUBLIC_SUPABASE_URL`: Project URL do novo Supabase.
   - `SUPABASE_SERVICE_ROLE_KEY`: chave secreta do novo Supabase. Mantenha-a apenas no servidor; não use a chave publishable/anon.
   - `SUPPORT_RESET_TOKEN`: token aleatório longo para autorizar Suporte → Restaurar.
   - `MQTT_URL` e `MQTT_TOPIC_BASE`: valores mostrados em `web/.env.example` (MQTT é para a função de luz).
4. Faça o deploy. Depois, use o domínio que a Vercel gerar e teste `https://SEU-PROJETO.vercel.app/api/saude`; a resposta deve incluir `{"ok":true,"banco":true,"locais":6}`.
5. Cadastre o domínio gerado no README principal como link da nova publicação. O domínio só fica conhecido depois de criar o projeto e concluir o primeiro deploy.

Depois de criar ou mudar variáveis, faça um novo deploy para elas entrarem em vigor. Nunca coloque a chave secreta no GitHub, no app mobile ou em documentação.

No app mobile, aponte `EXPO_PUBLIC_API_URL=https://SEU-PROJETO.vercel.app` (em `mobile/.env`) para carregar e gravar o estoque pela API. Sem essa variável, o Expo usa os dados locais de demonstração.
O endpoint de restauração exige `SUPPORT_RESET_TOKEN`; o operador o informa na tela Suporte. Não coloque esse token no app nem no Git.
As entradas permitem informar vários volumes, com até 100 unidades em cada volume; o saldo no banco é mantido em unidades físicas.

## MQTT na Vercel
Função serverless não mantém conexão aberta: cada operação conecta, publica e desconecta. Se `mqtt://` (TCP) for bloqueado,
use WebSocket: `MQTT_URL=wss://broker.emqx.io:8084/mqtt`. O broker tem que ser o mesmo do firmware (`broker.emqx.io` desde 10/12). A falha do MQTT nunca desfaz a operação no banco (a resposta traz `luzEnviada` e `erroLuz`).
Tópico: `noite/kemia/endereco/{codigo}/cmd`, payload `{"cor","modo","timeout_s","canal"}`.

## Rotas da API
| Rota | O que faz | Regras |
|---|---|---|
| `GET /api/saude` | API, banco e variáveis | |
| `GET /api/app` | snapshot do estoque para o app Expo | |
| `GET/POST /api/itens` | lista com curva ABC e saldo; cadastra item e recalcula a curva | RN02, RN03, RN04, RN05 |
| `GET /api/enderecos` | endereços e item guardado em cada um | RN01, RN07 |
| `POST /api/guarda/plano` | sugere endereço(s) e acende o LED azul | RN02, RN03, RN07, RN08 |
| `POST /api/guarda` | confirma a guarda com dupla leitura | RN06, RN02, RN07, RN08, RN12 |
| `GET/POST /api/requisicoes` | lista e cria requisições | RN09 |
| `GET /api/requisicoes/{id}` | requisição + próximo passo (FIFO) | RN07 |
| `POST /api/requisicoes/{id}/separar` | `acao`: iniciar, confirmar, nao_localizado, expirar | RN06, RN07, RN09, RN12 |
| `POST /api/devolucao` | `acao`: plano, guardar, pendente | RN10, RN06 |
| `POST /api/luz` | publica comando de luz (usado pelo app) | |
| `GET /api/indicadores` | números do painel | |
| `POST /api/restaurar` | repõe dez produtos e os saldos iniciais; requer token de suporte | |

Erro de regra volta como **422** `{"erro","rn"}`; entrada inválida **400**; falha interna **500**. Dá para testar no Postman com esses status.
O cabeçalho opcional `x-usuario` (a matrícula, digitada no topo da web) vira o `usuario` do movimento.

## Como as regras chegam à API
`src/lib/almox.ts`, `abc.ts` e `endereco.ts` são cópias das regras do app (fonte única: `mobile/src/almox.ts` e `src/lib`),
porque na Vercel só a pasta `web/` é publicada. Depois de mudar uma regra:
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
