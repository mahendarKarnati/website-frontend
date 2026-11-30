const mediaRoot = import.meta.env.BASE_URL + 'media/home/';

export function homeMediaUrl(file) {
  return mediaRoot + file;
}

export const collectionBanners = [
  {
    image: 'handwoven-everyday.webp',
    alt: 'Deep green handloom folds edged with gold on a cream plaster surface',
    title: 'Handwoven for everyday living',
    description: 'Find a weave you’ll want to wear again and again.',
  },
  {
    image: 'cotton-in-sunlight.webp',
    alt: 'Ivory and pale blue striped cotton catching sunlight at a window',
    title: 'Cotton, light as air',
    description: 'Discover airy weaves, soft stripes, and easy drapes.',
  },
  {
    image: 'silk-and-gold.webp',
    alt: 'Mulberry silk gathered in folds around a finely woven gold border',
    title: 'Silk with a golden edge',
    description: 'Look closer at rich silk folds and the fine detail of woven borders.',
  },
  {
    image: 'colours-of-the-loom.webp',
    alt: 'Teal, indigo, turmeric, and rust fabrics folded together',
    title: 'Colour in every thread',
    description: 'Explore jewel tones, warm earth colours, and quiet neutrals.',
  },
  {
    image: 'on-the-loom.webp',
    alt: 'Cream warp threads meeting indigo checked cloth on a wooden loom',
    title: 'A closer look at the loom',
    description: 'Follow the threads that become the texture, checks, and borders you see in the cloth.',
  },
];

export const handloomFilms = [
  {
    file: 'loom-threads',
    poster: 'on-the-loom.webp',
    title: 'Threads on the loom',
    description: 'From a wooden shuttle to the point where cream threads become indigo checks.',
  },
  {
    file: 'cotton-light',
    poster: 'cotton-in-sunlight.webp',
    title: 'Cotton in sunlight',
    description: 'Blue stripes give way to a close view of the cotton fibres and knotted tassels.',
  },
  {
    file: 'woven-gold',
    poster: 'silk-and-gold.webp',
    title: 'The silk border',
    description: 'A slow look along the gold threads that trace the folds of mulberry silk.',
  },
  {
    file: 'threaded-colour',
    poster: 'colours-of-the-loom.webp',
    title: 'A study in colour',
    description: 'Overlapping ikat and checks give way to the edges of teal, ochre, and terracotta cloth.',
  },
];
