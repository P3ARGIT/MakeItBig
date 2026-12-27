import site from 'vinext/server/fetch-handler';

/**
 * The website, plus the daily clean-up set by `triggers` in wrangler.json. The clean-up asks the site's own purge
 * address from inside the Worker, so the owner key never travels over the network.
 */
export default {
  fetch: (request, env, ctx) => site.fetch(request, env, ctx),
  async scheduled(_event, env, ctx) {
    const { PUBLIC_ORIGIN: origin = 'http://localhost', OWNER_ACCESS_KEY: key } = env as { PUBLIC_ORIGIN?: string; OWNER_ACCESS_KEY?: string };
    if (!key) throw new Error('Clean-up skipped: OWNER_ACCESS_KEY is not set');
    const answer = await site.fetch(new Request(origin + '/api/owner/purge', { method: 'POST', body: '{}', headers: { Origin: origin, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' } }), env, ctx);
    if (!answer.ok) throw new Error('Clean-up failed: ' + answer.status);
    console.log('Clean-up', await answer.text());
  },
} satisfies ExportedHandler<Cloudflare.Env>;
