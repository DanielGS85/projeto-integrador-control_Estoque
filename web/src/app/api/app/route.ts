// Snapshot usado pelo app Expo para apresentar o estado persistido no Supabase.
import { carregar } from "@/lib/repo";
import { db, rota } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = rota(async () => {
  const { almox } = await carregar(db());
  return {
    itens: [...almox.itens.values()],
    enderecos: [...almox.enderecos.values()],
    saldos: almox.saldos,
    movimentos: almox.movimentos,
    requisicoes: almox.requisicoes,
    pendentes: almox.pendentes,
    contagensAbertas: almox.contagensAbertas,
    leiturasErradas: almox.leiturasErradas,
    naoLocalizados: almox.naoLocalizados,
  };
});
