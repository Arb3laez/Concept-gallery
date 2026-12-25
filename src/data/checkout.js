/**
 * Checkout: opciones de envío y pago, y validación de los datos del cliente.
 * Lo usan el navegador (formulario) y el servidor (que vuelve a validar todo:
 * nunca confía en lo que manda el cliente).
 *
 * Los datos de la tarjeta NO pasan por aquí: el pago se completa en Bold.
 */

export const DEPARTMENTS = [
  'Amazonas', 'Antioquia', 'Arauca', 'Atlántico', 'Bogotá D.C.', 'Bolívar', 'Boyacá', 'Caldas',
  'Caquetá', 'Casanare', 'Cauca', 'Cesar', 'Chocó', 'Córdoba', 'Cundinamarca', 'Guainía',
  'Guaviare', 'Huila', 'La Guajira', 'Magdalena', 'Meta', 'Nariño', 'Norte de Santander',
  'Putumayo', 'Quindío', 'Risaralda', 'San Andrés y Providencia', 'Santander', 'Sucre', 'Tolima',
  'Valle del Cauca', 'Vaupés', 'Vichada',
];

/**
 * priceCop: null = el costo se coordina después del pago (no se suma al total).
 * Para cobrar el envío en Bold, pon aquí el valor en pesos.
 */
export const SHIPPING_OPTIONS = [
  {
    id: 'nacional',
    label: 'Envío nacional',
    note: 'Transportadora a todo Colombia. El costo se coordina después del pago.',
    priceCop: null,
    needsAddress: true,
  },
  {
    id: 'recoger',
    label: 'Recoger en Montería',
    note: 'Casa Sofán · Calle 67 # 3-80, El Recreo. Te avisamos cuando esté lista.',
    priceCop: 0,
    needsAddress: false,
  },
];

/** id → método de Bold (payment_methods del link de pago). */
export const PAYMENT_OPTIONS = [
  { id: 'CREDIT_CARD', label: 'Tarjeta crédito o débito', note: 'Visa, Mastercard, Amex, Diners' },
  { id: 'PSE', label: 'PSE', note: 'Débito desde tu cuenta bancaria' },
  { id: 'BOTON_BANCOLOMBIA', label: 'Botón Bancolombia', note: 'Paga desde la app Bancolombia' },
  { id: 'NEQUI', label: 'Nequi', note: 'Aprueba el pago en tu celular' },
];

export const shippingFor = (id) => SHIPPING_OPTIONS.find((option) => option.id === id) ?? null;

const clean = (value, max = 120) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Valida y normaliza el pedido del formulario.
 * Devuelve { ok, data, errors } — errors es { campo: mensaje }.
 */
export function validateCheckout(input = {}) {
  const customer = input.customer ?? {};
  const errors = {};

  const shipping = shippingFor(input.shipping);
  if (!shipping) errors.shipping = 'Elige un método de envío.';

  const payment = PAYMENT_OPTIONS.find((option) => option.id === input.payment);
  if (!payment) errors.payment = 'Elige un método de pago.';

  const data = {
    email: clean(customer.email, 120).toLowerCase(),
    firstName: clean(customer.firstName, 60),
    lastName: clean(customer.lastName, 60),
    document: clean(customer.document, 20).replace(/[^\dA-Za-z]/g, ''),
    phone: clean(customer.phone, 20).replace(/[^\d+]/g, ''),
    address: clean(customer.address, 120),
    address2: clean(customer.address2, 80),
    city: clean(customer.city, 60),
    department: clean(customer.department, 40),
    postalCode: clean(customer.postalCode, 10).replace(/\D/g, ''),
    notes: clean(customer.notes, 240),
    newsletter: customer.newsletter === true,
  };

  if (!EMAIL.test(data.email)) errors.email = 'Escribe un correo válido.';
  if (data.firstName.length < 2) errors.firstName = 'Escribe tu nombre.';
  if (data.lastName.length < 2) errors.lastName = 'Escribe tus apellidos.';
  if (!/^\+?\d{7,15}$/.test(data.phone)) errors.phone = 'Escribe un celular válido.';
  if (data.document && !/^[\dA-Za-z]{5,15}$/.test(data.document)) errors.document = 'Revisa el documento.';

  if (shipping?.needsAddress) {
    if (data.address.length < 5) errors.address = 'Escribe la dirección de entrega.';
    if (data.city.length < 2) errors.city = 'Escribe la ciudad.';
    if (!DEPARTMENTS.includes(data.department)) errors.department = 'Elige el departamento.';
  } else {
    // sin envío no se guarda una dirección que no hace falta
    data.address = '';
    data.address2 = '';
    data.city = '';
    data.department = '';
    data.postalCode = '';
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    data,
    shipping,
    payment,
  };
}
