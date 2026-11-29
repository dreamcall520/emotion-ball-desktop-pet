"""Compile/run pure synthetic hydration models; never reads a profile or App Group."""
from pathlib import Path
import json
import subprocess
import sys
import tempfile

source = Path(__file__).resolve().parents[1]
output = Path(sys.argv[1]).resolve()
output.parent.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory(prefix='qiuqiu-hydration-model-') as temporary:
    binary = Path(temporary) / 'HydrationAcceptance'
    files = ['Shared.swift', 'TodoModel.swift', 'WeatherModel.swift', 'HydrationModel.swift',
             'WidgetBridgeSync.swift', 'tests/HydrationModelAcceptance.swift']
    subprocess.run(['xcrun', 'swiftc', '-parse-as-library', '-O', '-target', 'arm64-apple-macosx14.0',
                    *[str(source / name) for name in files], '-o', str(binary)], check=True)
    result = subprocess.run([str(binary)], capture_output=True, check=True)
    report = json.loads(result.stdout)
    output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'passed': report['passed'], 'total': report['total']}))
