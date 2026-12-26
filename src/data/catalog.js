/**
 * Concept Gallery — catálogo quemado a propósito.
 * Toda la información sale del catálogo de producción y de las correcciones
 * del cliente (PDF «Correcciones Website»): una colección, cada prenda es un
 * concepto, nombres y descripciones actualizados.
 */

import { INSTAGRAM_POSTS } from './instagram.js';
import { STOCK } from './stock.js';

const photo = (ref, file, alt) => ({ ref, src: `/catalog/${file}`, alt });

/**
 * Run de tallas de las camisas. Para una prenda concreta puedes sobrescribirlo
 * añadiendo `sizes: ['S', 'M']` a su objeto dentro de PIECES.
 * Sin XL, por indicación del cliente.
 */
export const SIZE_RUN = ['S', 'M', 'L'];

export const sizesFor = (piece) => piece.sizes ?? SIZE_RUN;

/** Tope de unidades que se publican y que se pueden pedir de una talla. */
export const MAX_UNITS_SHOWN = 5;

/**
 * Unidades disponibles de una talla según el inventario (src/data/stock.js,
 * que genera `npm run inventario` desde el Excel). Infinity = sin datos (se
 * vende sin límite de inventario, solo con el del carrito).
 */
export const unitsFor = (piece, size, stock = STOCK) => {
  const sizes = stock[piece.slug];
  if (!sizes) return (piece.soldOut ?? []).includes(size) ? 0 : Infinity;
  const value = sizes[size];
  if (typeof value === 'number') return Math.max(0, Math.floor(value));
  return value ? Infinity : 0;
};

/** Tallas agotadas de una prenda. */
export const soldOutFor = (piece, stock = STOCK) => sizesFor(piece).filter((size) => unitsFor(piece, size, stock) <= 0);

/** true si la prenda tiene al menos una talla disponible. */
export const hasStock = (piece, stock = STOCK) => soldOutFor(piece, stock).length < sizesFor(piece).length;

export const PHOTOS = [
  photo('TRANS/01', 'trans-01.jpg', 'Rack con la colección completa y dos modelos entre ramas secas.'),
  photo('AMOR/01', 'amor-01.jpg', 'Camiseta blanca Concept Gallery con estampado rojo, colgada entre ramas.'),
  photo('AMOR/02', 'amor-02.jpg', 'Pareja con camisetas Amor: frente ‘LOV3 IM YOURS’ y espalda con el gráfico completo.'),
  photo('AMOR/03', 'amor-03.jpg', 'Espalda de la camiseta blanca con ‘LOV3’ en rojo.'),
  photo('AMOR/04', 'amor-04.jpg', 'Modelo sosteniendo en alto la camiseta Amor para mostrar el estampado trasero.'),
  photo('AMOR/05', 'amor-05.jpg', 'Modelo de espaldas con la camiseta Amor en la mano.'),
  photo('VIDA/01', 'vida-01.jpg', 'Dos modelos con camisetas blancas de la colección.'),
  photo('VIDA/02', 'vida-02.jpg', 'Espalda con ‘Long Walks Take Time’, montañas y ‘CONCEPT GALLERY’.'),
  photo('VIDA/03', 'vida-03.jpg', 'Frente de la camiseta Vida con el gráfico de montañas.'),
  photo('VIDA/04', 'vida-04.jpg', 'Detalle de la espalda de la camiseta Vida entre ramas.'),
  photo('VIDA/05', 'vida-05.jpg', 'Espalda con ‘CONCEPT GALLERY’ estampado en negro.'),
  photo('VIDA/06', 'vida-06.jpg', 'Modelo con los brazos tras la cabeza mostrando la camiseta Vida.'),
  photo('VIDA/07', 'vida-07.jpg', 'Detalle del pecho: ‘Not For Resale’ en script.'),
  photo('VIDA/08', 'vida-08.jpg', 'Detalle del pecho: logo intervenido en graffiti.'),
  photo('VIDA/09', 'vida-09.jpg', 'Modelo de frente con la camiseta Vida completa.'),
  photo('PAZ/01', 'paz-01.jpg', 'Estrella roja dibujada a mano sobre la camiseta amarilla.'),
  photo('PAZ/02', 'paz-02.jpg', 'Modelo con la camiseta amarilla Paz, brazos en alto.'),
  photo('PAZ/03', 'paz-03.jpg', 'Modelo de cuerpo completo con la camiseta Paz y pantalón cargo.'),
  photo('PAZ/04', 'paz-04.jpg', 'Camiseta Paz en primer plano con una camiseta Vida desenfocada.'),
  photo('404/01', '404-01.jpg', 'Modelo de cuerpo completo con la camiseta negra Básica Negra y short negro.'),
  photo('404/02', '404-02.jpg', 'Modelo sentado con la camiseta Básica Negra.'),
  photo('404/03', '404-03.jpg', 'Modelo sentado e inclinado hacia delante con la camiseta Básica Negra.'),
  photo('404/04', '404-04.jpg', 'Retrato cercano con la camiseta negra Básica Negra.'),
  photo('404/VIDEO', '404-video.jpg', 'Fotograma del vídeo de la Básica Negra.'),
  photo('CLIMAX/01', 'climax-01.jpg', 'Modelo de espaldas caminando con la camiseta Alma.'),
  photo('TRANS/02', 'trans-02.jpg', 'Camiseta blanca con ‘CLIMAX’ en graffiti azul y el texto de la colección.'),
  photo('TRANS-VIDA/01', 'trans-vida-01.jpg', 'Transición a Vida: figura en movimiento con desenfoque.'),
  photo('TRANS-VIDA/02', 'trans-vida-02.jpg', 'Transición a Vida: modelo caminando entre ramas.'),
  photo('TRANS-VIDA/03', 'trans-vida-03.jpg', 'Transición a Vida: silueta desenfocada con camiseta blanca.'),
  photo('TRANS-404/01', 'trans-404-01.jpg', 'Transición a la Básica Negra: movimiento y desenfoque sobre camiseta negra.'),
  photo('TRANS-404/02', 'trans-404-02.jpg', 'Transición a la Básica Negra: modelo con el rostro desenfocado.'),
  photo('TRANS-404/03', 'trans-404-03.jpg', 'Transición a la Básica Negra: brazos en movimiento sobre fondo gris.'),
];

// Versiones hombre y mujer: fotos de la colección Climax fuera de /catalog.
// Las PAZ/0x de /catalog son de la Paz corta, así que van con Paz Mujer.
PHOTOS.push(
  { ref: 'VIDA-MUJER/01', src: '/collections/catalog/climax-W001.jpg', alt: 'Modelo con la camiseta corta Vida Mujer.' },
  { ref: 'VIDA-MUJER/02', src: '/collections/instagram/climax-29-12-2025-04.jpg', alt: 'Detalle del estampado de montañas de Vida Mujer.' },
  { ref: 'PAZ-HOMBRE/01', src: '/collections/catalog/climax-002.jpg', alt: 'Modelo de espaldas con la camiseta Paz: dos estrellas rojas y PEAC3.' },
  { ref: 'PAZ-HOMBRE/02', src: '/collections/instagram/climax-20-12-2025-02.jpg', alt: 'Polaroid con la camiseta Paz amarilla y PEAC3 escrito a mano.' },
  { ref: 'PAZ-MUJER/01', src: '/collections/catalog/climax-W002.jpg', alt: 'Modelo con la camiseta corta Paz Mujer.' },
);

export const photoByRef = Object.fromEntries(PHOTOS.map((p) => [p.ref, p]));

export const photosFor = (refs) => refs.map((ref) => photoByRef[ref]).filter(Boolean);

/**
 * La colección. «Climax» es el paraguas: cuatro conceptos, un propósito.
 * Cada prenda de los conceptos trae su texto en `description`.
 */
export const COLLECTION = {
  name: 'Climax',
  tagline: 'Four concepts, one purpose',
  description:
    'La vida nos permite existir, el amor nos permite conectar, el alma nos permite reconocernos y la paz nos permite encontrar equilibrio. Cuatro formas de expresión que, juntas, representan la búsqueda de nuestra plenitud.',
};

export const PIECES = [
  {
    slug: 'vida',
    name: 'Vida',
    product: { front: '/products/vida-frente.jpg', back: '/products/vida-espalda.jpg' },
    concept: 'The art of existing',
    colorway: 'Blanco / Montañas',
    description:
      'La vida es un movimiento constante de experiencias, cambios y descubrimientos que construyen nuestra identidad. Es la libertad de existir y encontrar en cada instante una nueva forma de expresión. Vestir la vida es llevar consigo la esencia de aquello que nos transforma y nos permite sentirnos vivos.',
    details: [
      { label: 'Corte', value: 'Oversize, cuello redondo y manga corta.' },
      { label: 'Estampado', value: 'Montañas al frente y composición de gran formato en la espalda.' },
      { label: 'Edición', value: 'Primera edición — 2026.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['VIDA/02', 'VIDA/01', 'VIDA/03', 'VIDA/04', 'VIDA/06', 'VIDA/09'],
  },
  {
    slug: 'vida-mujer',
    name: 'Vida Mujer',
    product: { front: '/products/vida-mujer-frente.jpg', back: '/products/vida-mujer-espalda.jpg' },
    concept: 'The art of existing',
    colorway: 'Blanco / Montañas',
    description:
      'La versión corta de Vida. La vida es un movimiento constante de experiencias, cambios y descubrimientos que construyen nuestra identidad. Vestir la vida es llevar consigo la esencia de aquello que nos transforma y nos permite sentirnos vivos.',
    details: [
      { label: 'Corte', value: 'Crop, hombro caído y manga corta.' },
      { label: 'Estampado', value: 'Montañas al frente y Long Walks Take Time de gran formato en la espalda.' },
      { label: 'Edición', value: 'Primera edición — 2026.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['VIDA-MUJER/01', 'VIDA-MUJER/02'],
  },
  {
    slug: 'amor',
    name: 'Amor',
    product: { front: '/products/amor-frente.jpg', back: '/products/amor-espalda.jpg' },
    concept: 'The art of connection',
    colorway: 'Blanco / Estampado rojo',
    description:
      'El amor es la fuerza invisible que nos conecta con aquello que nos rodea. Se encuentra en las emociones, los vínculos y las experiencias que compartimos. Vestir el amor es expresar aquello que sentimos sin necesidad de palabras, convirtiendo nuestra apariencia en una extensión de nuestras emociones.',
    details: [
      { label: 'Corte', value: 'Oversize, hombro caído y caída larga.' },
      { label: 'Estampado', value: 'Gráfico rojo en el pecho y composición completa en la espalda.' },
      { label: 'Edición', value: 'Primera edición — 2026. Serie corta.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['AMOR/02', 'AMOR/01', 'AMOR/03', 'AMOR/04', 'AMOR/05'],
  },
  {
    slug: 'alma',
    name: 'Alma',
    product: { front: '/products/alma-frente.jpg', back: '/products/alma-espalda.jpg' },
    concept: 'The art of being',
    colorway: 'Blanco / Estampado azul oscuro',
    description:
      'El alma representa aquello que somos más allá de lo visible. Es nuestra esencia, identidad y autenticidad. Vestir el alma es permitir que lo exterior sea un reflejo de nuestro mundo interior, entendiendo que la verdadera expresión nace de aquello que nos hace únicos.',
    details: [
      { label: 'Corte', value: 'Oversize, hombro caído y manga amplia.' },
      { label: 'Estampado', value: 'Frente con CLIMAX en graffiti y el texto de la colección; espalda con CLIMAX entre una estrella y un átomo.' },
      { label: 'Edición', value: 'Primera edición — 2026.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['TRANS/02', 'CLIMAX/01'],
  },
  {
    slug: 'paz',
    name: 'Paz',
    product: { front: '/products/paz-frente.jpg', back: '/products/paz-espalda.jpg' },
    concept: 'The art of feeling',
    colorway: 'Amarillo / Estrella roja',
    description:
      'La paz es encontrar equilibrio dentro de nosotros mismos y armonía con aquello que nos rodea. Es la libertad de ser sin necesidad de demostrar, aparentar o buscar aprobación. Vestir la paz es sentirnos cómodos con nuestra propia identidad y encontrar plenitud en quienes somos.',
    details: [
      { label: 'Corte', value: 'Oversize, hombro caído y manga corta.' },
      { label: 'Estampado', value: 'Estrella roja dibujada a mano con PEAC3 sobre el pecho.' },
      { label: 'Edición', value: 'Primera edición — 2026.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['PAZ-HOMBRE/01', 'PAZ-HOMBRE/02'],
  },
  {
    slug: 'paz-mujer',
    name: 'Paz Mujer',
    product: { front: '/products/paz-mujer-frente.jpg', back: '/products/paz-mujer-espalda.jpg' },
    concept: 'The art of feeling',
    colorway: 'Amarillo / Estrella roja',
    description:
      'La versión corta de Paz. La paz es encontrar equilibrio dentro de nosotros mismos y armonía con aquello que nos rodea. Vestir la paz es sentirnos cómodos con nuestra propia identidad y encontrar plenitud en quienes somos.',
    details: [
      { label: 'Corte', value: 'Crop y oversize, con caída recta.' },
      { label: 'Estampado', value: 'Estrella roja dibujada a mano con PEAC3 sobre el pecho.' },
      { label: 'Edición', value: 'Primera edición — 2026.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['PAZ/02', 'PAZ-MUJER/01', 'PAZ/01', 'PAZ/03', 'PAZ/04'],
  },
  {
    slug: 'basica-negra',
    name: 'Básica Negra',
    product: { front: '/products/basica-negra-frente.jpg', back: '/products/basica-negra-espalda.jpg' },
    concept: null,
    colorway: 'Negro / Estampado blanco',
    description:
      'Camiseta negra con el logo intervenido en graffiti y ‘Not For Resale’ en el frente. Se muestra con short negro con cierres dorados.',
    details: [
      { label: 'Corte', value: 'Oversize, caída recta.' },
      { label: 'Estampado', value: 'Logo intervenido y ‘Not For Resale’ en blanco.' },
      { label: 'Edición', value: 'Primera edición — 2026. Incluye vídeo de campaña.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['404/02', '404/01', '404/03', '404/04', '404/VIDEO'],
  },
  {
    slug: 'basica-blanca',
    name: 'Básica Blanca',
    product: { front: '/products/basica-blanca-frente.jpg', back: '/products/basica-blanca-espalda.jpg' },
    concept: null,
    colorway: 'Blanco / Estampado negro',
    description:
      'Camiseta blanca con el logo intervenido en graffiti y ‘Not For Resale’ en el frente. La espalda lleva CONCEPT GALLERY en negro.',
    details: [
      { label: 'Corte', value: 'Oversize, hombro caído.' },
      { label: 'Estampado', value: 'Logo en graffiti al pecho; espalda limpia con wordmark en negro.' },
      { label: 'Edición', value: 'Primera edición — 2026.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['VIDA/09', 'VIDA/08', 'VIDA/07', 'VIDA/05'],
  },
];

/**
 * Piezas de colecciones pasadas: tienen ficha (samples, fotos y zoom) como las
 * de Climax, pero no se venden. No entran en la tienda, el inicio ni el archivo.
 * `gallery` son sus fotos con modelo, fuera de /catalog.
 */
const archivePiece = (collection, slug, name, colorway, description, print, front, back, gallery) => ({
  slug,
  name,
  archive: true,
  collection,
  concept: null,
  colorway,
  product: { front, back },
  description,
  details: [
    { label: 'Corte', value: 'Oversize, hombro caído y manga corta.' },
    { label: 'Estampado', value: print },
    { label: 'Disponibilidad', value: 'Pieza de archivo. Sin reposición.' },
  ],
  gallery: gallery.map(([src, alt]) => ({ src, alt })),
});

const VARIETY_TEXT = 'Pieza de Variety (2024), la colección con la que empezó Concept Gallery.';
const PS_TEXT = 'Pieza de Private Show (2024), la colección inspirada en nuestro primer show privado: house old school e intimidad de los encuentros caseros.';

export const ARCHIVE_PIECES = [
  archivePiece('private-show', 'private-show-dice', 'Dice White Tee', 'Blanco / Amarillo y verde', PS_TEXT,
    'Concept Gallery en amarillo al pecho; espalda con Private Show, flor y dados.',
    '/collections/samples/private-show-001-frente.jpg', '/collections/samples/private-show-001-espalda.jpg', [
      ['/collections/catalog/private-show-001.jpg', 'Modelo de espaldas con la Dice White Tee.'],
      ['/collections/instagram/private-show-08-12-2024-03.jpg', 'Frente de la Dice White Tee.'],
    ]),
  archivePiece('private-show', 'private-show-colorful', 'Colorful White Tee', 'Blanco / Azul cielo y amarillo', PS_TEXT,
    'Private Show en letra cursiva azul con flor amarilla y Concept Gallery al frente.',
    '/collections/samples/private-show-002-frente.jpg', '/collections/samples/private-show-002-espalda.jpg', [
      ['/collections/catalog/private-show-002.jpg', 'Modelo con la Colorful White Tee.'],
      ['/collections/instagram/private-show-07-12-2024-04.jpg', 'Modelo sentado con la Colorful White Tee.'],
    ]),
  archivePiece('private-show', 'private-show-advisory', 'Advisory Black Tee', 'Negro / Parche blanco', PS_TEXT,
    'Parche Advisory al pecho; Concept Gallery pequeño en la espalda.',
    '/collections/samples/private-show-003-frente.jpg', '/collections/samples/private-show-003-espalda.jpg', [
      ['/collections/catalog/private-show-003.jpg', 'Modelo con la Advisory Black Tee.'],
      ['/collections/instagram/private-show-07-12-2024-05.jpg', 'Modelo recostada con la Advisory Black Tee.'],
    ]),
  archivePiece('private-show', 'private-show-our-first', 'Our First Private Show Tee', 'Crudo / Azul oscuro', PS_TEXT,
    'Logo pequeño al pecho; espalda con Our First Private Show, This Is Not A Dream, This Is A Reality.',
    '/collections/samples/private-show-004-frente.jpg', '/collections/samples/private-show-004-espalda.jpg', [
      ['/collections/catalog/private-show-004.jpg', 'Modelo de espaldas con la Our First Private Show Tee.'],
      ['/collections/private-show-1.jpg', 'Espalda de la Our First Private Show Tee.'],
    ]),
  archivePiece('private-show', 'private-show-blue', 'Concept Gallery Blue Tee', 'Azul rey / Blanco', PS_TEXT,
    'ConceptGallery y dos símbolos al frente; NotForResale en la espalda.',
    '/collections/samples/private-show-005-frente.jpg', '/collections/samples/private-show-005-espalda.jpg', [
      ['/collections/private-show-2.jpg', 'Modelo con la Concept Gallery Blue Tee.'],
      ['/collections/private-show-3.jpg', 'Pareja de espaldas con la Concept Gallery Blue Tee.'],
    ]),
  archivePiece('love-and-friendship', 'red-heart-tee', 'Red Heart Tee', 'Negro / Rojo y blanco',
    'Pieza de Love N Friendship (2024), la cápsula dedicada al amor y la amistad.',
    'CG con corazón rojo y love and friendship pequeño al pecho; en grande sobre un corazón rojo en la espalda.',
    '/collections/samples/love-and-friendship-001-frente.jpg', '/collections/samples/love-and-friendship-001-espalda.jpg', [
      ['/collections/instagram/love-and-friendship-12-09-2024-03.jpg', 'Modelo de espaldas con la Red Heart Tee.'],
      ['/collections/instagram/love-and-friendship-12-09-2024-02.jpg', 'Modelo de frente con la Red Heart Tee.'],
    ]),
  archivePiece('love-and-friendship', 'cg-blue-tee', 'CG Blue Tee', 'Azul cielo / Blanco',
    'Pieza de Love N Friendship (2024), la cápsula dedicada al amor y la amistad.',
    'CG con corazón al pecho; en grande con Love And Friendship Day 15/09 en la espalda.',
    '/collections/samples/love-and-friendship-002-frente.jpg', '/collections/samples/love-and-friendship-002-espalda.jpg', [
      ['/collections/instagram/love-and-friendship-12-09-2024-05.jpg', 'Modelo mostrando la espalda de la CG Blue Tee.'],
      ['/collections/instagram/love-and-friendship-12-09-2024-06.jpg', 'Detalle del cuello de la CG Blue Tee.'],
    ]),
  archivePiece('variety', 'cpt-purple-tee', 'CPT Purple Tee', 'Morado / Blanco y negro', VARIETY_TEXT,
    'CPT y flor negra con Not For Resale al frente; Concept Gallery Not For Resale con la flor encima en la espalda.',
    '/collections/samples/variety-001-frente.jpg', '/collections/samples/variety-001-espalda.jpg', [
      ['/collections/instagram/variety-30-07-2024-03.jpg', 'Modelo caminando con la CPT Purple Tee.'],
    ]),
  archivePiece('variety', 'archive-sample-tee', 'Archive Sample Tee', 'Blanco / Rojo',
    VARIETY_TEXT,
    'Sample y CG al frente; en la espalda, flor roja, Concept Gallery Archive 2024 Collection y el manifiesto de la colección.',
    '/collections/samples/variety-002-frente.jpg', '/collections/samples/variety-002-espalda.jpg', [
      ['/collections/variety-2.jpg', 'Modelo de espaldas con la Archive Sample Tee.'],
      ['/collections/instagram/variety-30-07-2024-01.jpg', 'Portada de Variety con la Archive Sample Tee.'],
    ]),
  archivePiece('variety', 'not-for-resale-brown-tee', 'Not For Resale Brown Tee', 'Café / Blanco', VARIETY_TEXT,
    'Flor blanca con Not For Resale al frente; Not For Resale, Concept Gallery y Est. 2024 en la espalda.',
    '/collections/samples/variety-003-frente.jpg', '/collections/samples/variety-003-espalda.jpg', [
      ['/collections/variety-3.jpg', 'Modelo sentado con la Not For Resale Brown Tee.'],
      ['/collections/instagram/variety-30-07-2024-02.jpg', 'Modelo de espaldas con la Not For Resale Brown Tee.'],
    ]),
  archivePiece('variety', 'sponsor-here-tee', 'Sponsor Here Tee', 'Crudo / Vinotinto', VARIETY_TEXT,
    'Concept Gallery con florecita, flor vinotinto y Sponsor Here en contorno al frente; Staff Only en la espalda.',
    '/collections/samples/variety-004-frente.jpg', '/collections/samples/variety-004-espalda.jpg', [
      ['/collections/variety-1.jpg', 'Modelo con la Sponsor Here Tee.'],
      ['/collections/instagram/variety-30-07-2024-04.jpg', 'Modelo con la Sponsor Here Tee estirando la mano.'],
    ]),
];

export const getPiece = (slug) =>
  PIECES.find((p) => p.slug === slug) ?? ARCHIVE_PIECES.find((p) => p.slug === slug);

/** A qué pieza pertenece una foto (para los filtros del archivo). */
export const pieceOfPhoto = (ref) => PIECES.find((p) => p.photos.includes(ref))?.slug ?? 'trans';


/**
 * Colecciones de la marca. Las tres primeras vienen del lookbook
 * («Not For Resale.pdf»); la última es la colección vigente de la tienda.
 *
 * Campos de imagen:
 * - poster: tarjeta vertical en /colecciones (si falta, se usa cover).
 * - hero: fotos de la portada de la colección (si falta, images).
 * - video: MP4 corto y sin sonido. Si existe, reemplaza al póster y a la
 *   portada; las fotos quedan como imagen de carga.
 * - heroVideo: { src, poster } clip vertical sin sonido que entra como un
 *   panel más de la portada (al centro en escritorio, solo él en el celular).
 * - items[].image: foto con modelo. items[].sample / sampleBack: la prenda
 *   sola en fondo de estudio (vista «Producto»). Las piezas de la tienda
 *   (items[].piece) toman el sample de su ficha. La espalda no se muestra en
 *   la web (ni en tarjetas ni en fichas); queda solo como dato.
 */
export const COLLECTIONS = [
  {
    slug: 'climax',
    heroVideo: { src: '/collections/videos/climax.mp4', poster: '/collections/videos/climax.jpg' },
    name: 'Climax',
    year: '2026',
    current: true,
    tagline: 'Four concepts, one purpose',
    description:
      'Para acercarnos a nuestro propósito, desarrollamos nuestro concepto más reciente hasta la fecha, construido alrededor de cuatro ideas fundamentales: PAZ, AMOR, VIDA y ALMA.',
    cover: '/collections/climax-1.jpg',
    poster: '/collections/catalog/climax-003.jpg',
    images: ['/collections/climax-1.jpg', '/collections/climax-2.jpg'],
    // portada de la página: tres fotos verticales de ≥830 px de ancho, para
    // que en la franja ancha se reduzcan en vez de estirarse
    hero: ['/collections/catalog/climax-003.jpg', '/collections/catalog/climax-001.jpg', '/collections/climax-2.jpg'],
    items: [
      { code: '001', image: '/collections/catalog/climax-001.jpg', piece: 'amor' },
      { code: '002', image: '/collections/catalog/climax-002.jpg', piece: 'paz' },
      { code: '003', image: '/collections/catalog/climax-003.jpg', piece: 'vida' },
      { code: '004', image: '/collections/catalog/climax-004.jpg', piece: 'alma' },
      { code: '005', image: '/collections/catalog/climax-005.jpg', piece: 'basica-blanca' },
      { code: '006', image: '/collections/catalog/climax-006.jpg', piece: 'basica-negra' },
      { code: 'W001', image: '/collections/catalog/climax-W001.jpg', piece: 'vida-mujer' },
      { code: 'W002', image: '/collections/catalog/climax-W002.jpg', piece: 'paz-mujer' },
    ],
  },
  {
    slug: 'private-show',
    heroVideo: { src: '/collections/videos/private-show.mp4', poster: '/collections/videos/private-show.jpg' },
    name: 'Private Show',
    year: '2024',
    description:
      'Continuamos nuestro recorrido con una nueva colección inspirada en nuestro primer show privado, una experiencia marcada por la esencia del house old school y la intimidad de los encuentros caseros. Un evento de acceso exclusivo, en el que nos reservamos el derecho de admisión y abrimos una pequeña ventana hacia lo que estaba por venir para el futuro de Concept Gallery.',
    cover: '/collections/private-show-1.jpg',
    images: [
      '/collections/private-show-1.jpg',
      '/collections/private-show-2.jpg',
      '/collections/private-show-3.jpg',
    ],
    hero: ['/collections/private-show-1.jpg', '/collections/private-show-2.jpg', '/collections/private-show-3.jpg'],
    items: [
      { code: '001', image: '/collections/catalog/private-show-001.jpg', piece: 'private-show-dice' },
      { code: '002', image: '/collections/catalog/private-show-002.jpg', piece: 'private-show-colorful' },
      { code: '003', image: '/collections/catalog/private-show-003.jpg', piece: 'private-show-advisory' },
      { code: '004', image: '/collections/catalog/private-show-004.jpg', piece: 'private-show-our-first' },
      { code: '005', image: '/collections/private-show-2.jpg', piece: 'private-show-blue' },
    ],
  },
  {
    slug: 'love-and-friendship',
    name: 'Love N Friendship',
    year: '2024',
    description:
      'Decidimos crear una pequeña cápsula dedicada al amor y la amistad, pensada para todos aquellos enamorados que forman parte de nuestro universo. Un espacio donde la paz y el amor encuentran su lugar, incluso dentro de una realidad distópica que constantemente cuestiona la posibilidad de alcanzar estos ideales utópicos.',
    cover: '/collections/love-and-friendship-1.jpg',
    images: ['/collections/love-and-friendship-1.jpg'],
    hero: [
      '/collections/love-and-friendship-1.jpg',
      '/collections/instagram/love-and-friendship-12-09-2024-02.jpg',
      '/collections/instagram/love-and-friendship-12-09-2024-05.jpg',
    ],
    items: [
      { code: '001', image: '/collections/instagram/love-and-friendship-12-09-2024-03.jpg', piece: 'red-heart-tee' },
      { code: '002', image: '/collections/instagram/love-and-friendship-12-09-2024-05.jpg', piece: 'cg-blue-tee' },
    ],
  },
  {
    slug: 'variety',
    heroVideo: { src: '/collections/videos/variety.mp4', poster: '/collections/videos/variety.jpg' },
    name: 'Variety',
    year: '2024',
    description:
      'Iniciamos nuestro recorrido por este universo distópico con una colección introductoria que busca acercarte a nuestra visión, permitirte comprender las dinámicas de nuestro mundo y descubrir, a través de nuestras prendas, la esencia de nuestra propuesta.',
    cover: '/collections/variety-1.jpg',
    images: ['/collections/variety-1.jpg', '/collections/variety-2.jpg', '/collections/variety-3.jpg'],
    hero: ['/collections/variety-1.jpg', '/collections/variety-2.jpg', '/collections/variety-3.jpg'],
    items: [
      { code: '001', image: '/collections/instagram/variety-30-07-2024-03.jpg', piece: 'cpt-purple-tee' },
      { code: '002', image: '/collections/variety-2.jpg', piece: 'archive-sample-tee' },
      { code: '003', image: '/collections/variety-3.jpg', piece: 'not-for-resale-brown-tee' },
      { code: '004', image: '/collections/variety-1.jpg', piece: 'sponsor-here-tee' },
    ],
  },
];

// Cada colección suma sus publicaciones de Instagram (fotos curadas).
for (const collection of COLLECTIONS) {
  collection.posts = INSTAGRAM_POSTS[collection.slug] ?? [];
}

export const getCollection = (slug) => COLLECTIONS.find((collection) => collection.slug === slug);

export const BRAND = {
  name: 'Concept Gallery',
  claim: 'Not For Resale',
  since: 'Est. 2024',
  city: 'Montería, Colombia',
  address: 'Calle 67 # 3-80 · El Recreo, Montería',
  instagram: 'conceptgallerybrand',
  instagramUrl: 'https://instagram.com/conceptgallerybrand',
  // Tienda física: dentro de Casa Sofán (misma dirección que `address`).
  store: {
    name: 'Casa Sofán',
    street: 'Calle 67 # 3-80',
    area: 'El Recreo, Montería, Córdoba',
    lat: 8.7792551,
    lng: -75.8670591,
    mapsUrl:
      'https://www.google.com/maps/place/Casa+Sof%C3%A1n/@8.7792551,-75.8670591,17z/data=!4m6!3m5!1s0x8e5a2f8890e36115:0xcdf0869abec623f6!8m2!3d8.7792551!4d-75.8670591!16s%2Fg%2F11sgvbv1fq',
    directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=8.7792551%2C-75.8670591',
    // mapa embebido (Compartir → Insertar un mapa): sin llave de API, con el
    // marcador y la tarjeta del lugar por su id de Google
    embedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1200!2d-75.8670591!3d8.7792551!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8e5a2f8890e36115%3A0xcdf0869abec623f6!2sCasa%20Sof%C3%A1n!5e0!3m2!1ses!2sco!4v1766620800000!5m2!1ses!2sco',
  },
};

export const MANIFESTO =
  'Buscamos aportar a cada prenda un concepto único, capaz de cuestionar e innovar dentro de la realidad distópica en la que estamos inmersos. Perseguimos un ideal que, en esencia, resulta utópico e inalcanzable, incluso para las mentes más brillantes.';
