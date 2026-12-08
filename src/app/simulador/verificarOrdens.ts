"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { processarOrdens } from "./processarPendencias";

/**
 * Confere agora as ordens limitadas (e stop gain/loss) da pessoa e executa
 * as que ja atingiram o preco. A tela do simulador chama isso a cada 30 s
 * enquanto esta aberta: antes, as ordens so eram checadas quando a pagina
 * carregava, entao um preco que passasse do alvo no meio da sessao nao
 * executava nada ate o proximo recarregamento.
 */
export async function verificarOrdensPendentes(): Promise<{ executadas: number }> {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { executadas: 0 };

  const executadas = await processarOrdens(supabase, user.id);
  if (executadas > 0) revalidatePath("/simulador");
  return { executadas };
}
