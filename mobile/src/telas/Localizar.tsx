import React, { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from "react-native";
import { useAlmox } from "../loja.ts";
import { Cabecalho, Icone, Selo, TIPOS, cor, pl, s } from "../ui.tsx";

// Consulta de Estoque (UC08): uma linha por produto e endereço, em ordem alfabética.
// Tocar no endereço acende o LED (azul piscando) para o almoxarife achar o item.
export function Localizar({ voltar }: { voltar: () => void }) {
  const a = useAlmox();
  const { width } = useWindowDimensions();
  const compacto = width < 700;
  const [busca, setBusca] = useState("");
  const [aceso, setAceso] = useState<string | null>(null);

  const q = busca.trim().toLowerCase();
  const linhas = [...a.itens.values()].flatMap((it) => {
    const saldos = a.saldos.filter((x) => x.item === it.codigo && x.quantidade > 0);
    return saldos.length ? saldos.map((x) => ({ ...x, it })) : [{ item: it.codigo, endereco: "", quantidade: 0, entradaEm: 0, it }];
  })
    .filter((x) => `${x.it.descricao} ${x.item} ${x.endereco}`.toLowerCase().includes(q))
    .sort((x, y) => x.it.descricao.localeCompare(y.it.descricao, "pt-BR") || x.entradaEm - y.entradaEm);
  const resumo = [
    { n: a.itens.size, t: "Produtos cadastrados", i: "cube-outline" as const },
    { n: new Set(linhas.map((x) => x.endereco).filter(Boolean)).size, t: "Endereços Utilizados", i: "map-marker-outline" as const },
    { n: linhas.reduce((soma, x) => soma + x.quantidade, 0), t: "Unidades em Estoque", i: "cube-scan" as const },
  ];

  return (
    <View style={s.tela}>
      <Cabecalho titulo="Consulta de Estoque" onVoltar={voltar} />
      <ScrollView contentContainerStyle={s.corpo} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 54, borderWidth: 1, borderColor: cor.borda, borderRadius: 14, backgroundColor: cor.branco, paddingHorizontal: 14 }}>
          <Icone nome="magnify" tam={28} c={cor.texto} />
          <TextInput value={busca} onChangeText={setBusca} placeholder="Pesquisar produto..." autoCorrect={false} style={{ flex: 1, fontSize: 18, minHeight: 50 }} />
        </View>

        {!compacto && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: cor.navy, borderRadius: 10, borderWidth: 1, borderColor: cor.navy, paddingVertical: 12, paddingHorizontal: 10 }}>
            <Text style={{ flex: 1.5, minWidth: 0, color: "#fff", fontWeight: "700", fontSize: 15 }}>Produto <Text style={{ fontWeight: "400", fontSize: 12 }}>(ordem alfabética)</Text></Text>
            <Text style={{ flex: 1.1, minWidth: 0, color: "#fff", fontWeight: "700", textAlign: "center", fontSize: 15 }}>Endereço</Text>
            <Text style={{ flex: 1, minWidth: 0, color: "#fff", fontWeight: "700", textAlign: "center", fontSize: 15 }}>Quantidade</Text>
          </View>
        )}

        {linhas.length === 0 && <Text style={s.texto}>Nenhum produto encontrado.</Text>}
        {linhas.map((x) => {
          const endereco = x.endereco
            ? <Pressable onPress={() => { a.acenderLuz(x.endereco); setAceso(x.endereco); }} accessibilityRole="button" accessibilityLabel={`Acender LED de ${x.endereco}`}
                style={{ flex: compacto ? undefined : 1.1, minWidth: 0, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 2, backgroundColor: aceso === x.endereco ? "#BFDBFE" : "#DBEAFE", borderRadius: 10, paddingVertical: 8, paddingHorizontal: 4 }}>
                <Icone nome="map-marker" tam={18} c="#1D4ED8" />
                <Text style={{ fontSize: 13, fontWeight: "700", color: cor.navy }}>{x.endereco}</Text>
              </Pressable>
            : <Text style={[s.rotulo, compacto ? { textAlign: "center" } : { flex: 1.1, minWidth: 0, textAlign: "center" }]}>Sem endereço</Text>;
          const quantidade = (
            <View style={{ flex: compacto ? undefined : 1, minWidth: 0, alignItems: "center", gap: 6 }}>
              <View style={{ alignSelf: "stretch", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, backgroundColor: cor.verdeClaro, borderRadius: 8, padding: 6 }}>
                <Icone nome="cube-outline" tam={16} c={cor.verde} />
                <Text style={{ fontWeight: "700", color: cor.texto, flexShrink: 1, textAlign: "center" }}>{x.quantidade.toLocaleString("pt-BR")} {pl(x.it.unidade, x.quantidade)}</Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Text style={s.rotulo}>Classe ABC:</Text>
                <Selo classe={x.it.classeGiro} pequeno />
              </View>
            </View>
          );
          return (
            <View key={`${x.item}-${x.endereco}`} style={[s.card, compacto
              ? { padding: 12, gap: 10 }
              : { flexDirection: "row", alignItems: "center", padding: 10, gap: 6 }]}>
              <View style={compacto ? { minWidth: 0, gap: 2 } : { flex: 1.5, minWidth: 0 }}>
                <Text style={{ fontSize: 16, fontWeight: "700", color: cor.navy }}>{x.it.descricao}</Text>
                <Text style={s.rotulo}>Código MT: {x.item}</Text>
                <Text style={s.rotulo}>Unidade: {x.it.unidade ?? "un"}</Text>
                <Text style={s.rotulo}>Armazenagem: {TIPOS[x.it.tipo] ?? x.it.tipo}</Text>
              </View>
              {compacto
                ? <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                    <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                      <Text style={{ color: cor.suave, fontSize: 12, fontWeight: "700", textAlign: "center" }}>Endereço</Text>
                      {endereco}
                    </View>
                    <View style={{ flex: 1, minWidth: 0, alignItems: "stretch", gap: 4 }}>
                      <Text style={{ color: cor.suave, fontSize: 12, fontWeight: "700", textAlign: "center" }}>Quantidade</Text>
                      {quantidade}
                    </View>
                  </View>
                : <>{endereco}{quantidade}</>}
            </View>
          );
        })}
        {aceso && <Text style={{ textAlign: "center", color: cor.azul, fontWeight: "600" }}>LED de {aceso} piscando em azul por 60 s.</Text>}
        <Text style={{ textAlign: "center", color: cor.suave, fontSize: 13 }}>Toque no endereço para acender o LED da posição.</Text>

        <View style={[s.card, { backgroundColor: "#ECFDF5", borderColor: "#BBF7D0" }]}>
          <View style={s.secTit}><Icone nome="chart-bar" tam={26} c={cor.verde} /><Text style={s.secTx}>Resumo do Estoque</Text></View>
          <View style={{ flexDirection: "row" }}>
            {resumo.map((k) => (
              <View key={k.t} style={{ flex: 1, alignItems: "center", gap: 2 }}>
                <View style={s.linhaC}><Icone nome={k.i} tam={26} c={cor.verde} /><Text style={{ fontSize: 24, fontWeight: "700", color: cor.navy }}>{k.n.toLocaleString("pt-BR")}</Text></View>
                <Text style={[s.rotulo, { textAlign: "center" }]}>{k.t}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
