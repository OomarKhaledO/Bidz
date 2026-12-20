// The routing table: which URL prefixes go to which service.
// The services already use these same prefixes, so the gateway forwards the path unchanged.
export type Route = { name: string; envName: string; fallback: string; prefixes: string[] };

export const ROUTES: Route[] = [
  { name: 'account', envName: 'ACCOUNT_URL', fallback: 'http://localhost:3001', prefixes: ['/auth', '/users'] },
  { name: 'listing', envName: 'LISTING_URL', fallback: 'http://localhost:3002', prefixes: ['/listings'] },
  { name: 'offers', envName: 'OFFERS_URL', fallback: 'http://localhost:3003', prefixes: ['/offers'] },
  { name: 'balance', envName: 'BALANCE_URL', fallback: 'http://localhost:3004', prefixes: ['/balance'] },
  { name: 'deal', envName: 'DEAL_URL', fallback: 'http://localhost:3005', prefixes: ['/deals', '/reviews'] },
  { name: 'notification', envName: 'NOTIFICATION_URL', fallback: 'http://localhost:3006', prefixes: ['/notifications'] },
  { name: 'administration', envName: 'ADMIN_URL', fallback: 'http://localhost:3007', prefixes: ['/admin', '/reports', '/public'] },
  // /socket.io is the WebSocket path of the chat.
  { name: 'chatting', envName: 'CHATTING_URL', fallback: 'http://localhost:3008', prefixes: ['/conversations', '/socket.io'] },
];

export const targetOf = (route: Route) => process.env[route.envName] ?? route.fallback;

// Reachable without a token: signing up or in, the public pages (ISR, SSR) and live traffic stats.
export const PUBLIC_PATHS: RegExp[] = [
  /^\/(health)?$/,
  /^\/auth\/(register|login)$/,
  /^\/listings\/public\//,
  /^\/users\/public\//,
  /^\/public\//,
  /^\/socket\.io\//, // the chat checks the token itself when the socket connects
];

// Only services may call these. They are never reachable from outside.
export const INTERNAL_PATHS: RegExp[] = [/\/internal(\/|$)/, /\/webhooks\//, /\/offer-placed$/, /\/mark-sold$/];
