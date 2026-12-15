## Resumo



O presente trabalho propõe o desenvolvimento e a implementação de um sistema ciberfísico de endereçamento lógico padronizado e guiado por sinalização luminosa (arquitetura *Pick-to-Light* e *Put-to-Light* de baixo custo) aplicado ao almoxarifado da empresa Kemia Tratamento de Efluentes. A operação atual apresenta uma acuracidade de estoque de apenas 68%, tempo médio de separação (*picking*) de 3h 20min por obra, 17 itens não localizados, 22 retrabalhos mensais e 41% das devoluções de materiais reingressando no espaço físico sem registro sistêmico. Como solução, o projeto combina o rearranjo físico do estoque baseado na classificação da Curva ABC com uma arquitetura IoT composta por microcontroladores (ESP32/Arduino), fitas de LED endereçáveis e integração via API a um banco de dados relacional. O sistema garante que a movimentação lógica só seja efetivada após a confirmação física no escaninho iluminado.

**Palavras-chave:** Endereçamento Lógico; *Pick-to-Light*; *Put-to-Light*; Indústria 4.0; Curva ABC; Acuracidade de Estoque.

## 1\. Introdução



A gestão eficiente de estoques e almoxarifados industriais exige sincronia rigorosa entre o saldo contábil registrado nos sistemas de informação e a realidade física das prateleiras. Quando os processos de guarda e separação dependem exclusivamente da leitura visual de etiquetas e do controle manual, a operação torna-se vulnerável à fadiga do operador e a falhas de conferência.

Na operação analisada (Kemia Tratamento de Efluentes), o cenário atual envolve cerca de 850 itens distribuídos de forma despadronizada entre quatro contêineres, área fabril e pátio. Essa desconexão entre o registro lógico e a execução física reflete-se diretamente nos indicadores de desempenho da planta:

* **Acuracidade geral de estoque:** 68%, evidenciando 32% de divergência físico-contábil;
* **Tempo médio de separação (*picking*):** 3 horas e 20 minutos (200 minutos) para reunir os materiais de uma obra;
* **Perda de rastreabilidade:** 17 unidades/SKUs não localizados na área de armazenagem e 22 ocorrências mensais de retrabalho;
* **Falha na logística reversa:** 41% dos itens devolvidos das obras retornam ao espaço físico sem o devido registro no banco de dados.

Diante desse diagnóstico, o objetivo deste trabalho é estruturar um sistema de endereçamento lógico padronizado, aliado a uma solução tecnológica de sinalização visual por LEDs e confirmação física, visando eliminar erros na origem e transformar o estoque em um ambiente auditável em tempo real.



### 2\. Fundamentação Teórica e Tecnologias Aplicadas



A gestão eficiente de estoques industriais depende da organização física dos materiais, da padronização dos endereços de armazenagem e da confiabilidade das informações referentes às movimentações. Nesse contexto, a classificação ABC constitui uma ferramenta importante para a gestão de estoques, permitindo categorizar os itens conforme sua representatividade econômica. Complementarmente, a análise da frequência de movimentação possibilita identificar os materiais de maior demanda operacional, contribuindo para a definição de posições de armazenagem mais adequadas e para a redução dos deslocamentos durante as operações de separação.



Na literatura de planejamento de instalações industriais, estudos como os de Tompkins et al. destacam a influência dos deslocamentos e da busca por materiais no tempo total das operações de picking, evidenciando a importância da organização dos endereços e da disposição física dos produtos.



No âmbito das tecnologias aplicadas à armazenagem, destacam-se três abordagens:



**Sistemas Pick-to-Light e Put-to-Light proprietários**: soluções industriais que utilizam sinalização luminosa para orientar operações de separação e armazenagem, oferecendo elevada confiabilidade, porém com custos de aquisição e implantação potencialmente elevados.

**Smart Shelving e etiquetas eletrônicas:** tecnologias que incorporam sensores e dispositivos eletrônicos às estruturas de armazenagem, permitindo o monitoramento e a identificação dos materiais.

**Arquiteturas IoT de baixo custo:** soluções baseadas em hardware aberto, microcontroladores e protocolos de comunicação, possibilitando a integração entre sistemas digitais e dispositivos físicos com maior flexibilidade de desenvolvimento.



Nesse cenário, a proposta deste trabalho combina conceitos de gestão de estoques, classificação ABC e tecnologias da Internet das Coisas (IoT), por meio de um sistema integrado de gerenciamento e endereçamento inteligente. A arquitetura utiliza aplicativo de gestão, banco de dados relacional, API, protocolo MQTT e microcontroladores ESP32 associados a sinalizações luminosas. Essa integração busca orientar as operações de entrada, saída e devolução de materiais, associando as movimentações digitais aos respectivos endereços físicos de armazenagem. 



### 3\. Metodologia e Arquitetura da Solução Proposta



A proposta desenvolvida pelo grupo de Planejamento e Controle da Produção (PCP) estrutura-se em três frentes complementares: classificação e reorganização física dos materiais, desenvolvimento de um sistema digital de gestão e implementação de uma arquitetura ciberfísica de sinalização luminosa.



###### **3.1. Padronização Física e Classificação ABC**



Inicialmente, será realizado o levantamento dos aproximadamente 850 itens armazenados pela empresa, considerando seus respectivos valores de consumo e frequências de movimentação. A partir desses dados, será aplicada a classificação ABC sob duas perspectivas: representatividade financeira e intensidade de movimentação. Os resultados orientarão a reorganização física do almoxarifado, priorizando a acessibilidade dos materiais de maior demanda e estabelecendo endereços lógicos padronizados para cada posição de armazenagem.



###### **3.2. Desenvolvimento do Sistema de Gestão**



Será utilizado um aplicativo integrado a um banco de dados relacional por meio de uma API, disponibilizando funcionalidades de cadastro de materiais, registro de entradas e saídas, consulta dos itens em estoque e análise individual dos produtos. A aplicação centralizará as informações referentes às quantidades disponíveis, identificações e endereços de armazenagem, possibilitando maior controle e rastreabilidade das movimentações.



###### **3.3. Arquitetura Ciberfísica: Pick-to-Light e Put-to-Light**



A integração entre o sistema digital e a estrutura física será realizada por meio de microcontroladores ESP32, fitas de LED endereçáveis e comunicação via protocolo MQTT.



O processo operacional inicia-se com a seleção do tipo de movimentação pelo trabalhador no aplicativo, seguida da leitura do código de barras do material. Com base na identificação do produto e em seu endereço cadastrado, o sistema envia um comando ao microcontrolador responsável pelo acionamento do LED correspondente à posição de armazenagem.



Nas operações de saída (Pick-to-Light), a sinalização orienta o trabalhador até o local onde o material deverá ser retirado. Nas operações de entrada e devolução (Put-to-Light), o sistema indica a posição destinada à guarda do produto. Após a execução e confirmação da operação pelo trabalhador, a movimentação é registrada no banco de dados, permitindo a atualização do saldo e a manutenção do histórico de movimentações.



## 4\. Conclusão

A proposta apresentada demonstra o potencial da integração entre técnicas de gestão de estoques e tecnologias da Indústria 4.0 para aprimorar as operações de armazenagem da empresa Kemia Tratamento de Efluentes. A combinação da classificação ABC, considerando o valor de consumo e a frequência de movimentação dos materiais, com a padronização dos endereços físicos busca proporcionar uma organização mais eficiente do almoxarifado, facilitando a localização e a guarda dos produtos. 



Dessa forma, espera-se que a implementação da solução contribua para elevar a acuracidade do inventário, reduzir o tempo de separação de materiais e minimizar as ocorrências de devoluções sem registro sistêmico. A proposta apresenta-se como uma alternativa tecnológica de baixo custo e adaptável à realidade de pequenas e médias empresas, demonstrando como a integração entre organização logística e automação pode contribuir para a melhoria contínua dos processos de armazenagem.



###### **Referências  Bibliográficas**



**https://www.researchgate.net/publication/360483643\_A\_UTILIZACAO\_DA\_CLASSIFICACAO\_ABC\_PARA\_A\_PRIORIZACAO\_NA\_GESTAO\_DE\_ESTOQUES\_UM\_ESTUDO\_DE\_CASO\_EM\_UMA\_EMPRESA\_DO\_SETOR\_DE\_PAPELARIA -** Vitorino e Mendonça(2022) Curva ABC



**https://books.google.com.br/books/about/Gest%C3%A3o\_de\_estoques.html?id=C39ZEAAAQBAJ\&redir\_esc=y -** Accioly, Ayres e Sucupira (2019) Gestão de Estoques



**https://repositorio.enap.gov.br/server/api/core/bitstreams/57bce870-20c5-42a6-b40e-91fc5dec0b9d/content** - Fenili(2016) Armazenagem



**https://repositorio.unesp.br/server/api/core/bitstreams/27db15f8-39f8-44b3-b116-f5bc19b3e680/content -** Kato(2024) ESP32 e MQTT



**https://revista.uergs.edu.br/index.php/revuergs/article/view/3400/562 -** Peixoto et al.(2022) Indústria 4.0 e IoT

