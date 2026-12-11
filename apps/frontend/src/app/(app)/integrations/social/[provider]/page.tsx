import { ContinueIntegration } from '@gitroom/frontend/components/launches/continue.integration';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

// FBUploadPro and its Sajid Ali white-label build the Facebook authorize URL
// with Vinsmoke's App ID and Vinsmoke's registered redirect_uri. Each marks
// its own authorization with a plaintext prefix on `state`. When a marker is
// present, this callback must not run Vinsmoke's connect flow at all: it
// silently forwards the Facebook `code` and the full `state` to the matching
// app, which validates its own signed state and exchanges the code.
//
// SECURITY: the redirect target is chosen ONLY by the state marker prefix,
// from this hardcoded allowlist. The target URL is NEVER read from the
// state, the query string, or any user input — a state that smuggles another
// host (or a redirect param) still goes to the allowlisted target for its
// marker, or nowhere at all. No wildcards, no subdomain matching, no
// configurable or env-var targets.
const BridgeAllowlist: Readonly<Record<string, string>> = {
  'fbuploadpro:': 'https://app.fbuploadpro.com/api/auth/facebook/vinsmoke-callback',
  'sajidaliai:': 'https://app.sajidaliai.online/api/auth/facebook/vinsmoke-callback',
};

/**
 * Returns the bridge forward URL for a Facebook OAuth callback carrying a
 * marker state from the allowlist, or null when the normal Vinsmoke flow
 * should run (any other provider, unmarked/unknown state, or a marker state
 * without a code to forward).
 */
export function getBridgeForwardUrl(
  searchParams: Record<string, string | string[] | undefined>,
  provider: string
): string | null {
  if (provider !== 'facebook') {
    return null;
  }

  const state = searchParams.state;
  const code = searchParams.code;

  if (typeof state !== 'string') {
    return null;
  }

  const target = Object.entries(BridgeAllowlist).find(([marker]) =>
    state.startsWith(marker)
  )?.[1];

  if (!target) {
    return null;
  }

  if (typeof code !== 'string' || !code) {
    return null;
  }

  const params = new URLSearchParams({ code, state });
  return `${target}?${params.toString()}`;
}

export default async function Page(
  props: {
    params: Promise<{
      provider: string;
    }>;
    searchParams: Promise<any>;
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;

  const {
    provider
  } = params;

  // Silent forwarder: runs before any render and before the auth-cookie check
  // matters, so no Vinsmoke session is ever required for bridge flows.
  const forwardUrl = getBridgeForwardUrl(searchParams, provider);
  if (forwardUrl) {
    redirect(forwardUrl);
  }

  const get = (await cookies()).get('auth');
  return <ContinueIntegration searchParams={searchParams} provider={provider} logged={!!get?.name} />;
}
