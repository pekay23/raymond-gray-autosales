import { expect, test } from 'bun:test';
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { config } from '../proxy';

test('public branding and PDF fonts bypass the auth redirect while workspace routes remain protected', () => {
  const matches = (url: string) => unstable_doesMiddlewareMatch({ config, url });
  for (const path of ['/raymond-gray-wordmark.png', '/RaymondgraylogoNoTextNoBG.png', '/raymond-gray-logo.svg', '/fonts/DM_Sans/DMSans-Pdf-Regular.ttf']) {
    expect(matches(path)).toBe(false);
  }
  for (const path of ['/', '/api/invoices', '/invoices']) expect(matches(path)).toBe(true);
});
