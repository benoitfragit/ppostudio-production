# Website catalog v2

site/releases.json has schema 2 and a packages array that describes one version only, the newest. The release workflow of the build repository rewrites it once the archives are public. The checked-in file has an empty array: the website then shows its "coming soon" state.

A full release has 16 packages: product x os x arch x config. The website offers what the catalog holds.

| Field | Accepted values |
|---|---|
| product | runtime (the programs, nothing to build) or sdk (the runtime plus the C++ headers, libraries and examples) |
| os | windows or linux |
| arch | x64 or x86 |
| config | release or debug |
| version | Three numeric components, without v. The same for all packages |
| file | Exactly `ppostudio-<product>-<version>-<os>-<arch>-<config>`, then .zip on Windows or .tar.gz on Linux |
| size | Size of the archive in bytes, a positive integer |
| sha256 | 64 lowercase hexadecimal characters computed on the final archive |

The link is always built from the production repository, tag v plus version and the file name. No external URL can be supplied. An invalid entry, a duplicate, a second version or a file name that disagrees with the other fields rejects the entire catalog.

Each archive holds one folder with its own name minus the extension: the start instructions of the download page rely on it.

site/quality.json holds the audit of that version (schema 1: version, passed, checks). The same workflow writes it just before the catalog, and publishes neither when a check fails. Never write it by hand. The home page shows its section only when `passed` is true.

Run `node tests/downloads.test.cjs` before deployment. Review checksums independently. This catalog is not a signature. The browser comparison uses Web Crypto with a 256 MiB limit to bound memory. Test data stays in tests/stub.py, outside the published site.
