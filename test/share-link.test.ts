import { describe, expect, it } from 'vitest';
import page from '../index.html?raw';
import { shareLink } from '../scripts/share-link.mjs';

describe('the share picture', () => {
  it('has a full address once the site has one', () => {
    const html = shareLink('oldskies.test').transformIndexHtml(page);
    expect(html).toContain('<meta property="og:image" content="https://oldskies.test/share.png" />');
    expect(html).not.toContain('__SITE__');
  });

  it('falls back to a relative address', () => {
    expect(shareLink('').transformIndexHtml(page)).toContain('content="./share.png"');
  });
});
