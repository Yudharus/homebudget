import type { MetadataRoute } from 'next'

// PWA: bisa dipasang di layar utama. Data keuangan tidak di-cache offline.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Kas Serumah',
    short_name: 'KasSerumah',
    description: 'Kelola keuangan rumah tangga di satu tempat.',
    start_url: '/',
    display: 'standalone',
    background_color: '#070908',
    theme_color: '#070908',
    lang: 'id',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  }
}
