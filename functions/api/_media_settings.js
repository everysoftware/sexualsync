import { getStore } from './_kv.js';
import { mutateKey } from './_state.js';
const STORE='sexualsync-runtime-settings';
export async function mediaRelayEnabled(env) {
  const settings=await getStore(env,STORE).get('media',{type:'json'});
  return settings?.relayEnabled !== false;
}
export async function setMediaRelayEnabled(env, enabled) {
  if(typeof enabled!=='boolean')throw new Error('Boolean required');
  await mutateKey(env,STORE,'media',value=>({value:{...(value||{}),relayEnabled:enabled}}));
  return enabled;
}
