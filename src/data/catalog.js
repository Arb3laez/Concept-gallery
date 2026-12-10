/**
 * Concept Gallery — catálogo quemado a propósito.
 * Sin precios ni lógica de negocio: eso llega en la siguiente fase.
 * Toda la información sale del catálogo de producción (DOCX) del equipo.
 */

const photo = (ref, file, alt) => ({ ref, src: `/catalog/${file}`, alt });

/**
 * Run de tallas de las camisas. Para una prenda concreta puedes sobrescribirlo
 * añadiendo `sizes: ['S', 'M', 'L', 'XL']` a su objeto dentro de PIECES.
 */
export const SIZE_RUN = ['S', 'M', 'L', 'XL'];

export const sizesFor = (piece) => piece.sizes ?? SIZE_RUN;

export const PHOTOS = [
  photo('TRANS/01', 'trans-01.jpg', 'Rack con la colección completa y dos modelos entre ramas secas.'),
  photo('AMOR/01', 'amor-01.jpg', 'Camiseta blanca Concept Gallery con estampado rojo, colgada entre ramas.'),
  photo('AMOR/02', 'amor-02.jpg', 'Pareja con camisetas Amor: frente ‘LOV3 IM YOURS’ y espalda con el gráfico completo.'),
  photo('AMOR/03', 'amor-03.jpg', 'Espalda de la camiseta blanca con ‘LOV3’ en rojo.'),
  photo('AMOR/04', 'amor-04.jpg', 'Modelo sosteniendo en alto la camiseta Amor para mostrar el estampado trasero.'),
  photo('AMOR/05', 'amor-05.jpg', 'Modelo de espaldas con la camiseta Amor en la mano.'),
  photo('VIDA/01', 'vida-01.jpg', 'Dos modelos con camisetas blancas de la cápsula Vida.'),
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
  photo('404/01', '404-01.jpg', 'Modelo de cuerpo completo con la camiseta negra 404 y short negro.'),
  photo('404/02', '404-02.jpg', 'Modelo sentado con la camiseta 404 negra.'),
  photo('404/03', '404-03.jpg', 'Modelo sentado e inclinado hacia delante con la camiseta 404.'),
  photo('404/04', '404-04.jpg', 'Retrato cercano con la camiseta negra 404.'),
  photo('404/VIDEO', '404-video.jpg', 'Fotograma del vídeo de la cápsula 404.'),
  photo('CLIMAX/01', 'climax-01.jpg', 'Modelo de espaldas caminando con la camiseta Climax.'),
  photo('TRANS/02', 'trans-02.jpg', 'Camiseta blanca con ‘CLIMAX’ en graffiti azul y el texto de la colección.'),
  photo('TRANS-VIDA/01', 'trans-vida-01.jpg', 'Transición a Vida: figura en movimiento con desenfoque.'),
  photo('TRANS-VIDA/02', 'trans-vida-02.jpg', 'Transición a Vida: modelo caminando entre ramas.'),
  photo('TRANS-VIDA/03', 'trans-vida-03.jpg', 'Transición a Vida: silueta desenfocada con camiseta blanca.'),
  photo('TRANS-404/01', 'trans-404-01.jpg', 'Transición a 404: movimiento y desenfoque sobre camiseta negra.'),
  photo('TRANS-404/02', 'trans-404-02.jpg', 'Transición a 404: modelo con el rostro desenfocado.'),
  photo('TRANS-404/03', 'trans-404-03.jpg', 'Transición a 404: brazos en movimiento sobre fondo gris.'),
];

export const photoByRef = Object.fromEntries(PHOTOS.map((p) => [p.ref, p]));

export const photosFor = (refs) => refs.map((ref) => photoByRef[ref]).filter(Boolean);

export const PIECES = [
  {
    slug: 'amor',
    name: 'Amor',
    capsule: 'amor',
    colorway: 'Blanco / Estampado rojo',
    description:
      'Camiseta blanca oversize con estampado rojo. En la espalda: CONCEPTGALLERY, ‘Lovely Feeling’ con labios, ‘Not For Resale’ y ‘Est. 2024’. En el frente: ‘LOV3 IM YOURS’.',
    details: [
      { label: 'Corte', value: 'Oversize, hombro caído y caída larga.' },
      { label: 'Estampado', value: 'Gráfico rojo en el pecho y composición completa en la espalda.' },
      { label: 'Edición', value: 'Primera edición — 2026. Serie corta.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['AMOR/02', 'AMOR/01', 'AMOR/03', 'AMOR/04', 'AMOR/05'],
  },
  {
    slug: 'vida-long-walks',
    name: 'Vida — Long Walks',
    capsule: 'vida',
    colorway: 'Blanco / Montañas',
    description:
      'Camiseta blanca con ‘Long Walks Take Time’ y montañas en verde y rojo coral. La espalda lleva el estampado grande con CONCEPT GALLERY y ‘Lif3’.',
    details: [
      { label: 'Corte', value: 'Oversize, cuello redondo y manga corta.' },
      { label: 'Estampado', value: 'Montañas al frente y composición de gran formato en la espalda.' },
      { label: 'Edición', value: 'Primera edición — 2026.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['VIDA/02', 'VIDA/01', 'VIDA/03', 'VIDA/04', 'VIDA/06', 'VIDA/09'],
  },
  {
    slug: 'vida-graffiti',
    name: 'Vida — Graffiti',
    capsule: 'vida',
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
  {
    slug: 'paz',
    name: 'Paz',
    capsule: 'paz',
    colorway: 'Amarillo / Estrella roja',
    description:
      'Camiseta amarilla pastel, corta y oversize, con una estrella roja dibujada a mano y ‘PEACE’ en blanco. Se muestra con pantalón cargo gris.',
    details: [
      { label: 'Corte', value: 'Corto y oversize, con caída recta.' },
      { label: 'Estampado', value: 'Estrella roja dibujada a mano sobre el pecho.' },
      { label: 'Edición', value: 'Primera edición — 2026.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['PAZ/02', 'PAZ/01', 'PAZ/03', 'PAZ/04'],
  },
  {
    slug: '404-mentalogy',
    name: '404 — Mentalogy',
    capsule: '404',
    colorway: 'Negro / Estampado blanco',
    description:
      'Camiseta negra con el logo en graffiti y ‘Not For Resale’ en el frente. Se muestra con short negro con cierres dorados. Lleva el nombre del estudio que hay detrás: Mentalogy.',
    details: [
      { label: 'Corte', value: 'Oversize, caída recta.' },
      { label: 'Estampado', value: 'Logo intervenido y ‘Not For Resale’ en blanco.' },
      { label: 'Edición', value: 'Primera edición — 2026. Incluye vídeo de campaña.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['404/02', '404/01', '404/03', '404/04', '404/VIDEO'],
  },
  {
    slug: 'climax',
    name: 'Climax',
    capsule: 'climax',
    colorway: 'Blanco / Estampado azul oscuro',
    description:
      'Camiseta blanca oversize. En la espalda: CLIMAX en graffiti entre una estrella y un átomo, en azul oscuro. Se muestra con pantalón cargo gris.',
    details: [
      { label: 'Corte', value: 'Oversize, hombro caído y manga amplia.' },
      { label: 'Estampado', value: 'CLIMAX en graffiti entre estrella y átomo, en azul oscuro.' },
      { label: 'Edición', value: 'Primera edición — 2026. Cierra la temporada.' },
      { label: 'Entrega', value: 'Coordinamos por Instagram. Cobertura nacional.' },
    ],
    photos: ['TRANS/02', 'CLIMAX/01'],
  },
];

export const CAPSULES = [
  {
    id: 'amor',
    index: '01',
    name: 'Amor',
    tagline: 'Amor y amistad',
    description:
      'Una cápsula pequeña dedicada al amor y la amistad, pensada para quienes forman parte de nuestro universo: un espacio donde la paz y el amor encuentran su lugar, incluso dentro de una realidad distópica.',
    cover: 'AMOR/02',
    gallery: ['AMOR/01', 'AMOR/03', 'AMOR/04', 'AMOR/05'],
    pieces: ['amor'],
  },
  {
    id: 'vida',
    index: '02',
    name: 'Vida',
    tagline: 'Paz, amor, vida y alma',
    description:
      'El recorrido arranca en casa. Cuatro ideas —paz, amor, vida y alma— construyen nuestro concepto más reciente: caminatas largas, montañas y el logo intervenido.',
    cover: 'VIDA/02',
    gallery: ['VIDA/01', 'VIDA/03', 'VIDA/04', 'VIDA/06', 'VIDA/07', 'VIDA/08', 'VIDA/09', 'TRANS-VIDA/01', 'TRANS-VIDA/02'],
    pieces: ['vida-long-walks', 'vida-graffiti'],
  },
  {
    id: 'paz',
    index: '03',
    name: 'Paz',
    tagline: 'Una sola palabra',
    description:
      'Una camiseta amarilla, una estrella dibujada a mano y una sola palabra. Paz como punto de partida y como postura frente al ruido.',
    cover: 'PAZ/02',
    gallery: ['PAZ/01', 'PAZ/03', 'PAZ/04'],
    pieces: ['paz'],
  },
  {
    id: '404',
    index: '04',
    name: '404',
    tagline: 'Mentalogy',
    description:
      'Mentalogy: el estudio de la mente. La cápsula más oscura de la colección, con el logo intervenido y ‘Not For Resale’ por delante.',
    cover: '404/02',
    gallery: ['404/01', '404/03', '404/04', '404/VIDEO', 'TRANS-404/01', 'TRANS-404/02', 'TRANS-404/03'],
    pieces: ['404-mentalogy'],
  },
  {
    id: 'climax',
    index: '05',
    name: 'Climax',
    tagline: 'Climaxverse',
    description:
      'Climax cierra el recorrido: graffiti, una estrella y un átomo. El punto más alto de la primera temporada y la puerta al Climaxverse.',
    cover: 'CLIMAX/01',
    preview: 'TRANS/02',
    gallery: ['TRANS/02'],
    pieces: ['climax'],
  },
];

export const getCapsule = (id) => CAPSULES.find((c) => c.id === id);
export const getPiece = (slug) => PIECES.find((p) => p.slug === slug);
export const piecesOf = (capsuleId) => PIECES.filter((p) => p.capsule === capsuleId);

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
