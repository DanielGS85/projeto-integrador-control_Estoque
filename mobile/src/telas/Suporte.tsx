import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Botao, Cabecalho, Card, LED, Rotulo, Sucesso, cor, s } from "../ui.tsx";
import { modoDemo } from "../luz.ts";
import { resetarSistema, useAlmox } from "../loja.ts";

export function Suporte({ voltar }: { voltar: () => void }) {
  const a = useAlmox();
  const [confirmando, setConfirmando] = useState(false);
  const [feito, setFeito] = useState(false);
  const movs = a.movimentos.length;

  return (
    <View style={s.tela}>
      <Cabecalho titulo="Suporte" onVoltar={voltar} />
      <ScrollView contentContainerStyle={s.corpo}>
        <Card>
          <Text style={s.titulo}>Cores do LED (RN12)</Text>
          {[["azul", "vá até este endereço"], ["verde", "confirmado (3 s)"], ["vermelho", "endereço ou item errado: operação bloqueada"], ["apagado", "sem tarefa; também apaga após 5 min sem confirmação"]].map(([c, t]) => (
            <View key={c} style={s.linhaC}><View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: LED[c].cor }} /><Text style={[s.texto, { flex: 1 }]}>{LED[c].nome.split(" ")[0]}: {t}</Text></View>
          ))}
        </Card>
        <Card>
          <Text style={s.titulo}>Se a leitura falhar</Text>
          <Text style={s.texto}>Aproxime a etiqueta, melhore a luz ou digite o código no campo (não precisa digitar os traços). Toda entrada e saída exige ler o endereço e o item (dupla leitura).</Text>
        </Card>

        <Card estilo={{ borderColor: cor.vermelho }}>
          <Text style={s.titulo}>Resetar sistema</Text>
          <Text style={s.texto}>Volta os dados de teste ao início: os 20 itens mocados, os saldos e as 2 requisições originais. Apaga as entradas, saídas e devoluções feitas até agora.</Text>
          <Rotulo>{a.itens.size} itens · {movs} {movs === 1 ? "movimentação registrada" : "movimentações registradas"}</Rotulo>
          {feito && <Sucesso texto="Sistema restaurado: dados de teste no estado inicial." />}
          {!confirmando ? (
            <Botao texto="Resetar sistema" icone="restore" tipo="perigo" onPress={() => { setConfirmando(true); setFeito(false); }} />
          ) : (
            <View style={{ gap: 8 }}>
              <Text style={[s.texto, { fontWeight: "700", color: cor.vermelho }]}>Tem certeza? Isso não pode ser desfeito.</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <View style={{ flex: 1 }}><Botao texto="Cancelar" tipo="neutro" onPress={() => setConfirmando(false)} /></View>
                <View style={{ flex: 1 }}><Botao texto="Sim, resetar" tipo="perigo" onPress={() => { resetarSistema(); setConfirmando(false); setFeito(true); }} /></View>
              </View>
            </View>
          )}
        </Card>

        <Card>
          <Rotulo>Conexão</Rotulo>
          <Text style={s.texto}>{modoDemo ? "Modo demonstração: LED simulado na tela (sem API)." : "API conectada: comandos de LED enviados ao MQTT."}</Text>
          <Rotulo>Dados: base fictícia (Anexo A, EP-190). Versão 0.1.0</Rotulo>
        </Card>
      </ScrollView>
    </View>
  );
}
