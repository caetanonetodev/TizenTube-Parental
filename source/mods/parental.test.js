import test from 'node:test';
import assert from 'node:assert/strict';
import {filterShorts} from './features/shorts.js';
import {checkPin,requirePin} from './ui/parental.js';
const data = new Map();
const store = {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
test('PIN setup, persistence, failures and lockout',async()=>{
  assert.equal(await checkPin('0123',store),false);
  assert.equal(await checkPin('0123',store,true),true);
  assert.equal(await checkPin('0123',store),true);
  for(let i=0;i<5;i++) assert.equal(await checkPin('1234',store),false);
  await assert.rejects(checkPin('0123',store),/Aguarde/);
});
test('mixed lists, reel and normal video',()=>{
  const normal={videoRenderer:{videoId:'normal'}};
  const list=[normal,{tileRenderer:{onSelectCommand:{reelWatchEndpoint:{videoId:'short'}}}},
    {reelShelfRenderer:{}},{lockupViewModel:{contentType:'LOCKUP_CONTENT_TYPE_SHORT'}}];
  filterShorts({contents:{items:list}});
  assert.deepEqual(list,[normal]);
  const play=videoId=>filterShorts({videoDetails:{videoId},streamingData:{}});
  assert.ok(play('normal').streamingData);
  assert.equal(play('short').playabilityStatus.status,'UNPLAYABLE');
});
test('direct route and canonical URL',()=>{
  const videoDetails={videoId:'abc'};
  assert.ok(!filterShorts({videoDetails,streamingData:{}},'https://youtube.com/tv#/shorts/abc').streamingData);
  assert.ok(!filterShorts({videoDetails:{videoId:'xyz'},streamingData:{},microformat:{playerMicroformatRenderer:{canonicalUrl:'https://www.youtube.com/shorts/xyz'}}}).streamingData);
});
test('remote setup, cancellation and reopening',async()=>{
  data.clear();
  let listener, count=0;
  globalThis.localStorage=store;
  globalThis.window={addEventListener:(_,fn)=>listener=fn,removeEventListener:()=>listener=null};
  globalThis.document={createElement:()=>({style:{},remove(){}}),body:{appendChild(){}}};
  const press=keyCode=>listener({keyCode,preventDefault(){},stopImmediatePropagation(){}});
  const start=()=>requirePin(()=>count++);
  start();
  for(const k of [13,39,13,13,13,37,13,39,13,13,13]) await press(k);
  assert.equal(count,1);
  start();
  for(const k of [48,48,48,48,10009]) await press(k);
  assert.equal(count,1);
  start();
  for(const k of [49,50,50,50]) await press(k);
  assert.equal(count,2);
});
test('legacy preference cannot enable Shorts',async()=>{
  globalThis.window={localStorage:{'ytaf-configuration':'{"enableShorts":true}'}};
  const {configRead,configWrite}=await import('./config.js');
  assert.equal(configRead('enableShorts'),false);
  configWrite('enableShorts',true);
  assert.equal(configRead('enableShorts'),false);
});
