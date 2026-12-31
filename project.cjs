// Adds the notification sounds and entitlements to the Xcode project. Safe to run again.
const x=require('xcode'),fs=require('fs'),f='ios/App/App.xcodeproj/project.pbxproj',p=x.project(f);p.parseSync();
const g=p.findPBXGroupKey({path:'App'})||p.findPBXGroupKey({name:'App'}),t=p.getFirstTarget().uuid;
for(const s of ['adhan-wardi','adhan-makkah','adhan-madinah','adhan-fajr','chime']){const n=`Sounds/${s}.wav`;if(!p.hasFile(n))p.addResourceFile(n,{target:t,lastKnownFileType:'audio.wav'},g)}
if(!p.hasFile('App.entitlements'))p.addFile('App.entitlements',g,{lastKnownFileType:'text.plist.entitlements'});
const c=p.pbxXCBuildConfigurationSection();for(const k in c){const b=c[k].buildSettings;if(b&&b.PRODUCT_BUNDLE_IDENTIFIER){b.CODE_SIGN_ENTITLEMENTS='App/App.entitlements';b.TARGETED_DEVICE_FAMILY='"1,2"'}}
fs.writeFileSync(f,p.writeSync().replace(/ (fileEncoding|explicitFileType) = undefined;/g,''));
