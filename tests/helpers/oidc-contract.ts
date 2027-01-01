// Isolated configuration contract. This does not simulate an identity provider.
import { mock } from 'bun:test';
import assert from 'node:assert/strict';

type Config = {
  providers: Array<{
    id: string; type: string; issuer: string; clientId: string;
    checks: string[]; authorization: { params: { scope: string } };
    [key: symbol]: unknown;
  }>;
  session: { strategy: string; maxAge: number };
  callbacks: {
    signIn(input: { profile?: { sub?: string } }): boolean;
    authorized(input: { auth: { subject?: string } | null }): boolean;
    jwt(input: { token: Record<string, string>; profile?: { sub?: string }; user?: { subject?: string } }): Promise<Record<string, string>>;
    session(input: { session: Record<string, string>; token: Record<string, string> }): Promise<Record<string, string>>;
  };
};
let config: Config | undefined;
const customFetch = Symbol('customFetch');
mock.module('next-auth', () => ({
  customFetch,
  default: (value: Config) => { config = value; return {}; },
}));
await import('../../auth');
assert.ok(config);
const actual = config as Config;
const provider = actual.providers[0];
const fixture = process.env.RG_AUTOSALES_FIXTURE === 'approved-empty-project';
assert.equal(provider.id, 'raymond-gray');
assert.equal(provider.type, 'oidc');
assert.equal(provider.issuer, fixture
  ? 'https://raymond-gray-auth-staging.mazisiparkes.workers.dev/api/auth'
  : 'https://auth.raymond-gray.org/api/auth');
assert.equal(provider.clientId, fixture ? 'cloudflare-autosales-fixture' : 'WeeDmZXFjbTitptScAYKOEkFfAEDONsD');
assert.deepEqual(provider.checks, ['pkce', 'state', 'nonce']);
assert.equal(provider.authorization.params.scope, 'openid profile email');
assert.equal(typeof provider[customFetch], 'function');
assert.deepEqual(actual.session, { strategy: 'jwt', maxAge: 28800 });
assert.equal(actual.callbacks.authorized({ auth: null }), false);
assert.equal(actual.callbacks.authorized({ auth: {} }), false);
assert.equal(actual.callbacks.authorized({ auth: { subject: 'synthetic-a' } }), true);
assert.equal(actual.callbacks.signIn({ profile: { sub: 'synthetic-a' } }), true);
if (fixture) {
  assert.equal(actual.callbacks.signIn({ profile: { sub: 'synthetic-b' } }), true);
  assert.equal(actual.callbacks.signIn({ profile: { sub: 'synthetic-denied' } }), false);
  assert.equal(actual.callbacks.signIn({ profile: {} }), false);
}
const token = await actual.callbacks.jwt({ token: {}, profile: { sub: 'synthetic-a' } });
assert.equal(token.subject, 'synthetic-a');
assert.equal((await actual.callbacks.session({ session: {}, token })).subject, 'synthetic-a');
assert.equal((await actual.callbacks.jwt({ token })).subject, 'synthetic-a');
