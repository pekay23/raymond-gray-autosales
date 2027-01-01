// Candidate policy only. A trusted Auth-owned live decision adapter is required
// before connecting this to any route. Never construct proof from a browser.
export type AutoSalesOperation =
  | 'list' | 'read' | 'saveDraft' | 'deleteDraft' | 'issueDraft'
  | 'recordPayment' | 'invoicePdf' | 'receiptPdf';

export type AuthorizationRequest = {
  requestId: string;
  subject: string;
  issuer: string;
  clientId: string;
  realm: string;
  operation: AutoSalesOperation;
};

export type AuthorizationProof = AuthorizationRequest & {
  membership: 'active' | 'denied';
  permitted: boolean;
};

// The adapter must obtain a fresh authoritative decision for this request,
// authenticate its source, and bind it to the exact subject and operation.
export type LiveAuthorizationVerifier =
  (request: AuthorizationRequest) => Promise<AuthorizationProof | null>;

export async function hasLiveAutoSalesAuthorization(
  subject: string | undefined,
  operation: AutoSalesOperation,
  verify: LiveAuthorizationVerifier,
): Promise<boolean> {
  if (!subject) return false;
  const request: AuthorizationRequest = Object.freeze({
    requestId: crypto.randomUUID(),
    subject,
    issuer: 'https://auth.raymond-gray.org/api/auth',
    clientId: 'WeeDmZXFjbTitptScAYKOEkFfAEDONsD',
    realm: 'raymond-gray-autosales',
    operation,
  });
  try {
    const proof = await verify(request);
    return Boolean(proof &&
      proof.requestId === request.requestId &&
      proof.subject === request.subject &&
      proof.issuer === request.issuer &&
      proof.clientId === request.clientId &&
      proof.realm === request.realm &&
      proof.operation === request.operation &&
      proof.membership === 'active' && proof.permitted === true);
  } catch {
    return false;
  }
}
