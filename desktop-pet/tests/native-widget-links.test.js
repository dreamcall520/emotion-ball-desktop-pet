'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { nativeWidgetAction, hydrationWidgetAction, HYDRATION_WIDGET_SCHEME } = require('../lib/native-widget-links');

test('native widget links accept only the four internal destinations', () => {
  for (const action of ['calendar', 'todos', 'connect-todos', 'connect-weather']) {
    assert.equal(nativeWidgetAction(`qiuqiu-widget://${action}`), action);
    assert.equal(nativeWidgetAction(`qiuqiu-widget://${action}/`), action);
  }
});
test('widget links cannot carry executable paths, arguments, credentials or external destinations', () => {
  for (const value of [null, '', '--calendar-preview', 'file:///tmp/app', 'https://calendar',
    'qiuqiu-widget://calendar/../../settings', 'qiuqiu-widget://calendar?path=/tmp',
    'qiuqiu-widget://user@calendar', 'qiuqiu-widget://calendar:80', 'qiuqiu-widget://todos#reset',
    'qiuqiu-widget://delete', 'qiuqiu-widget://calendar/' + 'a'.repeat(256)]) {
    assert.equal(nativeWidgetAction(value), null);
  }
});

const operationId='01234567-89ab-4cde-8f01-23456789abcd';
test('formal hydration links use the containing app scheme without accepting the development scheme',()=>{
  const scheme='qiuqiu-widget',base=scheme+'://';
  assert.deepEqual(hydrationWidgetAction(base+'hydration',scheme),{action:'open'});
  assert.deepEqual(hydrationWidgetAction(base+`hydration-add?operation=${operationId}&cup=250`,scheme),{action:'add',operationId,cup:250});
  for(const value of ['qiuqiu-hydration-development-widget://hydration',
    `qiuqiu-hydration-development-widget://hydration-add?operation=${operationId}&cup=250`,
    base+'calendar',base+'hydration?cup=250',base+`hydration-add?operation=${operationId}&cup=250&cup=330`,
    base+`hydration-add?operation=${operationId}&cup=250&path=/tmp`,base+`hydration-add?operation=${operationId}&cup=0`]) {
    assert.equal(hydrationWidgetAction(value,scheme),null,value);
  }
  for(const invalidScheme of ['https','file','qiuqiu-widget:',null,{},['qiuqiu-widget']]) {
    assert.equal(hydrationWidgetAction(base+'hydration',invalidScheme),null,String(invalidScheme));
  }
});
test('hydration uses only its fixed development scheme and an explicit add operation',()=>{
  const base=`${HYDRATION_WIDGET_SCHEME}://`;
  assert.deepEqual(hydrationWidgetAction(base+'hydration'),{action:'open'});
  assert.deepEqual(hydrationWidgetAction(base+`hydration-add?operation=${operationId}&cup=330`),{action:'add',operationId,cup:330});
  assert.deepEqual(hydrationWidgetAction(base+`hydration-add?cup=5000&operation=${operationId}`),{action:'add',operationId,cup:5000});
  for(const value of [base+'hydration?x=1',base+'hydration-add',base+'calendar',base+'hydration#add',
    'qiuqiu-widget://hydration-add?operation='+operationId+'&cup=250',
    base+'hydration-add?operation='+operationId+'&cup=0',base+'hydration-add?operation='+operationId+'&cup=5001',
    base+'hydration-add?operation='+operationId+'&cup=250&cup=330',base+'hydration-add?operation='+operationId+'&cup=250&extra=1',
    base+'hydration-add?operation=../../file&cup=250',base+'hydration-add?operation=01234567-89ab-1cde-8f01-23456789abcd&cup=250',
    base+'user@hydration',base+'hydration:81',base+'hydration/other',null, {},'file:///hydration',base+'hydration-add?operation='+operationId+'&cup=0250']) {
    assert.equal(hydrationWidgetAction(value),null,String(value));
  }
});
