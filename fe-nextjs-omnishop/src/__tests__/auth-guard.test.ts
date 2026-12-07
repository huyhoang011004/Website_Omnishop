import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getAuthRedirectPath } from '../lib/auth-guard.ts';

describe('Middleware auth guard (Spec-locked)', () => {
  it('redirects /profile/info to /login when session_token is missing', () => {
    const redirect = getAuthRedirectPath('/profile/info', '', undefined);
    assert.equal(redirect, '/login?redirect=%2Fprofile%2Finfo');
  });

  it('redirects /checkout to /login with query string preserved when session_token is missing', () => {
    const redirect = getAuthRedirectPath('/checkout', '?step=payment', '');
    assert.equal(redirect, '/login?redirect=%2Fcheckout%3Fstep%3Dpayment');
  });

  it('allows /profile/info and /checkout when session_token is present', () => {
    assert.equal(getAuthRedirectPath('/profile/info', '', 'valid-token'), null);
    assert.equal(getAuthRedirectPath('/checkout', '', 'valid-token'), null);
  });

  it('allows public routes without session_token', () => {
    assert.equal(getAuthRedirectPath('/', '', undefined), null);
    assert.equal(getAuthRedirectPath('/dien-thoai', '', undefined), null);
    assert.equal(getAuthRedirectPath('/login', '', undefined), null);
  });
});
