# Mapa completo de endereços da maquete e LEDs

## Visão geral

A maquete usa uma estante de MDF com **3 prateleiras/níveis** e uma única fita **WS2812B de 60 LEDs** distribuída em serpentina.

- Os endereços físicos da estante devem ser únicos.
- O código do endereço é registrado no banco.
- O `led_canal` liga o endereço ao grupo de LEDs do firmware.
- Os endereços `FAB-A-01-1` e `PAT-A-01-1` representam áreas fora da estante e não possuem LED.
- Uma entrada ou saída deve acender o LED azul antes da confirmação física.
- Após a dupla leitura correta, o LED acende verde por um curto período.
- Endereço ou item incorreto acende vermelho.

A correspondência completa é baseada em `mobile/src/demo.ts`, `supabase/seed.sql` e `firmware/kemia_led/kemia_led.ino`.

## Endereços da estante com LED

| Canal | Endereço | Nível | Tipo | Capacidade | LEDs visíveis da fita | Área física | Estado inicial |
|---:|---|---:|---|---:|---|---|---|
| 0 | `C1-A-01-3` | Superior/3 | Prateleira | 500 | 7–10 | Esquerda da prateleira superior | Ocupado por `MT-0271` |
| 1 | `C1-A-02-3` | Superior/3 | Prateleira | 500 | 12–15 | Centro da prateleira superior | Ocupado por `MT-0115` |
| 2 | `C1-A-03-3` | Superior/3 | Prateleira | 500 | 17–20 | Direita da prateleira superior | Livre |
| 3 | `C1-A-01-2` | Meio/2 | Prateleira | 500 | 36–39 | Esquerda da prateleira do meio | Ocupado por `MT-0263` |
| 4 | `C1-A-02-2` | Meio/2 | Prateleira | 500 | 31–34 | Centro da prateleira do meio | Ocupado por `MT-0115` |
| 5 | `C1-A-03-2` | Meio/2 | Prateleira | 500 | 26–29 | Direita da prateleira do meio | Livre |
| 6 | `C2-A-01-1` | Inferior/1 | Rack de barras | 200 | 46–51 | Esquerda do rack inferior | Ocupado por `MT-0101` |
| 7 | `C2-A-02-1` | Inferior/1 | Rack de barras | 200 | 54–59 | Direita do rack inferior | Ocupado por `MT-0161` |

Os LEDs não utilizados são os espaçadores ou curvas da serpentina e permanecem apagados:

- LEDs 1–6: trecho anterior ao primeiro nível visível.
- LEDs 11, 16 e os LEDs 21–25: espaçamento entre grupos ou curva da fita.
- LEDs 30, 35 e os LEDs 41–45: espaçamento entre grupos ou curva da fita.
- LEDs 52–53 e 60: separadores ou trecho final da fita.

> Os números acima seguem a numeração da fita começando em 1 no DIN. A prateleira do meio está ligada com a direção invertida no firmware. Portanto, os limites físicos devem ser conferidos durante o teste da maquete antes da apresentação.

## Endereços fora da estante, sem LED

| Endereço | Tipo | Capacidade | Canal LED | Área física | Estado inicial |
|---|---|---:|---:|---|---|
| `FAB-A-01-1` | Piso | 10 | Sem LED (`-1`) | Área de piso da fábrica | Ocupado por `MT-0134` |
| `PAT-A-01-1` | Externo coberto | 2.000 | Sem LED (`-1`) | Área externa coberta | Ocupado por `MT-0190` |

Como esses dois endereços não cabem na maquete atual, o sistema mostra o endereço no aplicativo, mas não acende nenhum LED na estante.

## Mapeamento dos produtos aos endereços iniciais

| Produto | Código | Tipo compatível | Endereço atual | LED |
|---|---|---|---|---|
| Conexão joelho 90° 100mm | `MT-0115` | Prateleira | `C1-A-02-2` | Canal 4 |
| Conexão joelho 90° 100mm | `MT-0115` | Prateleira | `C1-A-02-3` | Canal 1 |
| Parafuso inox M10x40 - unidade | `MT-0263` | Prateleira | `C1-A-01-2` | Canal 3 |
| Vedante de borracha EPDM - metro | `MT-0271` | Prateleira | `C1-A-01-3` | Canal 0 |
| Tubo PVC 100mm - barra 6m | `MT-0101` | Rack de barras | `C2-A-01-1` | Canal 6 |
| Perfil metalon 40x40 | `MT-0161` | Rack de barras | `C2-A-02-1` | Canal 7 |
| Bomba dosadora 12 L/h | `MT-0134` | Piso | `FAB-A-01-1` | Sem LED |
| Geomembrana PEAD 1,0mm - m² | `MT-0190` | Externo coberto | `PAT-A-01-1` | Sem LED |

## Endereços livres disponíveis para novas entradas

| Canal | Endereço | Tipo | Capacidade | Uso recomendado pela regra atual |
|---:|---|---|---:|---|
| 2 | `C1-A-03-3` | Prateleira | 500 | Livre para uma entrada compatível de prateleira. |
| 5 | `C1-A-03-2` | Prateleira | 500 | Livre para uma entrada compatível de prateleira. |

Na prática inicial:

- Prateleira superior: `C1-A-01-3` e `C1-A-02-3` estão ocupadas; `C1-A-03-3` está livre.
- Prateleira do meio: `C1-A-01-2` e `C1-A-02-2` estão ocupadas; `C1-A-03-2` está livre.
- Isso deixa dois endereços livres de prateleira visíveis na estante antes das entradas.
- Os dois endereços inferiores estão ocupados por itens de rack de barras e não estão disponíveis para itens de prateleira.

Produtos sem endereço inicial, de acordo com o Anexo A:

- `MT-0102` — Tubo PVC 150 mm
- `MT-0120` — Válvula esfera 2 polegadas
- `MT-0140` — Motor elétrico 3 CV
- `MT-0155` — Chapa aço inox 304
- `MT-0177` — Eletrodo revestido
- `MT-0182` — Manta geotêxtil
- `MT-0203` — Painel de comando
- `MT-0215` — Cabo PP
- `MT-0221` — Disjuntor tripolar
- `MT-0230` — Sensor de nível
- `MT-0244` — Aerador submerso
- `MT-0250` — Difusor de ar
- `MT-0288` — Tinta epóxi

## Produtos que exigem área fora da estante

| Produto | Código | Tipo compatível | Endereço disponível |
|---|---|---|---|
| Motor elétrico 3 CV trifásico | `MT-0140` | Piso | `FAB-A-01-1` |
| Painel de comando montado | `MT-0203` | Piso | `FAB-A-01-1` |
| Aerador submerso 5 CV | `MT-0244` | Piso | `FAB-A-01-1` |
| Bomba dosadora 12 L/h | `MT-0134` | Piso | `FAB-A-01-1` — ocupado |

O endereço de piso tem capacidade limitada a 10 unidades e atualmente guarda a bomba dosadora. Para testar o motor, o gestor precisa liberar esse endereço ou cadastrar outro endereço compatível.

## Teste recomendado de integração

1. Conectar o ESP32 à rede e ao broker MQTT.
2. Confirmar no Serial que o canal 0 corresponde ao endereço `C1-A-01-3` e assim até o canal 7.
3. Publicar manualmente uma mensagem azul em cada endereço para validar visualmente a posição física.
4. Registrar o canal, a faixa de LEDs e o endereço em uma etiqueta física aplicada à prateleira.
5. Testar entrada pelo aplicativo móvel: o LED azul deve acender no endereço sugerido.
6. Escanear ou digitar o endereço real e confirmar que a dupla leitura coincide.
7. Verificar LED verde após sucesso e vermelho após endereço incorreto.

## Regra principal de integração

O sistema deve possuir uma única fonte de verdade:

```text
Endereço -> led_canal -> grupo de LEDs -> tópico MQTT
```

Exemplo:

```text
C1-A-02-2 -> led_canal 4 -> LEDs 31–34 da fita -> noite/kemia/endereco/C1-A-02-2/cmd
```

Qualquer alteração no endereço da estante exige atualizar juntos:

- `mobile/src/demo.ts`;
- `firmware/kemia_led/kemia_led.ino`;
- `supabase/seed.sql`;
- a etiqueta física da posição.
