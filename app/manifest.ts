import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Lá Số Tử Vi Đẩu Số',
    short_name: 'Tử Vi',
    description: 'An sao và luận giải Tử Vi Đẩu Số tiếng Việt',
    start_url: '/chart',
    display: 'standalone',
    background_color: '#050a18',
    theme_color: '#081028',
    icons: [
      {
        src: '/tuvi-icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/tuvi-icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
