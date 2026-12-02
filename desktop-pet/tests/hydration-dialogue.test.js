const test = require('node:test');
const assert = require('node:assert/strict');
const { DialogueDirector } = require('../lib/dialogue');

const actions = [
  { id: 'hydration-add', label: '记一杯 250 mL' },
  { id: 'hydration-snooze', label: '10 分钟后' }
];

test('喝水提醒让出已有对白，只接受当前气泡中实际提供的一次操作', () => {
  const director = new DialogueDirector();
  const existing = director.offer('hello', 0);
  assert.ok(existing);
  assert.equal(director.offerHydration('喝口水吗？', actions, 1), null);
  const offered = director.offerHydration('喝口水吗？', [...actions, { id: 'quit', label: '退出' }], 4001);
  assert.ok(offered);
  assert.equal(offered.actions.length, 2);
  assert.equal(director.respond(existing.id, 'hydration-add', 4002), null);
  assert.equal(director.respond(offered.id, 'hydration-undo', 4002), null);
  assert.equal(director.respond(offered.id, 'quit', 4002), null);
  assert.equal(director.respond(offered.id, 'hydration-add', 4002), 'hydration-add');
  assert.equal(director.respond(offered.id, 'hydration-add', 4003), null);
});

test('喝水气泡超时/关闭/停用后不能再记杯，关闭喝水不会删除其他对白', () => {
  const director = new DialogueDirector();
  const offered = director.offerHydration('喝口水吗？', actions, 0, 15000);
  assert.equal(director.respond(offered.id, 'hydration-add', 15000), null);
  const next = director.offerHydration('喝口水吗？', actions, 15001);
  assert.equal(director.dismissHydration(), true);
  assert.equal(director.respond(next.id, 'hydration-add', 15002), null);
  const third = director.offerHydration('喝口水吗？', actions, 16000);
  director.setEnabled(false);
  assert.equal(director.respond(third.id, 'hydration-snooze', 16001), null);
  assert.equal(director.offerHydration('喝口水吗？', actions, 17000), null);
  director.setEnabled(true);
  const greeting = director.offer('hello', 18000);
  assert.ok(greeting);
  assert.equal(director.dismissHydration(), false);
  assert.equal(director.hasBubble(18001), true);
});
