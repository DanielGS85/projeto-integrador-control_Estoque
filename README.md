# ProjetoIntegrador · Kemia: endereçamento guiado por luz

Sistema para o almoxarifado da Kemia Tratamento de Efluentes: endereçamento lógico com curva ABC, app que guia guarda e retirada lendo etiquetas pela câmera e maquete com LED RGB (pick-to-light e put-to-light).

Equipe: Daniel, João, Luis Felipe, Gustavo e Pedro Pais · SENAI, Técnico em Desenvolvimento de Sistemas, turma da noite · Apresentação: 16/12/2026.

**Dados:** base fictícia (Anexo A da EP-190, demanda nº 12899 do SAGA SENAI). As empresas são reais; os números não. Digam isso na apresentação.

## Estado atual (10/12)
| Parte | Estado |
|---|---|
| Curva ABC e endereçamento (`src/lib`) | feito, com testes (`npm test`) |
| App Expo (`mobile/`): cadastro, entrada, saída, devolução, itens, análise e suporte | conecta à API/Supabase quando `EXPO_PUBLIC_API_URL` está configurada; sem ela, usa a base local de demonstração |
| API Next.js (`web/`) | backend do app Expo; mantenha publicado separadamente para acessar o Supabase |
| Interface web Expo (`mobile/`) | publicar na Vercel como segundo projeto, com Root Directory `mobile` |
| Banco Supabase | scripts preparados para dez produtos, saldos iniciais e duas requisições; aplique `supabase/migracao-estoque-demo.sql` no banco existente para carregar essa base |
| Publicação na Vercel | API em um projeto (`web`); publique o app Expo como segundo projeto (`mobile`) |
| Integração app → API → banco | app carrega e persiste cadastro, entrada, saída, devolução e consulta pela API/Supabase |
| Maquete física | estante de MDF montada: 3 prateleiras, uma fita WS2812B de 60 LEDs em serpentina (14 visíveis por prateleira) |
| Firmware ESP32 / MQTT | mantidos no repositório como protótipo, mas não usados pelo app ou pela publicação atual |
| Validação com o PCP | roteiro pronto em `docs/validacao-pcp.md`; respostas e aprovação **pendentes** |
| Documentação do PI | Canvas e estudo de anterioridade em `docs/`; resumo, banner e pitch ainda não estão no repositório |

## Como rodar
Os comandos partem da raiz do repositório.

**Testes** (Node 22.6 ou mais novo):
```bash
npm test
```

**App no celular** (Expo SDK 54; o Expo Go precisa suportar o mesmo SDK do projeto):
```bash
cd mobile
npm install
npx expo start
```
Leia o QR code com o Expo Go, com celular e computador na mesma rede. Para usar o banco, copie `mobile/.env.example` para `mobile/.env` e ajuste `EXPO_PUBLIC_API_URL` para a API local ou o domínio da Vercel. Sem essa variável, o app roda em modo demonstração local.

**API (backend):**
```bash
cd web
npm install
cp .env.example .env.local   # preencha as variáveis (tabela abaixo)
npm run dev                  # http://localhost:3000
```
Confira em http://localhost:3000/api/saude: deve responder `"ok": true, "banco": true, "locais": 6`.

**Publicar a interface Expo na Vercel:** crie um segundo projeto Vercel usando o mesmo repositório, com Root Directory `mobile` e Framework Preset `Other`. O arquivo `mobile/vercel.json` configura o build. Defina `EXPO_PUBLIC_API_URL` como a URL do projeto Vercel do backend (`web`).

**Variáveis de ambiente** (`web/.env.local` no computador; as mesmas em Vercel → Settings → Environment Variables):

| Variável | Valor | Onde pegar |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase usado pela implantação | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | chave `sb_secret_...` (**secreta**, só no servidor) | Supabase → Project Settings → API Keys → Secret keys |
| `SUPPORT_RESET_TOKEN` | token longo que autoriza apagar e restaurar os dados de demonstração | defina um segredo aleatório e cadastre também na Vercel |
Não configure MQTT: o app e o estoque não dependem dele. Nunca coloque a chave secreta no app mobile nem no GitHub. A chave `sb_publishable_...` não serve para a API: o RLS bloqueia tudo para ela.

**Criar outro banco Supabase com dados de demonstração:**
1. No Supabase, crie um projeto novo e aguarde o banco ficar disponível.
2. No **SQL Editor**, execute o conteúdo completo destes arquivos, um por vez e nesta ordem: `supabase/schema.sql`, `supabase/seed.sql`, `supabase/migracao-web.sql` e `supabase/migracao-estoque-demo.sql`.
3. A base contém dez produtos, incluindo cimento, tinta e argamassa, mais saldos e duas requisições. Para atualizar um banco Kemia existente com os dados antigos, execute apenas `supabase/migracao-estoque-demo.sql`; ele substitui cadastros e movimentos pela base de demonstração.
4. Em **Project Settings → API**, copie a URL do projeto e a chave secreta de servidor (service role). Não compartilhe nem salve essa chave no GitHub.
5. No projeto Vercel do backend (`web`), configure `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e `SUPPORT_RESET_TOKEN`. Nunca coloque as chaves ou o token no repositório ou no app.
6. Faça um deploy novo e abra `https://SEU-NOVO-PROJETO.vercel.app/api/saude`. O esperado é `"ok": true`, `"banco": true` e `"locais": 6`.

Os scripts foram testados num Postgres 18 local antes de ir para o Supabase. Eles criam dados fictícios para demonstração; não rode `schema.sql` e `seed.sql` novamente num banco já inicializado. O plano Free do Supabase pode pausar projetos após inatividade.

**Publicação (Vercel):** use dois projetos Vercel do mesmo repositório: backend com Root Directory `web`; interface Expo com Root Directory `mobile` e variável `EXPO_PUBLIC_API_URL` apontando para o backend. A configuração Expo fica em `mobile/vercel.json`. Depois de alterar variáveis, faça Redeploy.

O app mobile usa o Supabase pela API quando `EXPO_PUBLIC_API_URL` aponta para a Vercel. Sem a variável, ele usa apenas a base local de demonstração.

**Firmware:** os arquivos do ESP32 permanecem como protótipo; o app atual não depende deles nem de MQTT.

## Demonstração

**Produtos (app):** a base inclui dez itens, entre eles saco de cimento, lata de tinta e saco de argamassa. O catálogo geral e a busca ficam em **Itens do Estoque**; Cadastro fica apenas para novos materiais.

**Teste da aplicação:** use a interface Expo publicada e confirme que `/api/saude` responde com `"banco": true`. Faça entradas, saídas e restaure os dados de demonstração antes da apresentação.

## Maquete
Estante de MDF com 3 prateleiras e **uma** fita WS2812B de 60 LEDs, passando em serpentina pela frente delas (o trecho do meio fica de cabeça para baixo). Contando do 1 a partir do DIN: LEDs 1–6 ignorados, **7–20** prateleira de cima, 21–26 ignorados, **27–40** prateleira do meio, 41–45 ignorados, **46–59** prateleira de baixo, 60 ignorado. Os ignorados são a fita fazendo a curva entre prateleiras e ficam sempre apagados. Cada endereço acende um grupo de LEDs do trecho, com um LED apagado entre grupos:

```
             esquerda (perto da saída) ........ direita (fundo)
nível 3   [ C1-A-01-3 ]·[ C1-A-02-3 ]·[ C1-A-03-3 ]   canais 0, 1, 2  (LEDs 7–20, prateleira, C1)
nível 2   [ C1-A-01-2 ]·[ C1-A-02-2 ]·[ C1-A-03-2 ]   canais 3, 4, 5  (LEDs 27–40, prateleira, C1)
nível 1   [  C2-A-01-1   ]··[   C2-A-02-1   ]          canais 6, 7     (LEDs 46–59, rack de barras, C2)
```

- Ficam 8 posições com LED em 2 locais, dentro do que o guia pede (6 a 10 posições). `FAB-A-01-1` (piso) e `PAT-A-01-1` (externo coberto) não cabem na estante: existem no banco sem LED, e o app mostra só o código.
- O `led_canal` do banco (`seed.sql`) é o índice da tabela `POSICOES` do firmware. Mudou um, mude o outro.
- Ao ligar, o ESP32 acende cada posição em azul, na ordem dos canais, e escreve no Serial qual é. Se a ordem não bater com o desenho, ajuste `TRECHOS` (início, nível e `invertido`) e `POSICOES` no firmware.
- Ligação: DIN da fita no GPIO 5 com resistor de 330 Ω em série; GND do ESP32 e da fita em comum; capacitor de 1000 µF entre +5V e GND na entrada da fita. Com brilho 120 e poucas posições acesas, a USB do ESP32 dá conta; para acender tudo, use fonte 5 V de 3 A.
- Etiquetas: um QR com o código do endereço (ex.: `C1-A-02-2`) colado em cada posição, e um QR com o código MT em cada caixinha de item.

**Regras de negócio:** depois de mudar `mobile/src/almox.ts` ou `src/lib`, rode `npm.cmd run sync:web` no PowerShell e `npm.cmd run check:web` para confirmar a cópia da API. A saída parcial (M5) agora também é persistida no banco.

## Estrutura
- `docs/00-analise-e-plano.md`: análise, pontos a confirmar, cronograma, testes por regra de negócio
- `docs/pacote-entrega-04-12.md`: plano da entrega de 04/12
- `docs/validacao-pcp.md`: roteiro da reunião com o PCP (perguntas com a proposta da equipe, critérios, mudanças de regra e registro de decisões)
- `data/anexoA.json`: os 20 itens do Anexo A (com tipo de armazenagem assumido)
- `mobile/`: app Expo (câmera lê QR e código de barras; entrada manual como plano B). Regras em `mobile/src/almox.ts`, testes em `almox.test.ts`
- `web/`: API Next.js (App Router) para o app Expo; as telas web antigas foram removidas. Veja `web/README.md`
- `api-exemplo/`: rota de luz original (já incorporada em `web/src/app/api/luz`)
- `src/lib/`: curva ABC e endereçamento (TypeScript)
- `supabase/`: esquema, dados de demonstração, migração da web (tabelas extras e RLS) e migração da maquete (endereços antigos → layout da estante). `supabase/.senha` (senha do banco) fica fora do Git
- `firmware/kemia_led/`: ESP32 + fita WS2812B de 60 LEDs + MQTT; `diagram.json` para o Wokwi
- `prototipo/`: arquivos `.dc.html` das telas (abrem no canvas de design onde foram criados)
- `prototipo/telas/`: telas desenhadas pelo grupo (carregamento, login, menu, cadastro, entrada com leitura de código)
- `prototipo/web/index.html`: protótipo web clicável que integra essas telas (login, cadastro com ABC, entrada por câmera, itens, análise). Abra com a extensão Live Server do VS Code
- `docs/Project_Canvas_Kemia.pdf` e `docs/Estudo_de_Anterioridade.md`: Canvas do projeto e estudo de anterioridade feitos pelo grupo

## Arquitetura
App Expo (interface) → API Next.js (regras e gravação) → Supabase (Postgres). A interface e a API são dois projetos Vercel separados; `EXPO_PUBLIC_API_URL` conecta o app à API.

## Decisões e mudanças de regra acordadas com o cliente
Toda mudança em relação ao guia, como o professor pediu. Nenhuma foi aprovada pelo PCP ainda: o sistema já faz o que está na coluna "Mudança", e a aprovação é registrada em [`docs/validacao-pcp.md`](docs/validacao-pcp.md) e copiada para cá.

| # | Mudança (já no sistema) | Caso de uso / regra | Aprovado por | Data |
|---|---|---|---|---|
| M1 | Endereço da guarda sugerido por tipo, capacidade e classe ABC por giro | UC04, RN02, RN03, RN08 | pendente | |
| M2 | "Item não localizado" registra, abre a contagem do endereço e fecha a requisição como "não concluída" | UC06, RN09 | pendente | |
| M3 | Devolução parcial aceita; sem requisição de origem vira "devolução pendente" | UC07, RN10 | pendente | |
| M4 | Luz sem confirmação em 5 min: LED apaga e tarefa fica "não concluída" | RN12 | pendente | |
| M5 | Separação aceita retirar menos que o pedido (de 1 até o indicado), com baixa persistida pela API | UC06 | pendente | |
| M6 | Payload MQTT leva o `canal` do LED | Arquitetura | pendente | |
| M7 | Maquete com 8 endereços com LED (estante de 3 níveis, refeita em 10/12); `FAB-A-01-1` e `PAT-A-01-1` sem LED | Maquete | pendente | |

## Pendências de confirmação
- **Com o PCP** (roteiro em [`docs/validacao-pcp.md`](docs/validacao-pcp.md)): 13 perguntas, os 5 critérios do fluxo principal (padrão de endereço, tipos de armazenagem, guarda, separação, devolução), locais dos contêineres, indicador oficial (68% x 25%) e as mudanças M1 a M7.
- **Com o professor:** data (15 ou 16/12) e se a pré-banca (resumo, pitch, banner, SAGA) vale para a turma da noite.
- **Técnicas:** aplicar a migração de dez itens no Supabase; Redeploy na Vercel com as variáveis; apontar `EXPO_PUBLIC_API_URL` para a Vercel; validar entrada, saída, restauração e luz ponta a ponta.


bd-pw ProjetoKemiaEstoque