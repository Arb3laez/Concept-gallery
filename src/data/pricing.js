/**
 * Precios y links de pago de Bold.
 *
 * Precio confirmado: $170.000 COP por camisa.
 * Se cambia en UN solo lugar: BASE_PRICE_COP aplica a todas las camisas.
 * Si alguna pieza va distinta, sobrescribe su `priceCop` en el mapa.
 *
 * Dos formas de cobrar:
 *
 * 1. boldLink: link de pago creado a mano en el panel de Bold. Funciona sin
 *    backend ni llaves.
 *
 * 2. priceCop + BOLD_API_KEY: el servidor crea un link por venta vía API,
 *    con la talla y la cantidad en la referencia.
 */

export const BASE_PRICE_COP = 170000;

export const PRICING = {
  amor: { priceCop: BASE_PRICE_COP, boldLink: null },
  vida: { priceCop: BASE_PRICE_COP, boldLink: null },
  'vida-mujer': { priceCop: BASE_PRICE_COP, boldLink: null },
  alma: { priceCop: BASE_PRICE_COP, boldLink: null },
  paz: { priceCop: BASE_PRICE_COP, boldLink: null },
  'paz-mujer': { priceCop: BASE_PRICE_COP, boldLink: null },
  'basica-negra': { priceCop: BASE_PRICE_COP, boldLink: null },
  'basica-blanca': { priceCop: BASE_PRICE_COP, boldLink: null },
};

export const pricingFor = (slug) => PRICING[slug] ?? { priceCop: null, boldLink: null };

export const hasAnyPrice = () => Object.values(PRICING).some((entry) => entry.priceCop);

export const formatCop = (value) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  })
    .format(value)
    .replace(/\u00a0/g, '');
