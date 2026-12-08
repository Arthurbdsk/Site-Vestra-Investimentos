/**
 * Mercados de fora disponiveis no Vestra Challenge. O ticker segue o
 * formato do Yahoo Finance (codigo + ponto + sufixo da bolsa, ex: 7203.T).
 * O preco e convertido pra reais dentro do banco (garantir_cotacao_global),
 * na cotacao do dia, entao o ranking compara tudo na mesma moeda.
 *
 * Esta e a fonte unica das bolsas aceitas. A lista de sufixos e de moedas
 * tambem existe em supabase/migracoes/011_mercados_globais.sql; ao
 * acrescentar um pais, altere os dois.
 */
export type AtivoGlobal = { ticker: string; nome: string };

/** Resultado da busca em /api/acoes-globais. */
export type AtivoBuscado = {
  ticker: string;
  nome: string;
  bolsa: string;
  pais: string;
  moeda: string;
};

export type PaisGlobal = {
  id: string;
  pais: string;
  moeda: string;
  /** Sufixos do Yahoo (sem o ponto) das bolsas do pais. */
  sufixos: string[];
  bolsa: string;
  /** Alguns nomes conhecidos pra quem ainda nao sabe o que procurar. */
  destaques: AtivoGlobal[];
};

export const PAISES_GLOBAIS: PaisGlobal[] = [
  {
    id: "jp", pais: "Japão", moeda: "JPY", sufixos: ["T"], bolsa: "Tóquio",
    destaques: [
      { ticker: "7203.T", nome: "Toyota" },
      { ticker: "6758.T", nome: "Sony" },
      { ticker: "7974.T", nome: "Nintendo" },
      { ticker: "9984.T", nome: "SoftBank Group" },
    ],
  },
  {
    id: "cn", pais: "China", moeda: "CNY", sufixos: ["SS", "SZ"], bolsa: "Xangai e Shenzhen",
    destaques: [
      { ticker: "600519.SS", nome: "Kweichow Moutai" },
      { ticker: "601318.SS", nome: "Ping An Seguros" },
      { ticker: "300750.SZ", nome: "CATL (baterias)" },
      { ticker: "000858.SZ", nome: "Wuliangye" },
    ],
  },
  {
    id: "hk", pais: "Hong Kong", moeda: "HKD", sufixos: ["HK"], bolsa: "Hong Kong",
    destaques: [
      { ticker: "0700.HK", nome: "Tencent" },
      { ticker: "9988.HK", nome: "Alibaba" },
      { ticker: "1211.HK", nome: "BYD" },
      { ticker: "1810.HK", nome: "Xiaomi" },
    ],
  },
  {
    id: "kr", pais: "Coreia do Sul", moeda: "KRW", sufixos: ["KS", "KQ"], bolsa: "Seul",
    destaques: [
      { ticker: "005930.KS", nome: "Samsung Electronics" },
      { ticker: "000660.KS", nome: "SK Hynix" },
    ],
  },
  {
    id: "in", pais: "Índia", moeda: "INR", sufixos: ["NS", "BO"], bolsa: "NSE e BSE",
    destaques: [
      { ticker: "RELIANCE.NS", nome: "Reliance Industries" },
      { ticker: "TCS.NS", nome: "Tata Consultancy" },
      { ticker: "INFY.NS", nome: "Infosys" },
    ],
  },
  {
    id: "sg", pais: "Singapura", moeda: "SGD", sufixos: ["SI"], bolsa: "Singapura",
    destaques: [{ ticker: "D05.SI", nome: "DBS" }],
  },
  {
    id: "my", pais: "Malásia", moeda: "MYR", sufixos: ["KL"], bolsa: "Kuala Lumpur",
    destaques: [{ ticker: "1155.KL", nome: "Maybank" }],
  },
  {
    id: "th", pais: "Tailândia", moeda: "THB", sufixos: ["BK"], bolsa: "Bangkok",
    destaques: [{ ticker: "PTT.BK", nome: "PTT" }],
  },
  {
    id: "id", pais: "Indonésia", moeda: "IDR", sufixos: ["JK"], bolsa: "Jacarta",
    destaques: [{ ticker: "BBCA.JK", nome: "Bank Central Asia" }],
  },
  {
    id: "gb", pais: "Reino Unido", moeda: "GBP", sufixos: ["L"], bolsa: "Londres",
    destaques: [
      { ticker: "AZN.L", nome: "AstraZeneca" },
      { ticker: "SHEL.L", nome: "Shell" },
      { ticker: "HSBA.L", nome: "HSBC" },
    ],
  },
  {
    id: "de", pais: "Alemanha", moeda: "EUR", sufixos: ["DE"], bolsa: "Frankfurt",
    destaques: [
      { ticker: "SAP.DE", nome: "SAP" },
      { ticker: "SIE.DE", nome: "Siemens" },
      { ticker: "VOW3.DE", nome: "Volkswagen" },
    ],
  },
  {
    id: "fr", pais: "França", moeda: "EUR", sufixos: ["PA"], bolsa: "Paris",
    destaques: [
      { ticker: "MC.PA", nome: "LVMH" },
      { ticker: "OR.PA", nome: "L'Oréal" },
      { ticker: "AIR.PA", nome: "Airbus" },
    ],
  },
  {
    id: "es", pais: "Espanha", moeda: "EUR", sufixos: ["MC"], bolsa: "Madri",
    destaques: [
      { ticker: "SAN.MC", nome: "Santander" },
      { ticker: "ITX.MC", nome: "Inditex (Zara)" },
    ],
  },
  {
    id: "it", pais: "Itália", moeda: "EUR", sufixos: ["MI"], bolsa: "Milão",
    destaques: [{ ticker: "ENEL.MI", nome: "Enel" }],
  },
  {
    id: "nl", pais: "Países Baixos", moeda: "EUR", sufixos: ["AS"], bolsa: "Amsterdã",
    destaques: [{ ticker: "ASML.AS", nome: "ASML" }],
  },
  { id: "be", pais: "Bélgica", moeda: "EUR", sufixos: ["BR"], bolsa: "Bruxelas", destaques: [] },
  { id: "pt", pais: "Portugal", moeda: "EUR", sufixos: ["LS"], bolsa: "Lisboa", destaques: [] },
  { id: "at", pais: "Áustria", moeda: "EUR", sufixos: ["VI"], bolsa: "Viena", destaques: [] },
  { id: "fi", pais: "Finlândia", moeda: "EUR", sufixos: ["HE"], bolsa: "Helsinque", destaques: [] },
  { id: "ie", pais: "Irlanda", moeda: "EUR", sufixos: ["IR"], bolsa: "Dublin", destaques: [] },
  {
    id: "ch", pais: "Suíça", moeda: "CHF", sufixos: ["SW"], bolsa: "Zurique",
    destaques: [
      { ticker: "NESN.SW", nome: "Nestlé" },
      { ticker: "NOVN.SW", nome: "Novartis" },
    ],
  },
  { id: "se", pais: "Suécia", moeda: "SEK", sufixos: ["ST"], bolsa: "Estocolmo", destaques: [] },
  { id: "no", pais: "Noruega", moeda: "NOK", sufixos: ["OL"], bolsa: "Oslo", destaques: [] },
  {
    id: "dk", pais: "Dinamarca", moeda: "DKK", sufixos: ["CO"], bolsa: "Copenhague",
    destaques: [{ ticker: "NOVO-B.CO", nome: "Novo Nordisk" }],
  },
  { id: "pl", pais: "Polônia", moeda: "PLN", sufixos: ["WA"], bolsa: "Varsóvia", destaques: [] },
  { id: "cz", pais: "Tchéquia", moeda: "CZK", sufixos: ["PR"], bolsa: "Praga", destaques: [] },
  { id: "tr", pais: "Turquia", moeda: "TRY", sufixos: ["IS"], bolsa: "Istambul", destaques: [] },
  {
    id: "ca", pais: "Canadá", moeda: "CAD", sufixos: ["TO", "V"], bolsa: "Toronto",
    destaques: [
      { ticker: "SHOP.TO", nome: "Shopify" },
      { ticker: "RY.TO", nome: "Royal Bank of Canada" },
    ],
  },
  {
    id: "au", pais: "Austrália", moeda: "AUD", sufixos: ["AX"], bolsa: "Sydney",
    destaques: [
      { ticker: "BHP.AX", nome: "BHP" },
      { ticker: "CBA.AX", nome: "Commonwealth Bank" },
    ],
  },
  { id: "nz", pais: "Nova Zelândia", moeda: "NZD", sufixos: ["NZ"], bolsa: "Wellington", destaques: [] },
  {
    id: "mx", pais: "México", moeda: "MXN", sufixos: ["MX"], bolsa: "Cidade do México",
    destaques: [{ ticker: "WALMEX.MX", nome: "Walmart de México" }],
  },
  {
    id: "za", pais: "África do Sul", moeda: "ZAR", sufixos: ["JO"], bolsa: "Joanesburgo",
    destaques: [{ ticker: "NPN.JO", nome: "Naspers" }],
  },
  { id: "il", pais: "Israel", moeda: "ILS", sufixos: ["TA"], bolsa: "Tel Aviv", destaques: [] },
];

export const SUFIXOS_GLOBAIS: string[] = PAISES_GLOBAIS.flatMap((p) => p.sufixos);

/** Ticker de outra bolsa: codigo (letras, numeros, & e -) + ponto + sufixo conhecido. */
const REGEX_GLOBAL = new RegExp(`^[A-Z0-9&-]{1,14}\\.(${SUFIXOS_GLOBAIS.join("|")})$`);

export function ehTickerGlobal(ticker: string): boolean {
  return REGEX_GLOBAL.test(ticker.trim().toUpperCase());
}

export function paisDoSufixo(sufixo: string): PaisGlobal | undefined {
  return PAISES_GLOBAIS.find((p) => p.sufixos.includes(sufixo));
}
