import React, { useState } from "react";
import { ScrollView, Text, TextInput, View, Pressable } from "react-native";
import { useAlmox } from "../loja.ts";
import { Alerta, Botao, Cabecalho, Card, Rotulo, Sucesso, TIPOS, cor, s } from "../ui.tsx";
import type { TipoArmazenagem } from "../../../src/lib/endereco.ts";
import { API_ATIVA, chamarApi } from "../api.ts";
import { sincronizarBanco } from "../loja.ts";
import type { Item } from "../almox.ts";

// Cadastro de materiais: ao salvar, as curvas ABC (giro e valor) são recalculadas com todos os itens.
export function Cadastro({ voltar }: { voltar: () => void }) {
  const a = useAlmox();
  const vazio = { codigo: "", descricao: "", unidade: "un", valor: "", consumo: "", req: "", peso: "" };
  const [f, setF] = useState(vazio);
  const [tipo, setTipo] = useState<TipoArmazenagem>("prateleira");
  const [erro, setErro] = useState<unknown>(null);
  const [ok, setOk] = useState<string | null>(null);
  const set = (k: keyof typeof vazio) => (v: string) => setF({ ...f, [k]: v });
  const num = (v: string) => Number(v.replace(",", ".")) || 0;

  const dados = (d: typeof vazio, t: TipoArmazenagem) => ({
    codigo: d.codigo, descricao: d.descricao, local: "C1", erp: 0, fisico: 0, tipo: t, unidade: d.unidade || "un",
    valor: num(d.valor), consumo: num(d.consumo), req: Math.floor(num(d.req)), pesoKg: d.peso ? num(d.peso) : undefined,
  });

  const salvar = async () => {
    try {
      const d = dados(f, tipo);
      let it: Item;
      if (API_ATIVA) {
        const resposta = await chamarApi<{ item: Item }>("/api/itens", d);
        await sincronizarBanco();
        it = resposta.item;
      } else {
        it = a.cadastrarItem(d);
      }
      setOk(`${it.codigo} cadastrado · giro ${it.classeGiro} · valor ${it.classeValor}`); setErro(null); setF(vazio);
    } catch (e) { setErro(e); setOk(null); }
  };

  const campo = (k: keyof typeof vazio, rot: string, teclado?: "numeric") => (
    <View key={k} style={{ gap: 4 }}><Rotulo>{rot}</Rotulo>
      <TextInput value={f[k]} onChangeText={set(k)} keyboardType={teclado} autoCapitalize={k === "codigo" ? "characters" : "sentences"}
        style={{ minHeight: 48, borderWidth: 1, borderColor: cor.borda, borderRadius: 10, backgroundColor: "#fff", paddingHorizontal: 12, fontSize: 16 }} /></View>
  );
  return (
    <View style={s.tela}>
      <Cabecalho titulo="Cadastro" onVoltar={voltar} />
      <ScrollView contentContainerStyle={s.corpo} keyboardShouldPersistTaps="handled">
        {ok && <Sucesso texto={ok} />}
        <Alerta erro={erro} />

        <Card>
          <Text style={s.titulo}>Novo material</Text>
          {campo("codigo", "Código MT (ex.: MT-0301)")}{campo("descricao", "Descrição")}{campo("unidade", "Unidade (un, kg, metro, barra...)")}
          <Rotulo>Tipo de armazenagem (RN02)</Rotulo>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {(Object.keys(TIPOS) as TipoArmazenagem[]).map((t) => (
              <Pressable key={t} onPress={() => setTipo(t)} style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 20, borderWidth: 2, borderColor: cor.navy, backgroundColor: tipo === t ? cor.navy : "#fff" }}>
                <Text style={{ color: tipo === t ? "#fff" : cor.navy, fontWeight: "600" }}>{TIPOS[t]}</Text>
              </Pressable>
            ))}
          </View>
          {campo("valor", "Valor unitário (R$)", "numeric")}{campo("consumo", "Consumo anual", "numeric")}
          {campo("req", "Requisições por ano", "numeric")}{campo("peso", "Peso por unidade em kg (opcional)", "numeric")}
          <Botao texto="Cadastrar material" onPress={salvar} />
        </Card>
      </ScrollView>
    </View>
  );
}
