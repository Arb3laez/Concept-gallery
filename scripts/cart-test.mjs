import * as cart from '../src/cart.js';

let failures = 0;
const check = (name, condition, detail = '') => {
  if (condition) {
    console.log(`✓ ${name}`);
  } else {
    failures += 1;
    console.log(`✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
};

cart.clear();
check('carrito vacío al inicio', cart.isEmpty() && cart.count() === 0);

const first = cart.add({ slug: 'amor', size: 'M', qty: 1 });
check('añade una línea', first.ok && first.reason === 'added' && cart.count() === 1);

const again = cart.add({ slug: 'amor', size: 'M', qty: 1 });
check('fusiona misma pieza y talla', again.reason === 'updated' && cart.getItems().length === 1 && cart.count() === 2);

cart.add({ slug: 'amor', size: 'L', qty: 1 });
check('separa por talla', cart.getItems().length === 2);

cart.setQty('amor', 'M', 99);
check('tope de 5 unidades', cart.getItems().find((item) => item.size === 'M').qty === 5);

cart.setQty('amor', 'M', 0);
check('cantidad 0 elimina la línea', cart.getItems().length === 1);

cart.remove('amor', 'L');
check('elimina la línea', cart.isEmpty());

/* límites */
for (let index = 0; index < 12; index += 1) {
  cart.add({ slug: `pieza-${index}`, size: 'M', qty: 1 });
}
check('máximo 8 líneas distintas', cart.getItems().length === 8, String(cart.getItems().length));

cart.clear();
cart.add({ slug: 'amor', size: 'M', qty: 2 });
cart.add({ slug: 'paz', size: 'L', qty: 1 });

const sinPrecios = cart.totals(() => ({ priceCop: null }));
check('detecta piezas sin precio', sinPrecios.missing === 2 && sinPrecios.allPriced === false);

const conPrecios = cart.totals((slug) => ({ priceCop: slug === 'amor' ? 100000 : 50000 }));
check('suma el total', conPrecios.amount === 250000, String(conPrecios.amount));
check('todo con precio', conPrecios.allPriced === true);

const mixto = cart.totals((slug) => ({ priceCop: slug === 'amor' ? 100000 : null }));
check('mezcla precios y faltantes', mixto.amount === 200000 && mixto.missing === 1);

cart.clear();
check('vaciar deja 0', cart.isEmpty() && cart.count() === 0);

// tope por inventario: vida M tiene 1 unidad, vida S ninguna
cart.setLimit((slug, size) => (slug === 'vida' ? { S: 0, M: 1, L: 3 }[size] : Infinity));
const una = cart.add({ slug: 'vida', size: 'M' });
const otra = cart.add({ slug: 'vida', size: 'M' });
check('no pasa de las unidades disponibles', una.ok && !otra.ok && otra.reason === 'max' && cart.count() === 1);
cart.setQty('vida', 'M', 5);
check('setQty respeta el inventario', cart.getItems()[0].qty === 1);
check('maxQty combina inventario y carrito', cart.maxQty('vida', 'M') === 1 && cart.maxQty('vida', 'L') === 3 && cart.maxQty('amor', 'M') === 5);
check('talla sin unidades no se añade', cart.add({ slug: 'vida', size: 'S' }).reason === 'sold_out');
cart.add({ slug: 'vida', size: 'L', qty: 3 });
cart.setLimit((slug, size) => (slug === 'vida' && size === 'L' ? 2 : Infinity));
check('recorta si baja el inventario', cart.getItems().find((item) => item.size === 'L').qty === 2);
cart.setLimit(null);
cart.clear();

console.log(failures === 0 ? '\nCarrito OK' : `\n${failures} fallos en el carrito`);
process.exit(failures === 0 ? 0 : 1);
