import { ContinueIntegration } from '@gitroom/frontend/components/launches/continue.integration';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

// FBUploadPro builds the Facebook authorize URL with Vinsmoke's App ID and
// Vinsmoke's registered redirect_uri. It marks its own authorization with the
// plaintext `fbuploadpro:` prefix on `state`. When that marker is present,
// this callback must not run Vinsmoke's connect flow at all: it silently
// forwards the Facebook `code` and the full `state` to FBUploadPro, which
// validates its own signed state and exchanges the code.
const FBUploadProStateMarker = 'fbuploadpro:';
const FBUploadProCallbackUrl =
  'https://app.fbuploadpro.com/api/auth/facebook/vinsmoke-callback';

/**
 * Returns the FBUploadPro forward URL for a Facebook OAuth callback carrying
 * an FBUploadPro-marked state, or null when the normal Vinsmoke flow should
 * run (any other provider, unmarked state, or a marker state without a code
 * to forward).
 */
export function getFbuploadproForwardUrl(
  searchParams: Record<string, string | string[] | undefined>,
  provider: string
): string | null {
  if (provider !== 'facebook') {
    return null;
  }

  const state = searchParams.state;
  const code = searchParams.code;

  if (typeof state !== 'string' || !state.startsWith(FBUploadProStateMarker)) {
    return null;
  }

  if (typeof code !== 'string' || !code) {
    return null;
  }

  const params = new URLSearchParams({ code, state });
  return `${FBUploadProCallbackUrl}?${params.toString()}`;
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
  // matters, so no Vinsmoke session is ever required for FBUploadPro flows.
  const forwardUrl = getFbuploadproForwardUrl(searchParams, provider);
  if (forwardUrl) {
    redirect(forwardUrl);
  }

  const get = (await cookies()).get('auth');
  return <ContinueIntegration searchParams={searchParams} provider={provider} logged={!!get?.name} />;
}
