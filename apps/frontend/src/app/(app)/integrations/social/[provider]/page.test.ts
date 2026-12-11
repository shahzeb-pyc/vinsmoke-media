// Tests for the bridge forwarder in ./page.tsx.
//
// There is no test harness for this page in the repo (no test files anywhere
// in the repo, no Nx jest projects), so this runs under the root jest +
// ts-jest toolchain with the Next.js and component imports mocked out — the
// forwarder decision itself is the pure exported `getBridgeForwardUrl`.
//
// Run from the repo root:
//   npx jest "apps/frontend/src/app/(app)/integrations/social/[provider]/page.test.ts" \
//     --runTestsByPath "apps/frontend/src/app/(app)/integrations/social/[provider]/page.test.ts" \
//     --config '{"rootDir":".","testEnvironment":"node","transform":{"^.+\\.tsx?$":["ts-jest",{"tsconfig":{"jsx":"react-jsx","esModuleInterop":true,"allowSyntheticDefaultImports":true,"module":"commonjs","target":"es2020","moduleResolution":"node","isolatedModules":true}}]}}'

jest.mock('next/navigation', () => ({ redirect: jest.fn() }), {
  virtual: true,
});
jest.mock('next/headers', () => ({ cookies: jest.fn() }), { virtual: true });
jest.mock(
  '@gitroom/frontend/components/launches/continue.integration',
  () => ({ ContinueIntegration: () => null }),
  { virtual: true }
);

import { getBridgeForwardUrl } from './page';

const FBUploadProCallback =
  'https://app.fbuploadpro.com/api/auth/facebook/vinsmoke-callback';
const SajidAliCallback =
  'https://app.sajidaliai.online/api/auth/facebook/vinsmoke-callback';

describe('getBridgeForwardUrl', () => {
  it('forwards a fbuploadpro: marker state + code to FBUploadPro with code and full state preserved', () => {
    const state = 'fbuploadpro:eyJhbGciOiJIUzI1NiJ9.signed-part';
    const url = getBridgeForwardUrl(
      { code: 'AQD123facebookcode', state },
      'facebook'
    );

    expect(url).not.toBeNull();
    const parsed = new URL(url!);
    expect(`${parsed.origin}${parsed.pathname}`).toBe(FBUploadProCallback);
    expect(parsed.searchParams.get('code')).toBe('AQD123facebookcode');
    expect(parsed.searchParams.get('state')).toBe(state);
  });

  it('forwards a sajidaliai: marker state + code to the Sajid Ali white-label with code and full state preserved', () => {
    const state = 'sajidaliai:eyJhbGciOiJIUzI1NiJ9.signed-part';
    const url = getBridgeForwardUrl(
      { code: 'AQD456facebookcode', state },
      'facebook'
    );

    expect(url).not.toBeNull();
    const parsed = new URL(url!);
    expect(`${parsed.origin}${parsed.pathname}`).toBe(SajidAliCallback);
    expect(parsed.searchParams.get('code')).toBe('AQD456facebookcode');
    expect(parsed.searchParams.get('state')).toBe(state);
  });

  it('does not forward an unknown marker state (normal Vinsmoke flow)', () => {
    expect(
      getBridgeForwardUrl(
        { code: 'AQD123facebookcode', state: 'evil:signed-part' },
        'facebook'
      )
    ).toBeNull();
  });

  it('does not forward a non-marker state (normal Vinsmoke flow)', () => {
    expect(
      getBridgeForwardUrl(
        { code: 'AQD123facebookcode', state: 'vinsmoke-random-state' },
        'facebook'
      )
    ).toBeNull();
  });

  it('does not forward a marker state on a non-facebook provider', () => {
    expect(
      getBridgeForwardUrl(
        { code: 'somecode', state: 'fbuploadpro:signed' },
        'instagram'
      )
    ).toBeNull();
    expect(
      getBridgeForwardUrl(
        { code: 'somecode', state: 'sajidaliai:signed' },
        'instagram'
      )
    ).toBeNull();
  });

  it('does not forward a marker state with no code', () => {
    expect(
      getBridgeForwardUrl({ state: 'fbuploadpro:signed' }, 'facebook')
    ).toBeNull();
    expect(
      getBridgeForwardUrl({ state: 'sajidaliai:signed' }, 'facebook')
    ).toBeNull();
  });

  it('does not forward when there is no state at all', () => {
    expect(
      getBridgeForwardUrl({ code: 'AQD123facebookcode' }, 'facebook')
    ).toBeNull();
  });

  it('never forwards to a host smuggled inside the state', () => {
    // The state itself tries to name another host; the target must still be
    // exactly the allowlisted one for the marker — the smuggled host only
    // ever appears as an opaque, URL-encoded query-param value.
    const state = 'fbuploadpro:signed-part-https://evil.example/steal';
    const url = getBridgeForwardUrl(
      { code: 'AQD123facebookcode', state },
      'facebook'
    );

    expect(url).toBe(
      `${FBUploadProCallback}?${new URLSearchParams({
        code: 'AQD123facebookcode',
        state,
      }).toString()}`
    );
    expect(new URL(url!).hostname).toBe('app.fbuploadpro.com');
  });

  it('never forwards to a redirect param smuggled inside the state', () => {
    const state =
      'sajidaliai:signed-part&redirect=https://evil.example/steal';
    const url = getBridgeForwardUrl(
      { code: 'AQD456facebookcode', state },
      'facebook'
    );

    expect(url).toBe(
      `${SajidAliCallback}?${new URLSearchParams({
        code: 'AQD456facebookcode',
        state,
      }).toString()}`
    );
    expect(new URL(url!).hostname).toBe('app.sajidaliai.online');
  });
});
