'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function compilerFixture(script, hostArch = 'arm64') {
  const calls = [], writes = [], module = { exports: {} };
  const include = '/synthetic-node-headers';
  const requireStub = name => {
    if (name === 'node:fs') return {
      existsSync: file => file === path.join(include, 'node_api.h'),
      mkdirSync() {}, renameSync() {}, unlinkSync() {},
      writeFileSync: (file, value) => writes.push([file, value])
    };
    if (name === 'node:child_process') return {
      execFileSync(command, args) {
        calls.push({ command, args: Array.from(args) });
        return args.includes('--show-sdk-path') ? '/synthetic-sdk\n' : '';
      }
    };
    return require(name);
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../scripts', script), 'utf8'), {
    module, __dirname: path.join(__dirname, '../scripts'), require: requireStub,
    process: { platform: 'darwin', arch: hostArch, execPath: '/synthetic/node', pid: 42,
      env: { WEATHER_NODE_INCLUDE: include, PLUGIN_HOST_NODE_INCLUDE: include, WIDGET_NODE_INCLUDE: include } }
  });
  return { api: module.exports, calls, writes };
}

for (const [script, name] of [['build-weather-location.js', 'buildWeatherLocation'], ['build-plugin-host.js', 'buildPluginHost']]) {
  for (const [host, targetArch, expected] of [['arm64', undefined, 'arm64'], ['arm64', 'x64', 'x86_64'], ['x64', undefined, 'x86_64'], ['x64', 'arm64', 'arm64']]) {
    test(`${name}: ${host} host builds ${targetArch || 'its default architecture'}`, () => {
      const f = compilerFixture(script, host);
      f.api[name]('/synthetic/source', targetArch === undefined ? undefined : { targetArch });
      assert.equal(f.calls.length, 1);
      const args = f.calls[0].args;
      assert.equal(args[args.indexOf('-arch') + 1], expected);
      assert.ok(args.includes('-mmacosx-version-min=11.0'));
      assert.ok(args.includes('-DNAPI_VERSION=8'));
    });
  }
  test(`${name}: rejects unsupported architectures before compiling`, () => {
    for (const targetArch of ['ia32', 'universal', 'x86_64', '', null]) {
      const f = compilerFixture(script);
      assert.throws(() => f.api[name]('/synthetic/source', { targetArch }), /only arm64 and x64/);
      assert.equal(f.calls.length, 0);
    }
  });
}

const identity = { bundleId: 'local.example.qiuqiu', teamId: 'SUUX53KQQV', version: '1.0.4', buildVersion: '1796084073' };
for (const [targetArch, expected] of [[undefined, 'arm64-apple-macosx14.0'], ['arm64', 'arm64-apple-macosx14.0'], ['x64', 'x86_64-apple-macosx14.0']]) {
  test(`widgets: extension, helper and both native refresh compilation phases use ${targetArch || 'the unchanged default'}`, () => {
    const f = compilerFixture('build-native-widgets.js');
    const config = targetArch === undefined ? identity : { ...identity, targetArch };
    const result = f.api.buildNativeWidgets('/synthetic/source', config);
    const compilers = f.calls.filter(call => call.args[0] === 'swiftc' || call.args[0] === 'clang++');
    assert.equal(compilers.length, 4);
    for (const { args } of compilers) assert.equal(args[args.indexOf('-target') + 1], expected);
    assert.equal(compilers.filter(call => call.args.includes('-application-extension')).length, 1);
    assert.ok(result.widgetCenterPath.endsWith('/widget-center.node'));
    const info = f.writes.find(([file]) => file.endsWith('/Info.plist'))[1];
    assert.match(info, /<key>LSMinimumSystemVersion<\/key><string>14\.0<\/string>/);
    assert.match(info, /SUUX53KQQV\.local\.example\.qiuqiu/);
  });
}
test('widgets reject invalid targets at both public compilation entry points before any tool invocation', () => {
  for (const targetArch of ['ia32', 'universal', 'x86_64', '', null]) {
    const f = compilerFixture('build-native-widgets.js');
    assert.throws(() => f.api.buildNativeWidgets('/synthetic/source', { ...identity, targetArch }), /only arm64 and x64/);
    assert.throws(() => f.api.buildWidgetCenter('/synthetic/source', { targetArch }), /only arm64 and x64/);
    assert.equal(f.calls.length, 0);
    assert.equal(f.writes.length, 0);
  }
});
