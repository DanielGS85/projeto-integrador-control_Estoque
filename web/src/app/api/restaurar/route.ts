import { timingSafeEqual } from "node:crypto";
import { restaurarDemo } from "@/lib/db";
import { rota } from "@/lib/api";

export const dynamic = "force-dynamic";

export const POST = rota(async (req: Request) => {
  const esperado = process.env.SUPPORT_RESET_TOKEN;
  if (!esperado) {
    return Response.json({ erro: "Restauração desativada: configure SUPPORT_RESET_TOKEN no servidor." }, { status: 503 });
  }
  const recebido = req.headers.get("x-suporte-token") ?? "";
  const a = Buffer.from(esperado);
  const b = Buffer.from(recebido);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return Response.json({ erro: "Token de suporte inválido." }, { status: 403 });
  }
  await restaurarDemo();
  return { ok: true };
});
