import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'BridgeReport.org',
    short_name: 'BridgeReport',
    description: 'Condition ratings for every US highway bridge in the 2025 National Bridge Inventory.',
    start_url: '/',
    display: 'browser',
    background_color: '#ffffff',
    theme_color: '#17212b',
    icons: [
      { src: '/icon.png', sizes: '192x192', type: 'image/png' },
      { src: '/logo.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
