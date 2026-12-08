/**
 * Renda fixa: CDI/Selic (taxa de referencia), Tesouro Direto (titulos
 * publicos reais, via brapi) e CDB (lista curada, com taxa expressa em
 * % do CDI, igual ao mercado de verdade).
 */

export type ResultadoTaxa = { ok: true; taxaAnual: number; referencia: string };

/**
 * Taxa CDI anualizada (base 252), ao vivo na API de dados abertos do Banco
 * Central (serie SGS 4389), sem chave e sem custo. O valor fixo abaixo so
 * entra como reserva se o BCB estiver fora do ar; atualize-o de vez em
 * quando pra nao ficar muito longe da taxa real.
 */
const CDI_RESERVA = 0.1365; // 13,65% ao ano
const CDI_RESERVA_EM = "2026-12";

export async function buscarTaxaCDI(): Promise<ResultadoTaxa> {
  try {
    const resposta = await fetch(
      "https://api.bcb.gov.br/dados/serie/bcdata.sgs.4389/dados/ultimos/1?formato=json",
      { next: { revalidate: 6 * 60 * 60 } },
    );
    if (resposta.ok) {
      const json = await resposta.json();
      const ultimo = Array.isArray(json) ? json[json.length - 1] : null;
      const taxa = Number(ultimo?.valor) / 100;
      const [, mes, ano] = String(ultimo?.data ?? "").split("/");
      if (Number.isFinite(taxa) && taxa > 0 && taxa < 1 && mes && ano) {
        return { ok: true, taxaAnual: taxa, referencia: `${ano}-${mes}` };
      }
    }
  } catch {
    // cai na reserva abaixo
  }
  return { ok: true, taxaAnual: CDI_RESERVA, referencia: CDI_RESERVA_EM };
}

export type TituloTesouro = {
  symbol: string;
  nome: string;
  indexador: string;
  taxaCompra: number;
  precoCompra: number;
  vencimento: string;
};

export type ResultadoTesouro = { ok: true; titulos: TituloTesouro[] };

/**
 * Titulos do Tesouro Direto. O endpoint ao vivo da brapi
 * (/api/v2/treasury/list) tambem exige plano pago, entao usamos uma lista
 * curada com taxas aproximadas, mesma logica do CDI aproximado acima.
 * Nao muda dia a dia, mas reflete bem a cara de cada tipo de titulo.
 */
const TESOURO_ATUALIZADO_EM = "2026-01";

const TITULOS_TESOURO: TituloTesouro[] = [
  {
    symbol: "tesouro-selic-2029",
    nome: "Tesouro Selic 2029",
    indexador: "Selic",
    taxaCompra: 15.0,
    precoCompra: 100,
    vencimento: "2029-03-01",
  },
  {
    symbol: "tesouro-prefixado-2029",
    nome: "Tesouro Prefixado 2029",
    indexador: "Prefixado",
    taxaCompra: 13.8,
    precoCompra: 100,
    vencimento: "2029-01-01",
  },
  {
    symbol: "tesouro-ipca-2035",
    nome: "Tesouro IPCA+ 2035",
    indexador: "IPCA+",
    taxaCompra: 7.2,
    precoCompra: 100,
    vencimento: "2035-05-15",
  },
  {
    symbol: "tesouro-ipca-2045",
    nome: "Tesouro IPCA+ 2045",
    indexador: "IPCA+",
    taxaCompra: 7.5,
    precoCompra: 100,
    vencimento: "2045-05-15",
  },
];

export async function buscarTesouroDireto(): Promise<ResultadoTesouro> {
  return { ok: true, titulos: TITULOS_TESOURO };
}

export { TESOURO_ATUALIZADO_EM, TITULOS_TESOURO };

export type Cdb = {
  id: string;
  banco: string;
  percentualCdi: number;
  liquidez: "diária" | "no vencimento";
  prazoMeses: number;
};

/** Lista curada de CDBs ficticios, com taxa expressa em % do CDI (como no mercado real). */
export const CDBS: Cdb[] = [
  { id: "cdb-liquidez-diaria", banco: "Banco Aurora", percentualCdi: 100, liquidez: "diária", prazoMeses: 0 },
  { id: "cdb-curto", banco: "Banco Bonança", percentualCdi: 108, liquidez: "no vencimento", prazoMeses: 6 },
  { id: "cdb-medio", banco: "Banco Serra", percentualCdi: 115, liquidez: "no vencimento", prazoMeses: 12 },
  { id: "cdb-longo", banco: "Banco Vale Real", percentualCdi: 122, liquidez: "no vencimento", prazoMeses: 24 },
];
