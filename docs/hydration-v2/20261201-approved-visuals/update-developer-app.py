"""Replace only the verified hydration developer bundle; never write its profile."""
from pathlib import Path
import hashlib
import json
import plistlib
import subprocess
import sys
import time

evidence = Path(__file__).resolve().parent
canonical = Path('/Users/owen/Documents/ChatGPT/F03｜球球桌面宠物/output/喝水组件开发版-20261128/球球喝水开发版.app')
profile = Path('/Users/owen/Library/Application Support/球球喝水开发版')
candidate = Path(sys.argv[1]).resolve()
bundle_id = 'local.xiaokun.qiuqiu.hydration-development'


def run(*args):
    return subprocess.check_output(args, text=True).strip()


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def snapshot():
    result = {}
    for name in ['hydration.json', 'settings.json']:
        file = profile / name
        result[name] = {'sha256': digest(file), 'bytes': file.stat().st_size}
        if name == 'hydration.json':
            ledger = json.loads(file.read_text())
            result[name]['entryCount'] = len(ledger['entries'])
            result[name]['entriesSha256'] = hashlib.sha256(json.dumps(ledger['entries'], sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    return result


def running():
    executable = str(canonical / 'Contents/MacOS/QiuqiuHydrationDev')
    commands = subprocess.check_output(['/bin/ps', '-ax', '-o', 'command=']).decode('utf-8', errors='replace')
    return [line.strip() for line in commands.splitlines() if line.strip().startswith(executable)]


info = plistlib.loads((candidate / 'Contents/Info.plist').read_bytes())
assert info['CFBundleIdentifier'] == bundle_id
build = info['CFBundleVersion']
assert build != plistlib.loads((canonical / 'Contents/Info.plist').read_bytes())['CFBundleVersion']
assert (evidence / 'package-integrity.json').is_file()
verified = json.loads((evidence / 'package-integrity.json').read_text())
assert verified['build'] == build and not verified['failures'] and verified['strictSignature']
assert digest(candidate / 'Contents/Resources/app.asar') == verified['asarSha256']
staging = canonical.parent / ('.approved-visuals-next-' + build)
staged_app = staging / canonical.name
if staging.exists():
    assert sorted(item.name for item in staging.iterdir()) == [canonical.name]
else:
    staging.mkdir()
    run('/usr/bin/ditto', str(candidate), str(staged_app))
run('/usr/bin/codesign', '--verify', '--deep', '--strict', str(staged_app))
assert digest(staged_app / 'Contents/Resources/app.asar') == verified['asarSha256']
was_running = bool(running())
saved_positions = evidence / 'window-positions.json'
windows = json.loads(run('/tmp/qiuqiu-hydration-native-check', 'dump')) if was_running else (
    json.loads(saved_positions.read_text())['windows'] if saved_positions.exists() else [])
(evidence / 'window-positions.json').write_text(json.dumps({'windows': windows}, ensure_ascii=False, indent=2) + '\n')
if was_running:
    run('/usr/bin/osascript', '-e', 'tell application id "' + bundle_id + '" to quit')
for _ in range(40):
    if not running():
        break
    time.sleep(.2)
assert not running(), 'Developer App did not quit normally; leave the original bundle in place'
before = snapshot()
(evidence / 'immediate-pre-update-data.json').write_text(json.dumps(before, indent=2) + '\n')
assert not running(), 'Developer App restarted before replacement'
old_app = json.loads(run('/tmp/qiuqiu-hydration-trash', str(canonical)))
try:
    staged_app.rename(canonical)
except BaseException:
    Path(old_app['trash']).rename(canonical)
    raise
staging.rmdir()
run('/usr/bin/codesign', '--verify', '--deep', '--strict', str(canonical))
assert digest(canonical / 'Contents/Resources/app.asar') == verified['asarSha256']
assert snapshot() == before
run('/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister', '-f', str(canonical))
run('/usr/bin/pluginkit', '-a', str(canonical / 'Contents/PlugIns/QiuqiuCalendarWidgets.appex'))
run('/usr/bin/open', str(canonical), '--args', '--hydration-settings', '--remote-debugging-port=9384')
receipt = {'build': build, 'app': str(canonical), 'asarSha256': verified['asarSha256'], 'strictSignature': True,
           'wholeAppReplacement': True, 'oldApp': old_app, 'entryCountBefore': before['hydration.json']['entryCount'],
           'appWasRunning': was_running, 'windowPositionsCaptured': len(windows),
           'windowPositionsRetainedFromPreparedUpdate': not was_running and bool(windows)}
(evidence / 'update-receipt.json').write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(receipt, ensure_ascii=False))
