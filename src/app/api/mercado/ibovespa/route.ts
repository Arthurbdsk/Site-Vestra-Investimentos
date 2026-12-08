import { NextResponse } from "next/server";
import { buscarIbovespa } from "@/lib/indiceB3";

// Dado ao vivo: nada de cache de build.
export const dynamic = "force-dynamic";

/** Pregao do dia do Ibovespa, pro painel "a bolsa esta subindo?" do simulador. */
export async function GET() {
  const r = await buscarIbovespa();
  if (!r.ok) return NextResponse.json({ mensagem: r.mensagem }, { status: 502 });
  return NextResponse.json(r.indice);
}
