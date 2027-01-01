import type { Config } from '@react-router/dev/config';

export default {
  ssr: true,
  // Few enough routes to send up front, which saves a server request before the first visit to each page
  routeDiscovery: { mode: 'initial' },
} satisfies Config;