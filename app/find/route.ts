import { getStateName } from '@/lib/data';

// Where the lookup form on /national-bridge-inventory goes when it is sent before the page's script
// has loaded (or without it): on to the state page with the search filled in.
export function GET(request: Request) {
  const u = new URL(request.url);
  const st = (u.searchParams.get('state') ?? '').toUpperCase();
  const q = (u.searchParams.get('find') ?? '').trim().slice(0, 80);
  const to = /^[A-Z]{2}$/.test(st) && getStateName(st) ? `/state/${st.toLowerCase()}${q ? `?find=${encodeURIComponent(q)}` : ''}#find` : '/national-bridge-inventory';
  return new Response(null, { status: 302, headers: { Location: new URL(to, u).toString(), 'X-Robots-Tag': 'noindex' } });
}
