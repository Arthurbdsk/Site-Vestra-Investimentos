import { NextResponse } from "next/server";
import { buscarDebenturesCDI, buscarTaxaCDI, buscarTesouroDireto } from "@/lib/rendaFixa";

// Dinamica pra o CDI nao ficar congelado no valor do build; o cache de 6h
// fica no fetch ao BCB, dentro de buscarTaxaCDI.
export const dynamic = "force-dynamic";

/** CDI/Selic atual + titulos do Tesouro Direto, pra montar a aba de renda fixa. */
export async function GET() {
  const cdi = await buscarTaxaCDI();
  const [tesouro, debentures] = await Promise.all([
    buscarTesouroDireto(cdi.taxaAnual),
    buscarDebenturesCDI(),
  ]);

  return NextResponse.json({
    cdi: { taxaAnual: cdi.taxaAnual, referencia: cdi.referencia },
    tesouro: tesouro.titulos,
    debentures,
    avisoTesouro: null,
  });
}
