import { expect, test } from 'bun:test';

// Separate processes keep the Auth.js mock and environment out of other tests.
for (const fixture of [false, true]) {
  test(`AutoSales ${fixture ? 'fixture' : 'production'} OIDC configuration contract`, () => {
    const result = Bun.spawnSync([process.execPath, 'tests/helpers/oidc-contract.ts'], {
      env: {
        PATH: process.env.PATH,
        NODE_ENV: 'production',
        RG_RUNTIME: 'cloudflare',
        RG_AUTOSALES_AUTH_SERVICE: fixture ? '' : 'production',
        RG_AUTOSALES_FIXTURE: fixture ? 'approved-empty-project' : '',
        RG_AUTOSALES_FIXTURE_SUBJECTS: 'synthetic-a,synthetic-b',
        OIDC_ISSUER: fixture
          ? 'https://raymond-gray-auth-staging.mazisiparkes.workers.dev/api/auth'
          : 'https://auth.raymond-gray.org/api/auth',
        OIDC_CLIENT_ID: fixture ? 'cloudflare-autosales-fixture' : 'WeeDmZXFjbTitptScAYKOEkFfAEDONsD',
        OIDC_CLIENT_SECRET: 'synthetic-not-a-credential',
      },
      stdout: 'pipe', stderr: 'pipe',
    });
    expect({ exit: result.exitCode, error: result.stderr.toString() }).toEqual({ exit: 0, error: '' });
  });
}
