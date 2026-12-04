import {test} from 'node:test';import assert from 'node:assert/strict';import {streamProviderVideo} from '../../functions/api/_video_stream.js';
test('video relay preserves Safari byte ranges and streams a partial MP4',async t=>{
 let captured;t.mock.method(globalThis,'fetch',async(url,init)=>{captured={url,init};return new Response(new Uint8Array([0,1]),{status:206,headers:{'content-type':'video/mp4','content-range':'bytes 0-1/500','content-length':'2','accept-ranges':'bytes'}})});
 const res=await streamProviderVideo(new Request('https://app.test/api/redgifs',{headers:{range:'bytes=0-1'}}),{sd:'https://media.redgifs.com/test.mp4'});
 assert.equal(res.status,206);assert.equal(captured.init.headers.Range,'bytes=0-1');assert.equal(captured.init.redirect,'manual');assert.equal(res.headers.get('content-range'),'bytes 0-1/500');assert.deepEqual([...new Uint8Array(await res.arrayBuffer())],[0,1]);assert.equal(res.headers.get('cache-control'),'private, no-store');
});
test('relay rejects untrusted locations, redirects, HTML and invalid ranges',async t=>{
 let calls=0;t.mock.method(globalThis,'fetch',async()=>{calls++;return new Response('blocked',{status:302,headers:{location:'http://127.0.0.1/'}})});
 const req=new Request('https://app.test/api/redgifs');
 for(const source of ['http://media.redgifs.com/a.mp4','https://evil.test/a.mp4','https://media.redgifs.com.evil.test/a.mp4','https://user@media.redgifs.com/a.mp4'])assert.equal((await streamProviderVideo(req,{sd:source})).status,502);
 assert.equal(calls,0);assert.equal((await streamProviderVideo(new Request(req,{headers:{range:'bytes=0-1,4-5'}}),{sd:'https://media.redgifs.com/a.mp4'})).status,400);
 assert.equal((await streamProviderVideo(req,{sd:'https://media.redgifs.com/a.mp4'})).status,502);assert.equal(calls,1);
});
test('relay preserves unsatisfiable range and refuses an HTML upstream response',async t=>{
 const req=new Request('https://app.test/api/redgifs'); const media={sd:'https://media.redgifs.com/test.mp4'};
 t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:416,headers:{'content-range':'bytes */500'}}));
 let res=await streamProviderVideo(req,media);assert.equal(res.status,416);assert.equal(res.headers.get('content-range'),'bytes */500');
 globalThis.fetch=async()=>new Response('<html>denied</html>',{headers:{'content-type':'text/html'}});
 res=await streamProviderVideo(req,media);assert.equal(res.status,502);
});
