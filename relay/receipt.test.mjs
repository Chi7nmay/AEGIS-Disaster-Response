import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectReply } from './receipt.mjs';

const start = Object.freeze({ drill:'D1', id:'Q2', revision:1, units:['A','B'],
  expiresAt:500, history:Object.freeze([]), status:'pending' });
const packet = ['reply/1','D1','Q2',1,1,'assigned','A',400];
const read = (request, data, time=100) => inspectReply(request, JSON.stringify(data), time);

test('return is history only, even with a matching reference', () => {
  const result = read(start, packet);
  assert.equal(result.reason, 'unverified');
  assert.equal(result.history[0].verified,false);
  assert.equal(result.status, undefined);
  assert.equal(start.status,'pending');
  assert.equal(start.history.length,0);
});

test('replay, contradictory unit and delayed assignment leave history intact', () => {
  const current = {...start, history:read(start,packet).history};
  assert.equal(read(current,packet).reason,'duplicate');
  assert.equal(read(current,packet.with(6,'B')).reason,'conflict');
  const released = read(current,packet.with(4,2).with(5,'released'));
  const delayed = read({...start,history:released.history},packet.with(4,1).with(6,'B'));
  assert.equal(delayed.reason,'conflict');
  assert.equal(delayed.history,released.history);
  const onlyRelease = read(start,packet.with(4,2).with(5,'released'));
  assert.equal(read({...start,history:onlyRelease.history},packet).reason,'stale');
});

test('wrong drill, request and revision have no effect', () => {
  for (const index of [1,2,3]) {
    const result = read(start,packet.with(index,index===3?2:'other'));
    assert.equal(result.reason,'unmatched');
    assert.equal(result.history,start.history);
  }
});

test('expiry at either boundary', () => {
  assert.equal(read(start,packet,400).reason,'expired');
  assert.equal(read(start,packet.with(7,700),500).reason,'expired');
});

test('invalid, truncated and oversized input', () => {
  for (const text of ['[', 'null', '{}', JSON.stringify(packet.with(4,1.5)),
    JSON.stringify(packet.with(6,'unknown')), JSON.stringify(packet.with(0,'reply/2'))])
    assert.equal(inspectReply(start,text,100).reason,'invalid');
  assert.equal(inspectReply(start,'水'.repeat(171),100).reason,'size');
});

test('new request revision has its own sequence', () => {
  const revised = {...start, revision:2, history:read(start,packet).history};
  assert.equal(read(revised,packet).reason,'unmatched');
  const fresh = read(revised,packet.with(3,2));
  assert.equal(fresh.reason,'unverified');
  assert.equal(fresh.history.length,2);
});

test('full history and missing expiry require review or rejection', () => {
  const history = Array.from({length:32},(_,i)=>({revision:1,sequence:i+1}));
  assert.equal(read({...start,history},packet.with(4,33)).reason,'review-required');
  assert.equal(read({...start,expiresAt:undefined},packet).reason,'expired');
});
