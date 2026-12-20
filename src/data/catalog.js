/**
 * Concept Gallery — catálogo quemado a propósito.
 * Toda la información sale del catálogo de producción y de las correcciones
 * del cliente (PDF «Correcciones Website»): una colección, cada prenda es un
 * concepto, nombres y descripciones actualizados.
 */

import { INSTAGRAM_POSTS } from './instagram.js';

const photo = (ref, file, alt) => ({ ref, src: `/catalog/${file}`, alt });

/**
 * Run de tallas de las camisas. Para una prenda concreta puedes sobrescribirlo
 * añadiendo `sizes: ['S', 'M']` a su objeto dentro de PIECES.
 * Sin XL, por indicación del cliente.
 */
export const SIZE_RUN = ['S', 'M', 'L'];

export const sizesFor = (piece) => piece.sizes ?? SIZE_RUN;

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
      { label: 'Estampado', value: 'Composición en graffiti azul oscuro entre una estrella y un átomo.' },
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
      { label: 'Corte', value: 'Corto y oversize, con caída recta.' },
      { label: 'Estampado', value: 'Estrella roja dibujada a mano sobre el pecho.' },
      { label: 'Edición', value: 'Primera edición — 2026.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['PAZ/02', 'PAZ/01', 'PAZ/03', 'PAZ/04'],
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

export const getPiece = (slug) => PIECES.find((p) => p.slug === slug);

/** A qué pieza pertenece una foto (para los filtros del archivo). */
export const pieceOfPhoto = (ref) => PIECES.find((p) => p.photos.includes(ref))?.slug ?? 'trans';


/**
 * Colecciones de la marca. Las tres primeras vienen del lookbook
 * («Not For Resale.pdf»); la última es la colección vigente de la tienda.
 */
export const COLLECTIONS = [
  {
    slug: 'climax',
    name: 'Climax',
    year: '2026',
    current: true,
    tagline: 'Four concepts, one purpose',
    description:
      'Para acercarnos a nuestro propósito, desarrollamos nuestro concepto más reciente hasta la fecha, construido alrededor de cuatro ideas fundamentales: PAZ, AMOR, VIDA y ALMA.',
    cover: '/collections/climax-1.jpg',
    images: ['/collections/climax-1.jpg', '/collections/climax-2.jpg'],
    items: [
      { code: '001', image: '/collections/catalog/climax-001.jpg', piece: 'amor' },
      { code: '002', image: '/collections/catalog/climax-002.jpg', piece: 'paz' },
      { code: '003', image: '/collections/catalog/climax-003.jpg', piece: 'vida' },
      { code: '004', image: '/collections/catalog/climax-004.jpg', piece: 'alma' },
      { code: '005', image: '/collections/catalog/climax-005.jpg', piece: 'basica-blanca' },
      { code: '006', image: '/collections/catalog/climax-006.jpg', piece: 'basica-negra' },
      { code: 'W001', image: '/collections/catalog/climax-W001.jpg' },
      { code: 'W002', image: '/collections/catalog/climax-W002.jpg' },
    ],
  },
  {
    slug: 'private-show',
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
    items: [
      { code: '001', image: '/collections/catalog/private-show-001.jpg' },
      { code: '002', image: '/collections/catalog/private-show-002.jpg' },
      { code: '003', image: '/collections/catalog/private-show-003.jpg' },
      { code: '004', image: '/collections/catalog/private-show-004.jpg' },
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
    items: [
      { code: '001', image: '/collections/catalog/love-and-friendship-001.jpg' },
      { code: '002', image: '/collections/catalog/love-and-friendship-002.jpg' },
    ],
  },
  {
    slug: 'variety',
    name: 'Variety',
    year: '2024',
    description:
      'Iniciamos nuestro recorrido por este universo distópico con una colección introductoria que busca acercarte a nuestra visión, permitirte comprender las dinámicas de nuestro mundo y descubrir, a través de nuestras prendas, la esencia de nuestra propuesta.',
    cover: '/collections/variety-1.jpg',
    images: ['/collections/variety-1.jpg', '/collections/variety-2.jpg', '/collections/variety-3.jpg'],
    items: [{ code: '002', image: '/collections/catalog/variety-002.jpg' }],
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
};

export const MANIFESTO =
  'Buscamos aportar a cada prenda un concepto único, capaz de cuestionar e innovar dentro de la realidad distópica en la que estamos inmersos. Perseguimos un ideal que, en esencia, resulta utópico e inalcanzable, incluso para las mentes más brillantes.';
