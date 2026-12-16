import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useAlmox } from "../loja.ts";
import { Alerta, Cabecalho, Card, Rotulo, cor, s } from "../ui.tsx";
import { modoDemo } from "../luz.ts";
import { API_ATIVA, chamarApi } from "../api.ts";

interface IndicadoresApi {
  tempoMedioMin: number | null;
  acuracidadeAmostra: number | null;
  acuracidadeEmpresa: number;
  naoLocalizados: number;
  errosBarrados: number;
  devolucoesRegistradasPct: number | null;
  ocupacao: { local: string; ocupados: number; total: number; pct: number }[];
}

// Indicadores do dashboard no celular (o painel completo fica na web). Linha de base: Anexo A.3 (base fictícia).
export function Painel({ voltar }: { voltar: () => void }) {
  const demo = useAlmox().indicadores();
  const [i, setI] = useState<IndicadoresApi | null>(null);
  const [erro, setErro] = useState<unknown>(null);
  useEffect(() => {
    if (!API_ATIVA) return;
    void chamarApi<IndicadoresApi>("/api/indicadores").then(setI).catch(setErro);
  }, []);
  const indicadores = i ?? demo;
  const Kpi = ({ rot, val, base }: { rot: string; val: string; base: string }) => (
    <Card><Rotulo>{rot}</Rotulo><Text style={s.grande}>{val}</Text><Text style={{ fontSize: 13, color: cor.suave }}>{base}</Text></Card>
  );
  return (
    <View style={s.tela}>
      <Cabecalho titulo="Análise por Item" onVoltar={voltar} />
      <ScrollView contentContainerStyle={s.corpo}>
        <Alerta erro={erro} />
        <Kpi rot="Tempo médio de separação" val={indicadores.tempoMedioMin === null ? "—" : `${indicadores.tempoMedioMin.toFixed(1)} min`} base="Média das requisições concluídas" />
        <Kpi rot="Acuracidade (empresa)" val={`${indicadores.acuracidadeEmpresa}%`} base="Indicador oficial da EP (A.3)" />
        <Kpi rot="Acuracidade (amostra de 10 itens)" val={`${indicadores.acuracidadeAmostra ?? "—"}%`} base="Amostra de demonstração do estoque" />
        <Kpi rot="Itens não localizados" val={String(indicadores.naoLocalizados)} base="Contagem registrada no banco" />
        <Kpi rot="Devoluções registradas" val={indicadores.devolucoesRegistradasPct === null ? "—" : `${indicadores.devolucoesRegistradasPct}%`} base="Devoluções com origem registrada" />
        <Kpi rot="Erros barrados (leitura errada)" val={String(indicadores.errosBarrados)} base="RN06 · dupla leitura" />
        <Card>
          <Rotulo>Ocupação por local</Rotulo>
          {indicadores.ocupacao.map((o) => <Text key={o.local} style={s.texto}>{o.local}: {o.ocupados}/{o.total} endereços ({o.pct}%)</Text>)}
        </Card>
        <Text style={{ fontSize: 12, color: cor.suave }}>Dados de uma base fictícia (Anexo A, EP-190). {modoDemo ? "Modo demonstração: luz simulada na tela." : "API conectada: comandos de luz enviados ao MQTT."}</Text>
      </ScrollView>
    </View>
  );
}
