import {test} from 'node:test';import assert from 'node:assert/strict';
import {makeStateEnv} from './helpers.mjs';import {mediaRelayEnabled,setMediaRelayEnabled} from '../../functions/api/_media_settings.js';
import {onRequest} from '../../functions/api/admin/dashboard.js';import {createAppSessionToken} from '../../functions/api/_app_session.js';
test('relay defaults on and its setting survives another environment instance',async()=>{const env=makeStateEnv();assert.equal(await mediaRelayEnabled(env),true);await setMediaRelayEnabled(env,false);assert.equal(await mediaRelayEnabled({...env}),false);await setMediaRelayEnabled(env,true);assert.equal(await mediaRelayEnabled(env),true);});
test('only verified owner can change media delivery and invalid values are rejected',async()=>{
 const env={...makeStateEnv(),APP_SESSION_SECRET:'media-setting-test-secret-0123456789abcdef',SEXUALSYNC_ADMIN_EMAIL:'owner@example.com'};
 async function change(provider,email,enabled){const token=await createAppSessionToken(env,{provider,email});return onRequest({env,request:new Request('https://app.test/api/admin/dashboard',{method:'POST',headers:{cookie:`sxs-session=${token}`,'content-type':'application/json'},body:JSON.stringify({action:'media-relay',enabled})})});}
 assert.equal((await change('local','owner@example.com',false)).status,403);
 assert.equal((await change('email','other@example.com',false)).status,403);
 assert.equal(await mediaRelayEnabled(env),true);
 assert.equal((await change('email','owner@example.com','false')).status,400);
 assert.equal((await change('email','owner@example.com',false)).status,200);
 assert.equal(await mediaRelayEnabled(env),false);
});
