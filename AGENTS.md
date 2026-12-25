# Website scope

Keep the engine, package builds and private keys upstream. Only site/ is deployed.
Keep French and English content in sync. Use relative URLs under the project prefix.
Follow RELEASES.md. Never add mock binaries to the live catalog.
Run both checks described in README.md before opening a PR. Review the rendered pages at desktop and mobile widths.

## Pull request authority

The repository owner authorizes Codex to accept and merge its own pull requests
in benoitfragit/ppostudio-production. Review the final diff, run the checks above,
and wait for the required GitHub checks to pass. Prefer squash merging. Respect
branch protection and any required independent approvals. After a website change,
check the Pages deployment and the live site. This authorization applies only to
this repository.
