/**
 * Build a redirect that is safe behind a reverse proxy.
 *
 * `new URL(request.url).origin` is the *internal* address on hosts like Render
 * (http://0.0.0.0:10000), so an absolute redirect built from it sends the
 * browser to an address it cannot reach. A relative Location header keeps the
 * browser on whatever public host it is already talking to.
 */
export function redirectResponse(path: string, init: { status?: number } = {}): Response {
  return new Response(null, {
    status: init.status ?? 303,
    headers: { Location: path },
  });
}
