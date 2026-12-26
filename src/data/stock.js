/**
 * Disponibilidad por talla de las prendas en venta.
 * GENERADO por scripts/inventario.mjs desde «Inventario Concept Gallery - con fotos.xlsx» el 2026-12-25.
 * No lo edites a mano: actualiza el Excel y corre `npm run inventario`.
 *
 * Unidades por talla, con tope de 5 (más de 5 se publica como 5).
 * 0 = agotada: se tacha y no se puede comprar. No se pueden pedir más
 * unidades de las que hay. Una prenda que no está aquí se vende sin límite.
 */
export const STOCK = {
  vida: { S: 0, M: 1, L: 0 },
  'vida-mujer': { S: 2, M: 0, L: 0 },
  amor: { S: 1, M: 1, L: 0 },
  alma: { S: 3, M: 2, L: 3 },
  paz: { S: 2, M: 4, L: 2 },
  'paz-mujer': { S: 5, M: 5, L: 0 },
  'basica-negra': { S: 1, M: 3, L: 2 },
  'basica-blanca': { S: 1, M: 0, L: 1 },
};
