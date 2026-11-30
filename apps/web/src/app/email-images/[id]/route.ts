import { httpRaw } from '@tripflix/api-client/http';

const IMAGE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IMAGE_ID_PATTERN.test(id)) return new Response(null, { status: 404 });
  const api = process.env.CORE_API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';
  const upstream = await httpRaw(`/api/email-update-images/${id}`, {
    baseUrl: new URL(api).origin,
    credentials: 'omit',
    skipAuthorization: true,
    skipAuthRefresh: true,
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (upstream?.status === 404) return new Response(null, { status: 404 });
  if (!upstream?.ok || upstream.headers.get('content-type') !== 'image/jpeg') {
    return new Response(null, { status: 502 });
  }
  return new Response(upstream.body, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=86400, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
