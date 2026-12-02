'use strict';
// These final changes affect desktop UI only. Reuse the tested hydration
// extension so unrelated in-progress Swift files are not incorporated.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../../..');
const canonical='/Users/owen/Documents/ChatGPT/F03｜球球桌面宠物/output/喝水组件开发版-20261128/球球喝水开发版.app';
const metadata=path.join(root,'dist/hydration-dev/球球喝水开发版-darwin-arm64/build.json');
const previous=JSON.parse(fs.readFileSync(metadata));
const config=JSON.parse(fs.readFileSync(path.join(canonical,'Contents/Resources/QiuqiuWidgetBridge.json')));
if(config.hydrationOnly!==true||config.containingBundleId!=='local.xiaokun.qiuqiu.hydration-development')throw Error('Wrong component snapshot');
execFileSync('/usr/bin/codesign',['--verify','--deep','--strict',canonical]);
const artifacts={extensionPath:path.join(canonical,'Contents/PlugIns/QiuqiuCalendarWidgets.appex'),helperPath:path.join(canonical,'Contents/Helpers/QiuqiuWidgetBridge'),helperConfigPath:path.join(canonical,'Contents/Resources/QiuqiuWidgetBridge.json'),widgetCenterPath:path.join(canonical,'Contents/Resources/app.asar.unpacked/desktop-pet/native/widget-center.node'),widgetBundleId:config.widgetBundleId,appGroup:config.appGroup,urlScheme:config.urlScheme,hydrationOnly:true};
for(const field of ['extensionPath','helperPath','helperConfigPath','widgetCenterPath'])if(!fs.existsSync(artifacts[field]))throw Error('Missing tested component: '+field);
const nativeBuild=require(path.join(root,'desktop-pet/scripts/build-native-widgets'));
nativeBuild.buildNativeWidgets=(_root,options)=>{if(!options.hydrationOnly||options.bundleId!==config.containingBundleId)throw Error('Wrong component destination');return artifacts};
require(path.join(root,'desktop-pet/scripts/package-hydration-dev')).packageHydration(root).then(app=>{
 const result=JSON.parse(fs.readFileSync(metadata));result.reusedNativeBuild=previous.reusedNativeBuild || previous.buildVersion;result.nativeReuseReason='Unchanged tested hydration-only components; final patches change desktop UI and window layout only.';fs.writeFileSync(metadata,JSON.stringify(result,null,2)+'\n');console.log(app);
}).catch(error=>{console.error(error);process.exitCode=1});
