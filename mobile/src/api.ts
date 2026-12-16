import { Platform } from "react-native";

const apiConfigurada = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "";
export const API_URL = apiConfigurada || (Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : "");
export const API_ATIVA = API_URL.length > 0;

export async function chamarApi<T>(rota: string, corpo?: unknown, headers: Record<string, string> = {}): Promise<T> {
  if (!API_ATIVA) throw new Error("Configure EXPO_PUBLIC_API_URL para conectar à API.");
  const resposta = await fetch(`${API_URL}${rota}`, {
    method: corpo === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const mensagem = dados.erro ?? `Falha na API (${resposta.status}).`;
    throw new Error(dados.rn ? `${dados.rn} · ${mensagem}` : mensagem);
  }
  return dados as T;
}
