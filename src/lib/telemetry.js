/* PostHog analytics, EU cloud, cookieless: nothing is stored in the browser, so no consent banner. Events go through
 * PostHog's managed reverse proxy on our own domain (g.horizonloop.com, a CNAME to PostHog's EU proxy), so blockers that drop
 * *.posthog.com don't lose them; ui_host keeps links into the PostHog app on eu.posthog.com. The project token comes
 * from the build (GitHub Actions variable POSTHOG_PROJECT_TOKEN → VITE_POSTHOG_PROJECT_TOKEN); without it, as in local dev,
 * PostHog is never downloaded. Pageviews and clicks are autocaptured; session replay stays off. */
const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN;

if (token) {
  import('posthog-js').then(({ default: posthog }) => posthog.init(token, {
    api_host: 'https://g.horizonloop.com',
    ui_host: 'https://eu.posthog.com',
    defaults: '2026-08-30',
    cookieless_mode: 'always',
    disable_session_recording: true,
  }));
}
