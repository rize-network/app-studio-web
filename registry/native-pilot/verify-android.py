"""Exercise the installed App Studio pilot on a portrait Android device."""

import argparse
import json
import re
import subprocess
import uuid
from contextlib import suppress
from io import BytesIO
from pathlib import Path
from time import sleep
from xml.etree import ElementTree

from PIL import Image


PACKAGE = 'dev.appstudio.pilotqa'


class UITreeUnavailable(RuntimeError):
    """Android has not published a UI tree for the current window."""


class Pilot:
    def __init__(self, adb, serial, output):
        self.command = [adb, '-s', serial]
        self.output = output
        self.remote_xml = f'/data/local/tmp/appstudio-pilot-{uuid.uuid4().hex}.xml'

    def device(self, *args):
        return subprocess.check_output([*self.command, *args], timeout=30)

    def tree(self):
        last_error = None
        for _ in range(3):
            try:
                # Bound the command on the device so a stalled dump releases
                # the automation service before the next attempt.
                dump = self.device('shell', 'timeout', '15', 'uiautomator', 'dump', self.remote_xml)
                if b'dumped to:' in dump:
                    xml = self.device('exec-out', 'cat', self.remote_xml)
                    return [
                        node for node in ElementTree.fromstring(xml).iter('node')
                        if node.get('package') == PACKAGE
                    ]
            except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as error:
                last_error = error
            sleep(0.5)
        raise UITreeUnavailable('Android did not provide a fresh UI tree') from last_error

    def find(self, predicate, description):
        last_error = None
        for _ in range(5):
            try:
                node = next((node for node in self.tree() if predicate(node)), None)
                if node is not None:
                    return node
            except UITreeUnavailable as error:
                last_error = error
            sleep(0.35)
        raise RuntimeError(f'{description} was missing from the pilot screen') from last_error

    def named(self, name, *, clickable=False):
        return self.find(
            lambda node: name in (node.get('text'), node.get('content-desc'))
            and (not clickable or node.get('clickable') == 'true'),
            name,
        )

    def tap(self, node):
        x, y = center(node)
        self.device('shell', 'input', 'tap', str(x), str(y))
        sleep(0.6)

    def enter(self, label, value):
        self.tap(self.find(
            lambda node: node.get('class') == 'android.widget.EditText'
            and node.get('content-desc') == label,
            f'{label} field',
        ))
        for character in value:
            self.device('shell', 'input', 'text', character)
            sleep(0.1)
        return self.find(
            lambda node: node.get('class') == 'android.widget.EditText'
            and node.get('content-desc') == label and node.get('focused') == 'true',
            f'focused {label} field after typing',
        )

    def notification_switch(self):
        return self.find(
            lambda node: node.get('checkable') == 'true'
            and (node.get('content-desc') == 'Notifications'
                 or node.get('class') == 'android.widget.Switch'),
            'Notifications switch',
        )

    def appearance_picker(self):
        return self.find(
            lambda node: node.get('clickable') == 'true'
            and (node_name(node, 'Appearance') or node.get('content-desc') in {
                'Appearance, System', 'Appearance, Light', 'Appearance, Dark',
            }),
            'Appearance picker',
        )

    def screenshot(self):
        return self.device('exec-out', 'screencap', '-p')

    def profile(self, command, artifact):
        data = self.device('shell', 'dumpsys', command, PACKAGE)
        (self.output / artifact).write_bytes(data)

    def run(self, cycles):
        startup = self.device('shell', 'am', 'start', '-W', '-S', '-n', f'{PACKAGE}/.MainActivity')
        if b'Status: ok' not in startup:
            raise RuntimeError(startup.decode(errors='replace'))
        (self.output / 'android-startup.txt').write_bytes(startup)

        self.named('Sign-in screen')
        (self.output / 'android-sign-in.png').write_bytes(self.screenshot())
        self.tap(self.named('Sign in', clickable=True))
        self.named('Enter a valid email address and password.')

        email = self.enter('Email', 'pilot@example.test')
        if email.get('text') != 'pilot@example.test':
            raise RuntimeError('The email field did not retain the full address')
        self.enter('Password', 'pilot-example-only')
        self.device('shell', 'input', 'keyevent', '4')
        self.tap(self.named('Sign in', clickable=True))
        self.named('Sign-in failed. Please try again.')

        self.tap(self.named('Settings screen', clickable=True))
        (self.output / 'android-settings.png').write_bytes(self.screenshot())
        _, card_y = center(self.named('Settings'))
        self.tap(self.notification_switch())
        self.device('shell', 'dumpsys', 'gfxinfo', PACKAGE, 'reset')
        self.profile('meminfo', 'android-meminfo-before.txt')
        light = self.screenshot()
        for _ in range(cycles):
            self.tap(self.appearance_picker())
            self.tap(self.named('Dark'))
            dark = self.screenshot()
            if self.notification_switch().get('checked') != 'true':
                raise RuntimeError('Notifications were reset in the dark theme')
            self.tap(self.appearance_picker())
            self.tap(self.named('Light'))
            if self.notification_switch().get('checked') != 'true':
                raise RuntimeError('Notifications were reset in the light theme')

        if brightness(light, 7 / 8, card_y) <= 150 or brightness(dark, 7 / 8, card_y) >= 70:
            raise RuntimeError('The settings card did not switch from light to dark')
        (self.output / 'android-settings-dark.png').write_bytes(dark)
        self.profile('gfxinfo', 'android-gfxinfo.txt')
        self.profile('meminfo', 'android-meminfo.txt')
        device_properties = {
            name: self.device('shell', 'getprop', prop).decode().strip()
            for name, prop in [('model', 'ro.product.model'), ('sdk', 'ro.build.version.sdk')]
        }
        (self.output / 'android-run.json').write_text(json.dumps({
            **device_properties, 'themeCycles': cycles,
        }, indent=2) + '\n')
        print(f'Android sign-in and settings passed after {cycles} dark/light cycle(s).')

    def run_components(self):
        self.tap(self.named('Components screen', clickable=True))
        checkbox = self.named('Product updates', clickable=True)
        if checkbox.get('checkable') != 'true' or checkbox.get('checked') != 'false':
            raise RuntimeError('Product updates did not expose an unchecked checkbox')
        self.tap(checkbox)
        self.find(lambda node: node_name(node, 'Product updates') and node.get('checked') == 'true', 'checked updates')
        locked = self.named('Required notices')
        if locked.get('enabled') != 'false' or locked.get('checked') != 'true':
            raise RuntimeError('Required notices did not expose a disabled checked checkbox')

        self.find(lambda node: node_name(node, 'Details') and node.get('selected') == 'true', 'selected Details tab')
        self.named('Account details')
        self.tap(self.named('Activity', clickable=True))
        self.find(lambda node: node_name(node, 'Activity') and node.get('selected') == 'true', 'selected Activity tab')
        self.named('Recent activity')

        fallback = self.named('AS')
        avatar_x, avatar_y = center(fallback)
        (self.output / 'android-components-fallback.png').write_bytes(self.screenshot())
        self.tap(self.named('Load avatar', clickable=True))
        for _ in range(5):
            updated = self.screenshot()
            with Image.open(BytesIO(updated)) as screenshot:
                if screenshot.convert('RGB').getpixel((avatar_x, avatar_y)) == (38, 79, 177):
                    break
            sleep(0.35)
        else:
            raise RuntimeError('The replacement Avatar image did not render')
        (self.output / 'android-components.png').write_bytes(updated)

        self.tap(self.named('Review settings', clickable=True))
        self.tap(self.named('Review these settings before closing.'))
        self.named('Review changes')
        (self.output / 'android-components-modal.png').write_bytes(self.screenshot())
        self.tap(self.named('Close review', clickable=True))
        self.tap(self.named('Review settings', clickable=True))
        self.named('Review changes')
        self.device('shell', 'input', 'keyevent', '4')
        self.named('Review settings', clickable=True)
        print('Android Checkbox, Tabs, Avatar and Modal passed.')


def node_name(node, name):
    return name in (node.get('text'), node.get('content-desc'))


def center(node):
    left, top, right, bottom = map(int, re.findall(r'\d+', node.get('bounds')))
    return (left + right) // 2, (top + bottom) // 2


def brightness(png, x_ratio, y):
    with Image.open(BytesIO(png)) as screenshot:
        image = screenshot.convert('RGB')
        x = int(image.width * x_ratio)
        return sum(image.getpixel((x, y))) / 3


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('serial', help='Authorized device serial shown by adb devices')
    parser.add_argument('output', type=Path, help='Local directory for QA evidence')
    parser.add_argument('--adb', default='adb', help='Path to the Android SDK adb binary')
    parser.add_argument('--theme-cycles', type=int, default=1)
    parser.add_argument('--components', action='store_true', help='Also run the Components screen checks')
    args = parser.parse_args()
    if args.theme_cycles < 1:
        parser.error('--theme-cycles must be positive')

    args.output.mkdir(parents=True, exist_ok=True)
    pilot = Pilot(args.adb, args.serial, args.output)
    try:
        pilot.run(args.theme_cycles)
        if args.components:
            pilot.run_components()
    except Exception:
        with suppress(OSError, subprocess.SubprocessError):
            (args.output / 'android-failure.png').write_bytes(pilot.screenshot())
            pilot.device('shell', 'uiautomator', 'dump', pilot.remote_xml)
            xml = pilot.device('exec-out', 'cat', pilot.remote_xml)
            (args.output / 'android-failure.xml').write_bytes(xml)
        raise
    finally:
        with suppress(OSError, subprocess.TimeoutExpired):
            subprocess.run(
                [*pilot.command, 'shell', 'rm', '-f', pilot.remote_xml],
                check=False,
                capture_output=True,
                timeout=5,
            )


if __name__ == '__main__':
    main()
