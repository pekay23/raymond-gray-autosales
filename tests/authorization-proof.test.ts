import { expect, test } from 'bun:test';
import {
  hasLiveAutoSalesAuthorization,
  type AuthorizationProof,
  type AuthorizationRequest,
  type AutoSalesOperation,
} from '../lib/authorization-proof';

test('a still-valid app session cannot override a revoked membership or permission', async () => {
  let active = true;
  let permitted = true;
  const verify = async (request: AuthorizationRequest): Promise<AuthorizationProof> => ({
    ...request, membership: active ? 'active' : 'denied', permitted,
  });
  expect(await hasLiveAutoSalesAuthorization('synthetic-staff', 'issueDraft', verify)).toBe(true);
  active = false;
  expect(await hasLiveAutoSalesAuthorization('synthetic-staff', 'issueDraft', verify)).toBe(false);
  active = true;
  permitted = false;
  expect(await hasLiveAutoSalesAuthorization('synthetic-staff', 'recordPayment', verify)).toBe(false);
});

test('synthetic protected operations perform no work after revocation', async () => {
  let active = true;
  let permitted = true;
  let writes = 0;
  const verify = async (request: AuthorizationRequest): Promise<AuthorizationProof> => ({
    ...request, membership: active ? 'active' : 'denied', permitted,
  });
  // Model the server entry point. The session remains valid throughout.
  const invoke = async (operation: AutoSalesOperation, ownsRecord: boolean) => {
    if (!await hasLiveAutoSalesAuthorization('synthetic-staff', operation, verify)) return 403;
    if (!ownsRecord) return 404;
    writes++;
    return 200;
  };
  expect(await invoke('issueDraft', true)).toBe(200);
  expect(await invoke('issueDraft', false)).toBe(404);
  active = false;
  const operations: AutoSalesOperation[] = [
    'list', 'read', 'saveDraft', 'deleteDraft', 'issueDraft',
    'recordPayment', 'invoicePdf', 'receiptPdf',
  ];
  for (const operation of operations) expect(await invoke(operation, true)).toBe(403);
  active = true;
  permitted = false;
  expect(await invoke('recordPayment', true)).toBe(403);
  expect(writes).toBe(1);
});

test('missing, unavailable, mismatched and replayed proof fails closed', async () => {
  let saved: AuthorizationProof | null = null;
  const verify = async (request: AuthorizationRequest) => {
    if (!saved) saved = { ...request, membership: 'active', permitted: true };
    return saved;
  };
  expect(await hasLiveAutoSalesAuthorization(undefined, 'read', verify)).toBe(false);
  expect(saved).toBeNull();
  expect(await hasLiveAutoSalesAuthorization('synthetic-staff', 'read', verify)).toBe(true);
  expect(await hasLiveAutoSalesAuthorization('synthetic-staff', 'read', verify)).toBe(false);
  expect(await hasLiveAutoSalesAuthorization('synthetic-staff', 'read', async () => null)).toBe(false);
  expect(await hasLiveAutoSalesAuthorization('synthetic-staff', 'read', async () => { throw new Error('offline'); })).toBe(false);
  for (const key of ['subject', 'issuer', 'clientId', 'realm', 'operation', 'requestId'] as const) {
    expect(await hasLiveAutoSalesAuthorization('synthetic-staff', 'read', async request => ({
      ...request, [key]: 'mismatch', membership: 'active', permitted: true,
    } as AuthorizationProof))).toBe(false);
  }
});
