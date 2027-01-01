export { auth as proxy } from "./auth";
// Public branding and PDF fonts must remain available on the sign-in page
// and to browser PDF generation. All application routes remain protected.
export const config = { matcher: ["/((?!login|api/auth|_next/static|_next/image|favicon\\.png$|raymond-gray-wordmark\\.png$|RaymondgraylogoNoTextNoBG\\.png$|RaymondgraylogoNoTextNoBG\\.svg$|raymond-gray-logo\\.svg$|fonts/).*)"] };
