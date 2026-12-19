export default function manifest() {
  return {
    name: 'SmartUnion', short_name: 'SmartUnion',
    description: 'Ask your union contract in your own language.',
    start_url: '/', shortcuts: [{ name: 'My attendance', short_name: 'Attendance', url: '/attendance', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] }, { name: 'My hours', short_name: 'Hours', url: '/hours', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] }, { name: 'Prepare a grievance', short_name: 'Grievance', url: '/grievance', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] }, { name: 'Holiday calendar', short_name: 'Holidays', url: '/calendar', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] }, { name: 'My notes', short_name: 'Notes', url: '/notes', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] }, { name: 'Barcodes', short_name: 'Barcodes', url: '/barcodes', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] }], display: 'standalone', background_color: '#101b3b', theme_color: '#101b3b',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
  };
}
