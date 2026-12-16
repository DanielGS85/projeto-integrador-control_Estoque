# ProjetoIntegrador · Kemia: endereçamento guiado por luz

Sistema para o almoxarifado da Kemia Tratamento de Efluentes: endereçamento lógico com curva ABC, app que guia guarda e retirada lendo etiquetas pela câmera e maquete com LED RGB (pick-to-light e put-to-light).

Equipe: Daniel, João, Luis Felipe, Gustavo e Pedro Pais · SENAI, Técnico em Desenvolvimento de Sistemas, turma da noite · Apresentação: 16/12/2026.

**Dados:** base fictícia (Anexo A da EP-190, demanda nº 12899 do SAGA SENAI). As empresas são reais; os números não. Digam isso na apresentação.

## Estado atual (10/12)
| Parte | Estado |
|---|---|
| Curva ABC e endereçamento (`src/lib`) | feito, com testes (`npm test`) |
| App Expo (`mobile/`): cadastro, entrada, saída, devolução, itens, análise e suporte | conecta à API/Supabase quando `EXPO_PUBLIC_API_URL` está configurada; sem ela, usa a base local de demonstração |
| Web e API Next.js (`web/`) | feitas; rodando local ligadas ao Supabase (`/api/saude` com `"banco": true`) |
| Banco Supabase | scripts preparados para dez produtos, saldos iniciais e duas requisições; aplique `supabase/migracao-estoque-demo.sql` no banco existente para carregar essa base |
| Publicação na Vercel | publicada em https://projeto-integrador-yvtw.vercel.app; variáveis importadas, **falta o Redeploy** para elas valerem |
| Integração app → API → banco | API do app carrega e persiste cadastro, entrada, saída, devolução e consulta; configure a URL da API no Expo |
| Maquete física | estante de MDF montada: 3 prateleiras, uma fita WS2812B de 60 LEDs em serpentina (14 visíveis por prateleira) |
| Firmware ESP32 | ajustado à maquete (8 posições com LED); **testado no Wokwi** (teste da maquete e conexão MQTT); falta o teste na bancada |
| Luz ponta a ponta (web → MQTT → Wokwi) | **pendente**: a rede da escola bloqueia MQTT (ver "Rede"); testar pela Vercel ou pelo roteador do celular |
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

**Web e API:**
```bash
cd web
npm install
cp .env.example .env.local   # preencha as variáveis (tabela abaixo)
npm run dev                  # http://localhost:3000
```
Confira em http://localhost:3000/api/saude: deve responder `"ok": true, "banco": true, "locais": 6`.

**Variáveis de ambiente** (`web/.env.local` no computador; as mesmas em Vercel → Settings → Environment Variables):

| Variável | Valor | Onde pegar |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase usado pela implantação | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | chave `sb_secret_...` (**secreta**, só no servidor) | Supabase → Project Settings → API Keys → Secret keys |
| `SUPPORT_RESET_TOKEN` | token longo que autoriza apagar e restaurar os dados de demonstração | defina um segredo aleatório e cadastre também na Vercel |
| `MQTT_URL` | `mqtt://broker.emqx.io:1883` | mesmo broker do firmware |
| `MQTT_TOPIC_BASE` | `noite/kemia` | |

Nunca coloque a chave secreta no app mobile nem no GitHub. A chave `sb_publishable_...` não serve para a API: o RLS bloqueia tudo para ela.

**Criar outro banco Supabase com dados de demonstração:**
1. No Supabase, crie um projeto novo e aguarde o banco ficar disponível.
2. No **SQL Editor**, execute o conteúdo completo destes arquivos, um por vez e nesta ordem: `supabase/schema.sql`, `supabase/seed.sql`, `supabase/migracao-web.sql` e `supabase/migracao-estoque-demo.sql`.
3. A base contém dez produtos, incluindo cimento, tinta e argamassa, mais saldos e duas requisições. Para atualizar um banco Kemia existente com os dados antigos, execute apenas `supabase/migracao-estoque-demo.sql`; ele substitui cadastros e movimentos pela base de demonstração.
4. Em **Project Settings → API**, copie a URL do projeto e a chave secreta de servidor (service role). Não compartilhe nem salve essa chave no GitHub.
5. Na Vercel, configure `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPPORT_RESET_TOKEN`, `MQTT_URL` e `MQTT_TOPIC_BASE`. Nunca coloque as chaves ou o token no repositório ou no app.
6. Faça um deploy novo e abra `https://SEU-NOVO-PROJETO.vercel.app/api/saude`. O esperado é `"ok": true`, `"banco": true` e `"locais": 6`.

Os scripts foram testados num Postgres 18 local antes de ir para o Supabase. Eles criam dados fictícios para demonstração; não rode `schema.sql` e `seed.sql` novamente num banco já inicializado. O plano Free do Supabase pode pausar projetos após inatividade.

**Publicação (Vercel):** o projeto usa a pasta `web` como raiz. Ao criar outro projeto na Vercel, importe este repositório, selecione `web` como **Root Directory**, adicione as variáveis de ambiente do banco novo e faça o deploy. Depois que a Vercel gerar o domínio, substitua `SEU-NOVO-PROJETO.vercel.app` acima pelo link real e registre-o aqui. O link atual é https://projeto-integrador-yvtw.vercel.app. Depois de criar ou mudar variáveis, faça um deploy novo em **Deployments → ⋯ → Redeploy**. Passos detalhados em [`web/README.md`](web/README.md).

O app mobile usa o Supabase pela API quando `EXPO_PUBLIC_API_URL` aponta para a Vercel. Sem a variável, ele usa apenas a base local de demonstração.

**Firmware:** abra `firmware/kemia_led/kemia_led.ino` na Arduino IDE ou no Wokwi (bibliotecas PubSubClient, ArduinoJson e Adafruit NeoPixel). No Wokwi, use o `diagram.json` da mesma pasta (fita de 60 LEDs) e a rede `Wokwi-GUEST`. Na bancada, preencha o Wi-Fi (não envie a senha ao GitHub) e troque `WIFI_CANAL` para 0. O broker (`MQTT_HOST`) tem que ser o mesmo do `MQTT_URL` da API.

## Demonstração

**Produtos (app):** a base inclui dez itens, entre eles saco de cimento, lata de tinta e saco de argamassa. O catálogo geral e a busca ficam em **Itens do Estoque**; Cadastro fica apenas para novos materiais.

**Luz, testando de baixo para cima** (cada passo isola uma camada):
1. **Firmware:** rode no Wokwi. As 8 posições acendem em azul uma a uma, e o Serial mostra `canal N = endereço (LEDs x a y da fita)` e depois `[MQTT] conectado, assinando noite/kemia/endereco/+/cmd`.
2. **Broker → ESP32:** num cliente MQTT (ex.: MQTTX, ou o cliente web do HiveMQ/EMQX), publique em `noite/kemia/endereco/C1-A-02-2/cmd` o payload `{"cor":"azul","modo":"piscar","timeout_s":30,"canal":4}`. Os LEDs 32 a 35 piscam.
3. **API → ESP32:** `POST /api/luz` com o mesmo corpo e `"endereco":"C1-A-02-2"`. Resposta esperada: `{"ok":true,"enviados":1}`.
4. **Web → ESP32:** tela **Endereços → Localizar**; depois **Saída** (requisição "ETE Nova Friburgo": ler o endereço errado acende vermelho e bloqueia, o certo acende verde 3 s) e **Entrada** (`MT-0250`, o endereço sugerido pisca).

Os testes de Saída e Entrada mudam o saldo no Supabase. Antes da apresentação, voltem os dados ao estado inicial.

## Rede (importante para a apresentação)
- A rede da escola **bloqueia MQTT**: as portas 1883, 8883, 8000, 8083, 8084 e 8884 não abrem para nenhum broker público; só a 443 passa, e nenhum broker público aceita MQTT nela. HTTPS funciona, então o Supabase e a Vercel funcionam.
- Por isso, nessa rede, a API **local** (`npm run dev`) não consegue acender o LED (erro "Broker MQTT não respondeu"). Use a API **na Vercel** (o servidor da Vercel publica no broker) ou ligue o computador no roteador do celular.
- O ESP32 da bancada também precisa de uma rede que libere a porta 1883: usem o roteador do celular. O Wokwi não depende da rede local (sai pelos servidores dele).
- A conexão direta ao Postgres do Supabase (portas 5432 e 6543) também é bloqueada: rodem SQL pelo SQL Editor do site.
- Broker: em 10/12 o HiveMQ público parou de responder (`estado -4` no Wokwi) e trocamos para `broker.emqx.io`. É público e aberto: qualquer um que publique em `noite/kemia/...` acende a maquete. Suficiente para a demonstração; um broker com senha fica como próximo passo.
- Plano B, como o guia pede: gravem um vídeo da demonstração funcionando.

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
- `web/`: web e API Next.js (App Router) para a Vercel. Veja `web/README.md`
- `api-exemplo/`: rota de luz original (já incorporada em `web/src/app/api/luz`)
- `src/lib/`: curva ABC e endereçamento (TypeScript)
- `supabase/`: esquema, dados de demonstração, migração da web (tabelas extras e RLS) e migração da maquete (endereços antigos → layout da estante). `supabase/.senha` (senha do banco) fica fora do Git
- `firmware/kemia_led/`: ESP32 + fita WS2812B de 60 LEDs + MQTT; `diagram.json` para o Wokwi
- `prototipo/`: arquivos `.dc.html` das telas (abrem no canvas de design onde foram criados)
- `prototipo/telas/`: telas desenhadas pelo grupo (carregamento, login, menu, cadastro, entrada com leitura de código)
- `prototipo/web/index.html`: protótipo web clicável que integra essas telas (login, cadastro com ABC, entrada por câmera, itens, análise). Abra com a extensão Live Server do VS Code
- `docs/Project_Canvas_Kemia.pdf` e `docs/Estudo_de_Anterioridade.md`: Canvas do projeto e estudo de anterioridade feitos pelo grupo

## Arquitetura (do guia)
App Expo (câmera) e web Next.js (cadastros e painel) → API (rotas do Next.js, onde ficam as regras) → Supabase (Postgres) e broker MQTT → ESP32 com LEDs. Tópico MQTT: `noite/kemia/endereco/{codigo}/cmd`.
Proposta nossa: o payload leva também o `canal` do LED: `{"cor":"azul","modo":"piscar","timeout_s":300,"canal":3}`. Sem `canal`, o firmware acha a posição pelo endereço do tópico.
Status do ESP32: `noite/kemia/esp32/status` (`online`/`offline`). Broker: `broker.emqx.io` (porta 1883 no ESP32 e na API).
Em produção: app e web → https://projeto-integrador-yvtw.vercel.app (API) → Supabase (projeto `cwxjfhunqnztrvjwukis`, região us-west-2) e `broker.emqx.io` → ESP32.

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