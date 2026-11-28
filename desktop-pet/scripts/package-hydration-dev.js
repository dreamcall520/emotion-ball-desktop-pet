'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { packager } = require('@electron/packager');
const { prepareStaging, buildPackagerOptions, findElectronZipDir, signWeatherApp } = require('./package-mac');
const { buildWeatherLocation } = require('./build-weather-location');
const { buildCalendarEvents } = require('./build-calendar-events');
const { makeIcon } = require('./make-icon');

async function packageHydration(root = path.resolve(__dirname, '../..')) {
  buildWeatherLocation(root);
  buildCalendarEvents(root);
  const options = { ...buildPackagerOptions(root, makeIcon(root), findElectronZipDir()),
    dir: path.join(root, 'desktop-pet/build/hydration-dev-staging'),
    out: path.join(root, 'dist/hydration-dev'),
    name: '球球喝水开发版', executableName: 'QiuqiuHydrationDev',
    appBundleId: 'local.xiaokun.qiuqiu.hydration-development' };
  prepareStaging(root, options.dir);
  const manifest = path.join(options.dir, 'package.json');
  fs.writeFileSync(manifest, JSON.stringify({ ...JSON.parse(fs.readFileSync(manifest, 'utf8')),
    productName: options.name, hydrationPreview: true }, null, 2) + '\n');
  const outputs = await packager(options);
  if (!outputs.length) throw new Error('未生成喝水开发版');
  const appPath = path.join(outputs[0], options.name + '.app');
  signWeatherApp(appPath);
  return appPath;
}
if (require.main === module) packageHydration().then(result => process.stdout.write(result + '\n'))
  .catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { packageHydration };
