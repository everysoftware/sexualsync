import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeKvEnv } from './helpers.mjs';
import { createAppSessionToken } from '../../functions/api/_app_session.js';
import { onRequest } from '../../functions/api/admin/dashboard.js';
async function request(provider, email='owner@example.com') {
 const env={...makeKvEnv(),SELF_HOST_TARGET:'node',PUBLIC_SIGNUPS_OPEN:'1',APP_SESSION_SECRET:'admin-identity-test-secret-0123456789abcdef',SEXUALSYNC_ADMIN_EMAIL:'owner@example.com'};
 const token=await createAppSessionToken(env,{email,provider});
 return onRequest({env,request:new Request('https://app.example/api/admin/dashboard',{headers:{cookie:`sxs-session=${token}`}})});
}
test('an unverified local signup cannot acquire administrator rights using the owner email',async()=>{
 const r=await request('local');assert.equal(r.status,403);assert.match((await r.json()).error,/verify email ownership/);
});
test('a verified email-code owner may open the dashboard',async()=>{const r=await request('email');assert.equal(r.status,200);});
test('another verified email cannot open the dashboard',async()=>{const r=await request('email','other@example.com');assert.equal(r.status,403);});
