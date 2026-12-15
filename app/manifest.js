export default function manifest() {
  return {
    name: 'Smart Union Steward', short_name: 'Union Steward',
    description: 'Ask your union contract in your own language.',
    start_url: '/', display: 'standalone', background_color: '#101b3b', theme_color: '#101b3b',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
  };
}
