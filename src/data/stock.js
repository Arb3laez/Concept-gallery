/**
 * Disponibilidad por talla de las prendas en venta.
 * GENERADO por scripts/inventario.mjs desde «Inventario Concept Gallery - con fotos.xlsx» el 2026-12-26.
 * No lo edites a mano: actualiza el Excel y corre `npm run inventario`.
 *
 * true = hay unidades; false = agotada (se tacha y no se puede comprar).
 * Una prenda que no está aquí se vende sin límite. No se publican cantidades.
 */
export const STOCK = {
  vida: { S: false, M: true, L: false },
  'vida-mujer': { S: true, M: false, L: false },
  amor: { S: true, M: true, L: false },
  alma: { S: true, M: true, L: true },
  paz: { S: true, M: true, L: true },
  'paz-mujer': { S: true, M: true, L: false },
  'basica-negra': { S: true, M: true, L: true },
  'basica-blanca': { S: true, M: false, L: true },
};
