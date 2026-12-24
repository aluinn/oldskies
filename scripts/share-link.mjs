// The picture shown when someone shares a link has to be given by its full address. Vercel says
// what the site's address is while it builds. Anywhere else, a relative address is used.
export function shareLink(site = process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  const address = site ? `https://${site}/` : './';
  return {
    name: 'oldskies-share-link',
    transformIndexHtml: (html) => html.replaceAll('__SITE__', address),
  };
}
