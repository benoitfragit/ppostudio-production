"""A made-up catalog of 16 packages for the browser tests. It never goes in site/."""
import itertools

VERSION = '9.8.7'


def catalog():
    packages = []
    for product, os, arch, config in itertools.product(
            ('runtime', 'sdk'), ('windows', 'linux'), ('x64', 'x86'), ('release', 'debug')):
        number = len(packages)
        packages.append(dict(
            product=product, os=os, arch=arch, config=config, version=VERSION,
            file=f'ppostudio-{product}-{VERSION}-{os}-{arch}-{config}.{"zip" if os == "windows" else "tar.gz"}',
            size=(12 + number) * 1000000, sha256=f'{number:064x}'))
    return dict(schema=2, packages=packages)
