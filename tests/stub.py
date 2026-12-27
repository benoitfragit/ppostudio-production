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


def audit():
    """A made-up audit, as the build writes it in site/quality.json."""
    return dict(schema=1, version=VERSION, passed=True, checks={
        'reference:Stable-Baselines3': dict(passed=True, comparisons=3), 'reference:PyTorch': dict(passed=True, comparisons=11),
        'mistakes': dict(passed=True, mistakes=4), 'export': dict(passed=True, decisions=12000),
        'reproducibility': dict(passed=True, runs=4), 'altered_model': dict(passed=True, commands=4),
        'kills': dict(passed=True, kills=120), 'damaged_files': dict(passed=True, files=3000), 'memory': dict(passed=True)})
