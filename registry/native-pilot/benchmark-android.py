"""Compare the two Android pilot fixtures on the same ADB device."""

import argparse
import hashlib
import json
import re
import statistics
import subprocess
import sys
from pathlib import Path


PACKAGE = 'dev.appstudio.pilotqa'


def number(path, pattern):
    match = re.search(pattern, path.read_text(), re.MULTILINE)
    if not match:
        raise RuntimeError(f'Android metric missing in {path}: {pattern}')
    return int(match[1])


def trial_metrics(directory):
    frames = number(directory / 'android-gfxinfo.txt', r'^Total frames rendered:\s*(\d+)')
    janky = number(directory / 'android-gfxinfo.txt', r'^Janky frames:\s*(\d+)')
    if frames == 0:
        raise RuntimeError(f'Android reported no settings interaction frames in {directory}')
    before = number(directory / 'android-meminfo-before.txt', r'^\s*TOTAL PSS:\s*(\d+)')
    after = number(directory / 'android-meminfo.txt', r'^\s*TOTAL PSS:\s*(\d+)')
    return {
        'startupMs': number(directory / 'android-startup.txt', r'^TotalTime:\s*(\d+)'),
        'settingsFrames': frames,
        'jankySettingsFrames': janky,
        'jankySettingsPercent': round(janky * 100 / frames, 2),
        'lightPssBeforeKb': before,
        'lightPssAfterKb': after,
        'lightPssChangeKb': after - before,
    }


def artifact(path):
    if not path.is_file():
        raise ValueError(f'APK not found: {path}')
    with path.open('rb') as stream:
        return {
            'name': path.name,
            'bytes': path.stat().st_size,
            'sha256': hashlib.file_digest(stream, 'sha256').hexdigest(),
        }


def run_benchmark(args):
    packages = {'app-studio': args.app_studio, 'tamagui': args.tamagui}
    artifacts = {name: artifact(path) for name, path in packages.items()}
    if artifacts['app-studio']['sha256'] == artifacts['tamagui']['sha256']:
        raise ValueError('Use distinct App Studio and Tamagui APKs')
    restore = artifact(args.restore_apk) if args.restore_apk else None
    args.output.mkdir(parents=True, exist_ok=False)
    adb = [args.adb, '-s', args.serial]

    def device(*command, timeout=30):
        return subprocess.check_output([*adb, *command], text=True, timeout=timeout).strip()

    report = {
        'device': {
            name: device('shell', 'getprop', prop)
            for name, prop in {
                'model': 'ro.product.model',
                'sdk': 'ro.build.version.sdk',
                'abi': 'ro.product.cpu.abi',
                'emulator': 'ro.kernel.qemu',
            }.items()
        },
        'themeCycles': args.theme_cycles,
        'apks': artifacts,
        'trials': [],
    }
    report['device']['emulator'] = report['device']['emulator'] == '1'
    report_path = args.output / 'benchmark.json'

    def save():
        report_path.write_text(json.dumps(report, indent=2) + '\n')

    def install(path):
        print(device('install', '--no-incremental', '-r', str(path), timeout=120), flush=True)

    save()
    installed = False
    try:
        for pair in range(args.pairs):
            order = list(packages) if pair % 2 == 0 else list(reversed(packages))
            for name in order:
                print(f'Pair {pair + 1}/{args.pairs}: {name}', flush=True)
                install(packages[name])
                installed = True
                warmup = device('shell', 'am', 'start', '-W', '-S', '-n', f'{PACKAGE}/.MainActivity')
                if 'Status: ok' not in warmup:
                    raise RuntimeError(warmup)
                directory = args.output / f'{pair + 1:02d}-{name}'
                subprocess.run([
                    sys.executable, str(Path(__file__).with_name('verify-android.py')),
                    args.serial, str(directory), '--adb', args.adb,
                    '--theme-cycles', str(args.theme_cycles),
                ], check=True)
                report['trials'].append({'pair': pair + 1, 'fixture': name, **trial_metrics(directory)})
                save()
        metrics = trial_metrics(args.output / '01-app-studio')
        report['medians'] = {
            name: {
                metric: statistics.median(trial[metric] for trial in report['trials'] if trial['fixture'] == name)
                for metric in metrics
            }
            for name in packages
        }
    finally:
        if restore and installed:
            install(args.restore_apk)
            report['restoredApk'] = restore
        save()
    print(f'Benchmark report: {report_path}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('serial', help='Authorized device serial from adb devices')
    parser.add_argument('output', type=Path, help='New directory for raw measurements and medians')
    parser.add_argument('--app-studio', type=Path, required=True, help='App Studio two-screen APK')
    parser.add_argument('--tamagui', type=Path, required=True, help='Tamagui two-screen APK')
    parser.add_argument('--restore-apk', type=Path, help='Reinstall this pilot APK after testing')
    parser.add_argument('--adb', default='adb')
    parser.add_argument('--pairs', type=int, default=4)
    parser.add_argument('--theme-cycles', type=int, default=3)
    args = parser.parse_args()
    if args.pairs < 1 or args.theme_cycles < 1:
        parser.error('--pairs and --theme-cycles must be positive')
    run_benchmark(args)


if __name__ == '__main__':
    main()
