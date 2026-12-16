import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useAlmox } from "../loja.ts";
import { Alerta, Botao, Cabecalho, Icone, LED, Selo, cor, pl, s } from "../ui.tsx";
import { Scanner } from "../Scanner.tsx";
import { ErroRegra, type Passo } from "../almox.ts";
import { parseEndereco } from "../../../src/lib/endereco.ts";
import { API_ATIVA, chamarApi } from "../api.ts";
import { sincronizarBanco } from "../loja.ts";

const CINCO_MIN = 5 * 60 * 1000;   // RN12

// Saída de Produtos (UC06), no fluxo do protótipo: pesquisa -> produto selecionado -> escanear -> confirmar -> sucesso.
// Regras mantidas: toda saída pertence a uma requisição aberta (RN09), endereço pela entrada mais antiga (FIFO, RN07),
// dupla leitura endereço + produto (RN06) e 5 min sem confirmação apagam o LED (RN12).
export function Separar({ voltar }: { voltar: () => void }) {
  const a = useAlmox();
  const [busca, setBusca] = useState("");
  const [buscaConfirmada, setBuscaConfirmada] = useState("");
  const [sel, setSel] = useState<{ reqId: number; passo: Passo } | null>(null);
  const [qtd, setQtd] = useState("0");
  const [endLido, setEndLido] = useState("");
  const [itemLido, setItemLido] = useState("");
  const [cam, setCam] = useState(false);
  const [digitado, setDigitado] = useState("");
  const [dica, setDica] = useState<string | null>(null);
  const [led, setLed] = useState("apagado");
  const [erro, setErro] = useState<unknown>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [fim, setFim] = useState<{ item: string; quantidade: number; endereco: string; reqId: number } | null>(null);

  // Requisição aberta que ainda pede este item (a mais antiga primeiro).
  const reqDoItem = (codigo: string) => {
    for (const r of a.requisicoes) {
      if (r.status !== "aberta" && r.status !== "em_separacao") continue;
      const ri = r.itens.find((i) => i.item === codigo && !i.pulado && i.separada < i.quantidade);
      if (ri) return { r, ri };
    }
    return null;
  };

  const limpar = () => { setSel(null); setQtd("0"); setEndLido(""); setItemLido(""); setDigitado(""); setDica(null); setCam(false); setLed("apagado"); setErro(null); setBuscaConfirmada(""); };

  const selecionar = async (codigo: string) => {
    setAviso(null);
    const achou = reqDoItem(codigo);
    if (!achou) { setErro(new ErroRegra("RN09", `${codigo} não está em nenhuma requisição aberta: não há saída avulsa.`)); return; }
    const fila = a.saldos.filter((x) => x.item === codigo && x.quantidade > 0).sort((x, y) => x.entradaEm - y.entradaEm);   // FIFO
    if (fila.length === 0) { setErro(new ErroRegra("RN09", `${codigo} sem saldo endereçado.`)); return; }
    try {
      if (API_ATIVA) {
        await chamarApi(`/api/requisicoes/${achou.r.id}/separar`, { acao: "iniciar" });
        await sincronizarBanco();
      } else {
        const passo: Passo = { reqItem: achou.ri, endereco: fila[0].endereco, quantidade: Math.min(achou.ri.quantidade - achou.ri.separada, fila[0].quantidade) };
        a.iniciarPasso(achou.r.id, passo);
      }
      const passo = a.proximoPasso(achou.r.id);
      if (!passo) throw new ErroRegra("REQ", "Não há mais itens pendentes nesta requisição.");
      setSel({ reqId: achou.r.id, passo }); setQtd(String(passo.quantidade)); setEndLido(""); setItemLido(""); setCam(false); setLed("azul"); setErro(null);
    } catch (e) { setErro(e); }
  };

  // RN12: 5 min sem confirmação -> LED apaga e a tarefa fica "não concluída".
  useEffect(() => {
    if (!sel) return;
    const t = setTimeout(() => {
      void (async () => {
        try {
          if (API_ATIVA) {
            await chamarApi(`/api/requisicoes/${sel.reqId}/separar`, { acao: "expirar" });
            await sincronizarBanco();
          } else a.expirar(sel.reqId, sel.passo.endereco);
          limpar();
          setErro(new ErroRegra("RN12", "5 min sem confirmação: LED apagado e tarefa não concluída."));
        } catch (e) { setErro(e); }
      })();
    }, CINCO_MIN);
    return () => clearTimeout(t);
  }, [sel]);

  // Digitar sem traços: "C2A011" vira "C2-A-01-1" e "MT0115" vira "MT-0115", achando o código oficial que
  // tem os mesmos letras e números. Os códigos cadastrados não mudam; só a digitação fica mais rápida.
  const semTraco = (x: string) => x.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const oficial = (x: string, codigos: Iterable<string>) => {
    const k = semTraco(x);
    for (const c of codigos) if (semTraco(c) === k) return c;
    return x.trim().toUpperCase();
  };

  // Dupla leitura (RN06): primeiro a etiqueta do endereço, depois a do produto.
  const ler = async (lido: string) => {
    if (!sel) return;
    const { reqId, passo } = sel;
    const c = oficial(lido, !endLido ? a.enderecos.keys() : a.itens.keys());
    setDica(null);
    // No passo 2, ler o endereço de novo não é erro: só lembra que agora falta o produto.
    if (endLido && semTraco(lido) === semTraco(endLido)) {
      setErro(null); setDica(`O endereço ${endLido} já foi conferido. Agora digite ou escaneie o código do produto: ${semTraco(passo.reqItem.item)}`);
      return;
    }
    try {
      if (!endLido) {
        if (c !== passo.endereco) {
          if (API_ATIVA) await chamarApi(`/api/requisicoes/${reqId}/separar`, { acao: "confirmar", enderecoLido: c, itemLido: passo.reqItem.item });
          else a.confirmarPasso(reqId, passo, c, "");
        }
        setEndLido(c); setErro(null);
      } else {
        if (c !== passo.reqItem.item) {
          if (API_ATIVA) await chamarApi(`/api/requisicoes/${reqId}/separar`, { acao: "confirmar", enderecoLido: endLido, itemLido: c });
          else a.confirmarPasso(reqId, passo, endLido, c);
        }
        setItemLido(c); setCam(false); setErro(null);
      }
      setLed("azul");
    } catch (e) { setLed("vermelho"); setErro(e); }
  };

  // Digitação: mesma conferência da leitura pela câmera (endereço errado acende vermelho e bloqueia).
  const conferirDigitado = () => {
    const c = digitado.trim().toUpperCase();
    if (!c) return;
    ler(c); setDigitado("");
  };

  const confirmar = async () => {
    if (!sel) return;
    const { reqId, passo } = sel;
    const n = Number(qtd);
    try {
      if (!Number.isInteger(n) || n < 1 || n > passo.quantidade) throw new ErroRegra("QTD", `Escolha uma quantidade de 1 a ${passo.quantidade}.`);
      if (API_ATIVA) {
        await chamarApi(`/api/requisicoes/${reqId}/separar`, { acao: "confirmar", enderecoLido: endLido, itemLido, quantidade: n });
        await sincronizarBanco();
      } else a.confirmarPasso(reqId, passo, endLido, itemLido, n);
      setFim({ item: passo.reqItem.item, quantidade: n, endereco: passo.endereco, reqId }); limpar();
    } catch (e) { setErro(e); }
  };

  // ---------- Sucesso ----------
  if (fim) {
    const it = a.item(fim.item);
    const r = a.req(fim.reqId);
    const faltam = r.itens.filter((i) => !i.pulado && i.separada < i.quantidade).length;
    return (
      <View style={s.tela}>
        <Cabecalho titulo="Saída de Produtos" onVoltar={voltar} />
        <ScrollView contentContainerStyle={[s.corpo, { alignItems: "stretch", paddingTop: 36, gap: 18 }]}>
          <View style={{ alignSelf: "center", width: 150, height: 150, borderRadius: 75, backgroundColor: "#16A34A", alignItems: "center", justifyContent: "center" }}>
            <Icone nome="check-bold" tam={92} c="#fff" />
          </View>
          <Text style={{ fontSize: 32, fontWeight: "800", color: cor.navy, textAlign: "center" }}>Saída registrada{"\n"}com sucesso!</Text>
          <View style={{ flexDirection: "row", gap: 14, backgroundColor: cor.verdeClaro, borderRadius: 14, padding: 18 }}>
            <Icone nome="cube-outline" tam={34} c={cor.verde} />
            <View style={{ flex: 1, gap: 8 }}>
              {[["Produto:", it.descricao], ["Quantidade:", `${fim.quantidade} ${pl(it.unidade, fim.quantidade)}`], ["Endereço:", fim.endereco]].map(([k, v]) => (
                <View key={k} style={{ flexDirection: "row", gap: 8 }}>
                  <Text style={{ width: 110, fontSize: 17, fontWeight: "600", color: cor.navy }}>{k}</Text>
                  <Text style={{ flex: 1, fontSize: 17, fontWeight: "700", color: cor.navy }}>{v}</Text>
                </View>
              ))}
            </View>
          </View>
          <Text style={{ textAlign: "center", color: cor.suave }}>
            Requisição #{r.id} · {r.obra}: {faltam === 0 ? (r.status === "concluida" ? "concluída" : "encerrada (não concluída)") : `faltam ${faltam} ${faltam === 1 ? "item" : "itens"}`}
          </Text>
          <Pressable onPress={() => { setFim(null); setBusca(""); setBuscaConfirmada(""); }} accessibilityRole="button" style={[st.btn, { backgroundColor: cor.navy }]}>
            <Icone nome="plus-circle-outline" tam={28} c="#fff" /><Text style={[st.btnTx, { color: "#fff" }]}>NOVA SAÍDA</Text>
          </Pressable>
          <Pressable onPress={voltar} accessibilityRole="button" style={[st.btn, { borderWidth: 1.5, borderColor: "#94A3B8", backgroundColor: "#fff" }]}>
            <Icone nome="home-outline" tam={28} c={cor.navy} /><Text style={[st.btnTx, { color: cor.navy }]}>VOLTAR AO INÍCIO</Text>
          </Pressable>
        </ScrollView>
      </View>
    );
  }

  // ---------- Produto selecionado ----------
  if (sel) {
    const { passo } = sel;
    const it = a.item(passo.reqItem.item);
    const r = a.req(sel.reqId);
    const end = parseEndereco(passo.endereco);
    const n = Number(qtd) || 0;
    const pronto = !!endLido && !!itemLido && n >= 1 && n <= passo.quantidade;
    return (
      <View style={s.tela}>
        <Cabecalho titulo="Saída de Produtos" onVoltar={limpar} />
        <ScrollView contentContainerStyle={s.corpo} keyboardShouldPersistTaps="handled">
          <View style={s.card}>
            <View style={s.secTit}><Icone nome="cube" tam={28} /><Text style={s.secTx}>Produto Selecionado</Text></View>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1.6, gap: 8 }}>
                {[["Código MT", it.codigo], ["Descrição", it.descricao], ["Unidade de medida", it.unidade ?? "un"]].map(([k, v]) => (
                  <View key={k} style={{ flexDirection: "row", gap: 6 }}><Text style={[s.rotulo, { width: 92, fontSize: 14 }]}>{k}</Text><Text style={{ flex: 1, fontWeight: "700", color: cor.navy, fontSize: 15 }}>{v}</Text></View>
                ))}
                <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}><Text style={[s.rotulo, { width: 92, fontSize: 14 }]}>Classe ABC</Text><Selo classe={it.classeGiro} pequeno /></View>
              </View>
              <View style={{ flex: 1, borderLeftWidth: 1, borderLeftColor: cor.borda, paddingLeft: 10, justifyContent: "center" }}>
                <Text style={s.rotulo}>Estoque disponível</Text>
                <Text style={{ fontSize: 30, fontWeight: "800", color: cor.navy }}>{a.saldoTotal(it.codigo).toLocaleString("pt-BR")} <Text style={{ fontSize: 18 }}>{pl(it.unidade, 2)}</Text></Text>
              </View>
            </View>
            <Text style={s.rotulo}>Requisição #{r.id} · {r.obra}: pedido {passo.reqItem.quantidade}, já separado {passo.reqItem.separada}</Text>
          </View>

          <View style={[s.card, { backgroundColor: "#DBEAFE", borderColor: "#93C5FD" }]}>
            <View style={s.secTit}><Icone nome="map-marker" tam={30} c="#2563EB" /><Text style={[s.secTx, { color: "#1D4ED8" }]}>Endereço de Armazenamento</Text></View>
            <Text style={{ fontSize: 40, fontWeight: "800", color: cor.texto, marginLeft: 36 }}>{passo.endereco}</Text>
            {end && (
              <View style={{ flexDirection: "row" }}>
                {[["Local", end.local], ["Rua", end.rua], ["Prateleira", String(end.prateleira).padStart(2, "0")], ["Nível", String(end.nivel)]].map(([k, v], i) => (
                  <View key={k} style={{ flex: 1, alignItems: "center", borderLeftWidth: i ? 1 : 0, borderLeftColor: "#93C5FD" }}>
                    <Text style={{ color: cor.navy, fontSize: 15 }}>{k}</Text><Text style={{ fontSize: 24, fontWeight: "800", color: cor.texto }}>{v}</Text>
                  </View>
                ))}
              </View>
            )}
            <View style={s.linhaC}><View style={[s.ledBola, { backgroundColor: LED[led].cor }]} /><Text style={s.rotulo}>LED: {LED[led].nome} · entrada mais antiga (FIFO)</Text></View>
          </View>

          <View style={s.card}>
            <View style={s.secTit}><Icone nome="cube-scan" tam={28} /><Text style={s.secTx}>Quantidade para saída</Text></View>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12 }}>
              <Pressable onPress={() => setQtd(String(Math.max(1, n - 1)))} accessibilityRole="button" accessibilityLabel="Diminuir" style={st.passo}><Icone nome="minus" tam={30} c="#fff" /></Pressable>
              <TextInput value={qtd} onChangeText={(v) => setQtd(v.replace(/\D/g, ""))} keyboardType="number-pad"
                style={{ flex: 1, maxWidth: 170, minHeight: 64, borderWidth: 1, borderColor: cor.borda, borderRadius: 10, backgroundColor: "#F8FAFC", textAlign: "center", fontSize: 34, fontWeight: "700" }} />
              <Pressable onPress={() => setQtd(String(Math.min(passo.quantidade, n + 1)))} accessibilityRole="button" accessibilityLabel="Aumentar" style={st.passo}><Icone nome="plus" tam={30} c="#fff" /></Pressable>
            </View>
            <Text style={[s.rotulo, { textAlign: "center" }]}>De 1 a {passo.quantidade} {pl(it.unidade, passo.quantidade)} neste endereço</Text>
          </View>

          <View style={s.card}>
            <View style={s.secTit}><Icone nome="barcode" tam={32} /><Text style={s.secTx}>Escanear produto</Text></View>
            {[
              { ok: !!endLido, n: "1", rot: "Endereço", val: endLido || passo.endereco },
              { ok: !!itemLido, n: "2", rot: "Produto", val: itemLido || it.codigo },
            ].map((x) => {
              const atualPasso = !x.ok && (x.n === "1" || !!endLido);
              return (
                <View key={x.n} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 10, borderRadius: 10, borderWidth: 1.5,
                  borderColor: x.ok ? "#86EFAC" : atualPasso ? "#3B82F6" : cor.borda, backgroundColor: x.ok ? cor.verdeClaro : atualPasso ? "#EFF6FF" : "#fff" }}>
                  {x.ok ? <Icone nome="check-circle" tam={28} c="#16A34A" />
                    : <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: atualPasso ? "#2563EB" : "#CBD5E1", alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#fff", fontWeight: "800" }}>{x.n}</Text></View>}
                  <Text style={{ flex: 1, fontSize: 16, color: cor.navy, fontWeight: atualPasso ? "700" : "500" }}>
                    {x.ok ? `${x.rot} ${x.val} conferido` : atualPasso ? `Agora: ${x.rot.toLowerCase()} (${semTraco(x.val)})` : `Depois: ${x.rot.toLowerCase()}`}
                  </Text>
                </View>
              );
            })}
            {dica && <View style={{ backgroundColor: "#EFF6FF", borderColor: "#93C5FD", borderWidth: 1, borderRadius: 10, padding: 10 }}><Text style={{ color: "#1D4ED8", fontSize: 15, fontWeight: "600" }}>{dica}</Text></View>}
            <Alerta erro={erro} />
            {!itemLido && !cam && (
              <View style={{ gap: 6 }}>
                <Text style={[s.texto, { fontWeight: "600" }]}>{!endLido ? "1. Digite ou escaneie o endereço" : "2. Digite ou escaneie o código do produto"}</Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <TextInput value={digitado} onChangeText={(v) => setDigitado(v.toUpperCase())} autoCapitalize="characters" autoCorrect={false}
                    placeholder={!endLido ? "Endereço sem traços (ex.: C1A022)" : "Produto sem traço (ex.: MT0115)"}
                    onSubmitEditing={conferirDigitado} returnKeyType="done" accessibilityLabel={!endLido ? "Digitar endereço" : "Digitar código do produto"}
                    style={{ flex: 1, minHeight: 52, borderWidth: 1.5, borderColor: "#3B82F6", borderRadius: 10, backgroundColor: "#fff", paddingHorizontal: 12, fontSize: 18, fontWeight: "600" }} />
                  <Pressable onPress={conferirDigitado} disabled={!digitado.trim()} accessibilityRole="button"
                    style={{ minHeight: 52, paddingHorizontal: 16, borderRadius: 10, backgroundColor: cor.navy, alignItems: "center", justifyContent: "center", opacity: digitado.trim() ? 1 : 0.45 }}>
                    <Text style={{ color: "#fff", fontSize: 16, fontWeight: "700" }}>Conferir</Text>
                  </Pressable>
                </View>
                <Text style={[s.rotulo, { textAlign: "center" }]}>Não precisa digitar os traços · ou toque abaixo para usar a câmera</Text>
              </View>
            )}
            {cam ? (
              <Scanner instrucao={!endLido ? "1. Leia a etiqueta do endereço" : "2. Leia a etiqueta do produto"} onLer={ler} altura={220} />
            ) : (
              <Pressable onPress={() => setCam(true)} disabled={!!itemLido} accessibilityRole="button" style={{ backgroundColor: "#E5E7EB", borderRadius: 10, paddingVertical: 18, alignItems: "center" }}>
                <Icone nome={itemLido ? "check-circle" : "barcode"} tam={64} c={itemLido ? "#16A34A" : cor.navy} />
              </Pressable>
            )}
            <Text style={{ textAlign: "center", fontSize: 17, color: cor.navy }}>
              {itemLido ? "Tudo conferido: confirme a saída abaixo" : cam ? "Aguardando leitura..." : "Toque para abrir a câmera"}
            </Text>
          </View>

          <Pressable onPress={confirmar} disabled={!pronto} accessibilityRole="button" style={[st.btn, { backgroundColor: "#15803D", opacity: pronto ? 1 : 0.45 }]}>
            <Icone nome="check-bold" tam={30} c="#fff" /><Text style={[st.btnTx, { color: "#fff" }]}>CONFIRMAR SAÍDA</Text>
          </Pressable>
          <Botao texto="Item não localizado" tipo="perigo" onPress={async () => {
            try {
              if (API_ATIVA) {
                await chamarApi(`/api/requisicoes/${sel.reqId}/separar`, { acao: "nao_localizado" });
                await sincronizarBanco();
              } else a.naoLocalizado(sel.reqId, passo.reqItem, passo.endereco);
              limpar();
              setAviso(`RN09 · ${it.codigo} marcado como não localizado: contagem de ${passo.endereco} aberta e a requisição #${sel.reqId} fica "não concluída".`);
            } catch (e) { setErro(e); }
          }} />
        </ScrollView>
      </View>
    );
  }

  // ---------- Pesquisa ----------
  const q = busca.trim().toLowerCase();
  const candidatos = q.length < 1 ? [] : [...a.itens.values()]
    .filter((i) => a.saldoTotal(i.codigo) > 0 && `${i.codigo} ${i.descricao}`.toLowerCase().includes(q))
    .sort((x, y) => x.descricao.localeCompare(y.descricao, "pt-BR"));
  const sugestoes = buscaConfirmada === "" ? candidatos.slice(0, 5) : [];
  const achados = buscaConfirmada === "" ? [] : candidatos;

  const confirmarBusca = () => {
    const texto = busca.trim();
    if (!texto) return;
    setBuscaConfirmada(texto);
    setErro(null);
  };

  return (
    <View style={s.tela}>
      <Cabecalho titulo="Saída de Produtos" onVoltar={voltar} />
      <ScrollView contentContainerStyle={[s.corpo, { paddingTop: 30 }]} keyboardShouldPersistTaps="handled">
        <View style={{ alignSelf: "center", width: 120, height: 110, borderRadius: 60, backgroundColor: "#DBEAFE", alignItems: "center", justifyContent: "center" }}>
          <Icone nome="package-variant-closed" tam={64} c="#1D4ED8" />
        </View>
        <Text style={{ fontSize: 28, fontWeight: "800", color: cor.navy, textAlign: "center" }}>Saída de Produtos</Text>
        <Text style={{ fontSize: 16, color: cor.suave, textAlign: "center", marginBottom: 8 }}>Pesquise o produto que será retirado do estoque.</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, borderWidth: 1.5, borderColor: "#3B82F6", borderRadius: 14, backgroundColor: cor.branco, paddingHorizontal: 14 }}>
          <Icone nome="magnify" tam={28} c={cor.suave} />
          <TextInput
            value={busca}
            onChangeText={(v) => { setBusca(v); setBuscaConfirmada(""); setErro(null); }}
            placeholder="Pesquisa de produtos"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={confirmarBusca}
            style={{ flex: 1, fontSize: 18, minHeight: 52 }}
          />
          {q.length > 0 && buscaConfirmada === "" && (
            <Pressable onPress={confirmarBusca} accessibilityRole="button" accessibilityLabel="Confirmar pesquisa" style={{ minWidth: 54, minHeight: 44, borderRadius: 10, backgroundColor: cor.navy, alignItems: "center", justifyContent: "center" }}>
              <Icone nome="arrow-right" tam={26} c="#fff" />
            </Pressable>
          )}
        </View>
        <Alerta erro={erro} />
        {aviso && <View style={[s.card, { borderColor: cor.vermelho }]}><Text style={s.texto}>{aviso}</Text></View>}

        {q.length > 0 && buscaConfirmada === "" && sugestoes.map((i) => (
          <Pressable
            key={i.codigo}
            onPress={() => { setBusca(i.descricao); setBuscaConfirmada(""); setErro(null); }}
            accessibilityRole="button"
            style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, minHeight: 58, borderBottomWidth: 1, borderBottomColor: cor.borda, backgroundColor: cor.branco }}
          >
            <Icone nome="magnify" tam={22} c={cor.suave} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: "700", color: cor.navy }}>{i.descricao}</Text>
              <Text style={s.rotulo}>{i.codigo}</Text>
            </View>
            <Icone nome="chevron-right" tam={22} c={cor.suave} />
          </Pressable>
        ))}

        {buscaConfirmada !== "" && achados.length === 0 && <Text style={[s.texto, { textAlign: "center" }]}>Nenhum produto com saldo encontrado.</Text>}
        {achados.map((i) => {
          const rq = reqDoItem(i.codigo);
          return (
            <Pressable key={i.codigo} onPress={() => selecionar(i.codigo)} accessibilityRole="button" style={[s.card, { flexDirection: "row", alignItems: "center", gap: 10 }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 16, fontWeight: "700", color: cor.navy }}>{i.descricao}</Text>
                <Text style={s.rotulo}>{i.codigo} · {a.saldoTotal(i.codigo).toLocaleString("pt-BR")} {pl(i.unidade, a.saldoTotal(i.codigo))} em estoque</Text>
                <Text style={[s.rotulo, { color: rq ? cor.verde : cor.vermelho }]}>{rq ? `Requisição #${rq.r.id} · ${rq.r.obra} (${rq.ri.quantidade - rq.ri.separada} a separar)` : "Sem requisição aberta"}</Text>
              </View>
              <Selo classe={i.classeGiro} pequeno />
              <Icone nome="chevron-right" tam={26} c={cor.suave} />
            </Pressable>
          );
        })}
        {achados.length > 5 && (
          <Pressable onPress={confirmarBusca} accessibilityRole="button" style={[s.card, { flexDirection: "row", alignItems: "center", gap: 10 }]}>
            <Icone nome="magnify" tam={28} c={cor.navy} />
            <Text style={{ fontSize: 16, fontWeight: "600", color: cor.navy }}>Ver todos os {achados.length} resultados</Text>
            <Icone nome="chevron-right" tam={26} c={cor.suave} />
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const st = {
  btn: { minHeight: 62, borderRadius: 12, flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const, gap: 14 },
  btnTx: { fontSize: 22, fontWeight: "800" as const, letterSpacing: 0.5 },
  passo: { width: 56, height: 56, borderRadius: 10, backgroundColor: cor.navy, alignItems: "center" as const, justifyContent: "center" as const },
};
