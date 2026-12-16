// Instância única do almoxarifado no app + hook de leitura reativa.
import { useSyncExternalStore } from "react";
import anexo from "../../data/anexoA.json";
import { criarDemoEstoque, enriquecer } from "./demo.ts";
import { enviarLuz } from "./luz.ts";
import { Almox, type EnderecoDef, type ItemDef, type Movimento, type Requisicao, type Saldo } from "./almox.ts";
import { API_ATIVA, chamarApi } from "./api.ts";

const CODIGOS_DEMO = new Set(["MT-0101", "MT-0115", "MT-0161", "MT-0177", "MT-0190", "MT-0250", "MT-0263", "MT-0288"]);
const itensDemo: ItemDef[] = [
  ...enriquecer((anexo as ItemDef[]).filter((i) => CODIGOS_DEMO.has(i.codigo))).map((i) =>
    i.codigo === "MT-0288" ? { ...i, descricao: "Tinta epóxi - lata 3,6L", unidade: "lata", pesoKg: undefined } : i),
  { codigo: "MT-0301", descricao: "Saco de cimento CP II - 50 kg", local: "FAB", erp: 10, fisico: 2, consumo: 1200, valor: 45, req: 100, tipo: "piso", unidade: "saco", pesoKg: 50 },
  { codigo: "MT-0302", descricao: "Saco de argamassa AC-II - 20 kg", local: "FAB", erp: 10, fisico: 2, consumo: 700, valor: 32, req: 85, tipo: "piso", unidade: "saco", pesoKg: 20 },
];

const novoDemo = () => criarDemoEstoque(itensDemo, enviarLuz);

export const almox = novoDemo();
export function useAlmox() {
  useSyncExternalStore(almox.subscribe, almox.getVersao);
  return almox;
}

interface Snapshot {
  itens: ItemDef[];
  enderecos: EnderecoDef[];
  saldos: Saldo[];
  movimentos: Movimento[];
  requisicoes: Requisicao[];
  pendentes: { item: string; quantidade: number; em: number }[];
  contagensAbertas: string[];
  leiturasErradas: number;
  naoLocalizados: number;
}

export async function sincronizarBanco() {
  if (!API_ATIVA) return;
  const dados = await chamarApi<Snapshot>("/api/app");
  const n = new Almox(dados.itens, dados.enderecos, enviarLuz);
  n.saldos = dados.saldos;
  n.movimentos = dados.movimentos;
  n.requisicoes = dados.requisicoes;
  n.pendentes = dados.pendentes;
  n.contagensAbertas = dados.contagensAbertas;
  n.leiturasErradas = dados.leiturasErradas;
  n.naoLocalizados = dados.naoLocalizados;
  almox.itens = n.itens;
  almox.enderecos = n.enderecos;
  almox.saldos = n.saldos;
  almox.movimentos = n.movimentos;
  almox.requisicoes = n.requisicoes;
  almox.pendentes = n.pendentes;
  almox.contagensAbertas = n.contagensAbertas;
  almox.leiturasErradas = n.leiturasErradas;
  almox.naoLocalizados = n.naoLocalizados;
  almox.semear([]);
}

// No modo local, restaura os mesmos dez produtos e os saldos de demonstração.
export function resetarSistema() {
  const n = novoDemo();
  almox.itens = n.itens;
  almox.enderecos = n.enderecos;
  almox.saldos = n.saldos;
  almox.movimentos = n.movimentos;
  almox.requisicoes = n.requisicoes;
  almox.pendentes = n.pendentes;
  almox.contagensAbertas = n.contagensAbertas;
  almox.leiturasErradas = n.leiturasErradas;
  almox.naoLocalizados = n.naoLocalizados;
  almox.semear([]);   // sem saldo novo: só incrementa a versão e notifica as telas
}
