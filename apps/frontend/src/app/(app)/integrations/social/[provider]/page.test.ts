// Tests for the FBUploadPro forwarder in ./page.tsx.
//
// There is no test harness for this page in the repo (no test files anywhere
// in the repo, no Nx jest projects), so this runs under the root jest +
// ts-jest toolchain with the Next.js and component imports mocked out — the
// forwarder decision itself is the pure exported `getFbuploadproForwardUrl`.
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

import { getFbuploadproForwardUrl } from './page';

const FBUploadProCallback =
  'https://app.fbuploadpro.com/api/auth/facebook/vinsmoke-callback';

describe('getFbuploadproForwardUrl', () => {
  it('forwards a marker state + code to FBUploadPro with code and full state preserved', () => {
    const state = 'fbuploadpro:eyJhbGciOiJIUzI1NiJ9.signed-part';
    const url = getFbuploadproForwardUrl(
      { code: 'AQD123facebookcode', state },
      'facebook'
    );

    expect(url).not.toBeNull();
    const parsed = new URL(url!);
    expect(`${parsed.origin}${parsed.pathname}`).toBe(FBUploadProCallback);
    expect(parsed.searchParams.get('code')).toBe('AQD123facebookcode');
    expect(parsed.searchParams.get('state')).toBe(state);
  });

  it('does not forward a non-marker state (normal Vinsmoke flow)', () => {
    expect(
      getFbuploadproForwardUrl(
        { code: 'AQD123facebookcode', state: 'vinsmoke-random-state' },
        'facebook'
      )
    ).toBeNull();
  });

  it('does not forward a marker state on a non-facebook provider', () => {
    expect(
      getFbuploadproForwardUrl(
        { code: 'somecode', state: 'fbuploadpro:signed' },
        'instagram'
      )
    ).toBeNull();
  });

  it('does not forward a marker state with no code', () => {
    expect(
      getFbuploadproForwardUrl({ state: 'fbuploadpro:signed' }, 'facebook')
    ).toBeNull();
  });

  it('does not forward when there is no state at all', () => {
    expect(
      getFbuploadproForwardUrl({ code: 'AQD123facebookcode' }, 'facebook')
    ).toBeNull();
  });
});
