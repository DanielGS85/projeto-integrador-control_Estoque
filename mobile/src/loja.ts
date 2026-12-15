// Instância única do almoxarifado no app + hook de leitura reativa.
import { useSyncExternalStore } from "react";
import anexo from "../../data/anexoA.json";
import { criarDemo, enriquecer } from "./demo.ts";
import { enviarLuz } from "./luz.ts";
import type { ItemDef } from "./almox.ts";

const novoDemo = () => criarDemo(enriquecer(anexo as ItemDef[]), enviarLuz);

export const almox = novoDemo();
export function useAlmox() {
  useSyncExternalStore(almox.subscribe, almox.getVersao);
  return almox;
}

// Resetar sistema (tela Suporte): volta aos 20 itens mocados do Anexo A, com os saldos e as 2 requisições iniciais.
// Apaga entradas, saídas, devoluções, itens cadastrados e contadores. Mantém a mesma instância (as telas
// continuam ligadas a ela) e avisa as telas para redesenhar.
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
