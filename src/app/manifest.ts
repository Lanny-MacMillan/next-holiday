import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Next Holiday',
    short_name: 'Next Holiday',
    description: 'Plan your holidays with ease',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#faf5ff',
    theme_color: '#faf5ff',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
