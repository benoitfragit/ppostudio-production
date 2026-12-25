# Website catalog v1

The checked-in site/releases.json has schema 1 and a packages array in display order, newest first. Empty means no published binaries. Add one entry per approved archive after the release is available.

| Field | Accepted values |
|---|---|
| product | sdk or runtime |
| os | windows or linux |
| arch | x64 or x86 |
| version | Three numeric components, without v |
| file | Asset basename ending in .zip, .tar.gz, .deb or .msi. Include platform, architecture, toolchain and configuration in the filename. |
| sha256 | 64 lowercase hexadecimal characters computed on the final archive |

The link is always built from the production repository, tag v plus version and the asset basename. No external URL can be supplied. An invalid entry or duplicate version and filename rejects the entire catalog.

Run `node tests/downloads.test.cjs` before deployment. Review checksums independently. This catalog is not a signature. The browser comparison uses Web Crypto with a 256 MiB limit to bound memory. Test data must stay outside the published site.
