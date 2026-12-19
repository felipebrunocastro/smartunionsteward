// The version this server is running, so an open page can tell it is out of date.
export const dynamic = 'force-dynamic';
export function GET() {
  return Response.json({ v: process.env.NEXT_PUBLIC_BUILD_ID || 'dev' }, { headers: { 'Cache-Control': 'no-store' } });
}
