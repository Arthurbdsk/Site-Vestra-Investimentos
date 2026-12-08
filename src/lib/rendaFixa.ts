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
 * Titulos do Tesouro Direto. Ao vivo: o Tesouro Transparente (Tesouro
 * Nacional) publica um CSV com as taxas e PUs de todo dia, do mais recente
 * pro mais antigo, entao so os primeiros KB (o dia mais recente) bastam.
 * A lista abaixo so entra como reserva se a fonte estiver fora do ar, e
 * foi atualizada com as taxas de 07/12/2026.
 */
const TESOURO_ATUALIZADO_EM = "2026-12";

const TITULOS_TESOURO: TituloTesouro[] = [
  {
    symbol: "tesouro-selic-2029",
    nome: "Tesouro Selic 2029",
    indexador: "Selic",
    taxaCompra: 13.72, // CDI de reserva (13,65) + ágio de 0,07
    precoCompra: 20429.64,
    vencimento: "2029-03-01",
  },
  {
    symbol: "tesouro-prefixado-2029",
    nome: "Tesouro Prefixado 2029",
    indexador: "Prefixado",
    taxaCompra: 13.95,
    precoCompra: 765.36,
    vencimento: "2029-01-01",
  },
  {
    symbol: "tesouro-ipca-2035",
    nome: "Tesouro IPCA+ 2035",
    indexador: "IPCA+",
    taxaCompra: 7.52,
    precoCompra: 2606.97,
    vencimento: "2035-05-15",
  },
  {
    symbol: "tesouro-ipca-2045",
    nome: "Tesouro IPCA+ 2045",
    indexador: "IPCA+",
    taxaCompra: 7.2,
    precoCompra: 1338.78,
    vencimento: "2045-05-15",
  },
];

const URL_TESOURO_CSV =
  "https://www.tesourotransparente.gov.br/ckan/dataset/df56aa42-484a-4a59-8184-7676580c81e3/resource/796d2059-14e9-44e3-80c9-2d9e30b405c1/download/PrecoTaxaTesouroDireto.csv";

/** Quais titulos mostrar: tipo no CSV + vencimento (dd/mm/aaaa) + dados do cartao. */
const TITULOS_ALVO = [
  { tipo: "Tesouro Selic", venc: "01/03/2029", base: TITULOS_TESOURO[0] },
  { tipo: "Tesouro Prefixado", venc: "01/01/2029", base: TITULOS_TESOURO[1] },
  { tipo: "Tesouro IPCA+", venc: "15/05/2035", base: TITULOS_TESOURO[2] },
  { tipo: "Tesouro IPCA+", venc: "15/05/2045", base: TITULOS_TESOURO[3] },
];

const num = (v: string) => Number(v.replace(".", "").replace(",", "."));

async function tesouroAoVivo(cdiAnual: number): Promise<TituloTesouro[] | null> {
  try {
    const resposta = await fetch(URL_TESOURO_CSV, {
      headers: { Range: "bytes=0-24000" },
      next: { revalidate: 6 * 60 * 60 },
    });
    // 206 = so o trecho pedido; um 200 traria o arquivo inteiro (14 MB).
    if (resposta.status !== 206) return null;

    const texto = new TextDecoder("latin1").decode(await resposta.arrayBuffer());
    // A ultima linha do trecho pode vir cortada; exigimos as 8 colunas.
    const linhas = texto
      .split("\n")
      .slice(1)
      .map((l) => l.trim().split(";"))
      .filter((c) => c.length === 8);
    if (linhas.length === 0) return null;

    const diaMaisRecente = linhas[0][2];
    const doDia = linhas.filter((c) => c[2] === diaMaisRecente);

    const titulos = TITULOS_ALVO.map(({ tipo, venc, base }) => {
      const c = doDia.find((l) => l[0] === tipo && l[1] === venc);
      if (!c) return base;
      const taxa = num(c[3]);
      const pu = num(c[5]);
      if (!Number.isFinite(taxa) || !Number.isFinite(pu)) return base;
      return {
        ...base,
        // No Selic a taxa do CSV e so o ágio sobre a Selic; o rendimento
        // total e o CDI do dia mais esse ágio.
        taxaCompra: base.indexador === "Selic" ? Math.round((cdiAnual * 100 + taxa) * 100) / 100 : taxa,
        precoCompra: pu,
      };
    });
    return titulos;
  } catch {
    return null;
  }
}

export async function buscarTesouroDireto(cdiAnual = 0.1365): Promise<ResultadoTesouro> {
  const aoVivo = await tesouroAoVivo(cdiAnual);
  return { ok: true, titulos: aoVivo ?? TITULOS_TESOURO };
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
