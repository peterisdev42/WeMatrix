# WeMatrix release and self-hosting

WeMatrix builds a static Vue/Vite PWA. Its JavaScript, CSS, WASM, service worker and public assets are delivered to browsers. The current client entry uses a demo Matrix service. A build using real Matrix APIs would access an independently deployed Matrix homeserver through the client-server API. No WeMatrix backend, deployment provider, container image or package publication is configured in this repository.

## Preview and public release

Use `npm ci` and `npm run build` for local builds. Preview builds include legal files and display a preview message where the source link appears on a release. Use the following process to produce a public deployment, including a public deployment of a fork.

1. Resolve the rights, dependency, asset and contribution gate findings. Run `npm run check:licensing`, `npm run audit:licensing` and the project tests on a reviewed build. Record the evidence and the generated `inventorySha256`. A successful inventory command means evidence was generated. Review each unresolved finding that affects the deployed output.
2. From the exact clean commit to be built, prepare a gzip-compressed tar archive of corresponding source. Include the project code and scripts needed to build, install, run and modify it and the required source and build inputs for applicable incorporated components. Include any deployment modifications, patched dependencies, generator inputs and applicable licenses and notices. Verify the archive can reproduce the deployed source and build inputs. An upstream default branch or a project-only Git archive may omit required material.
3. Make the archive available free of charge, without login, at a stable HTTPS URL with the full Git SHA as a path segment or the archive basename. A fork can use its own host, for example `https://downloads.example.org/<commit>/source.tar.gz`. Use a direct download URL that returns HTTP 200 without redirection. Calculate the SHA-256 of the served gzip bytes.
4. Keep the owner's release approval in a controlled file outside the clean checkout. The file must identify the exact commit and include evidence references for the four release review areas. Example structure:

    ```json
    {
      "commit": "<40-hex Git commit>",
      "archiveSha256": "<64-hex SHA-256>",
      "inventorySha256": "<64-hex SHA-256>",
      "evidence": {
        "rights": "<approved project rights review reference>",
        "thirdParty": "<resolved dependency and asset review reference>",
        "correspondingSource": "<source archive contents/build review reference>",
        "contributionGate": "<verified external contribution hold or effective gate reference>"
      }
    }
    ```

5. Build from a clean, disposable checkout with a lockfile install and the reviewed build settings. Use the same platform where the inventory was reviewed, or review the new inventory. Use absolute approval and source paths:

    ```sh
    WEMATRIX_SOURCE_URL='https://downloads.example.org/<commit>/source.tar.gz' \
    WEMATRIX_RELEASE_APPROVAL='/absolute/path/to/approved-release.json' \
      npm run build:release
    ```

    The build checks the Git revision and working tree, downloads the source anonymously, verifies its digest, and locks the dependency and asset inventory to the approved digest. The approval evidence is reviewed by the maintainer and retained privately. Keep build configuration and local overlays under review, including ignored files. Use only the successfully generated `dist/` from this release job for deployment; earlier preview output may still exist after a failed build.
6. Serve `dist/` over HTTPS. Ensure the static legal files under `licensing/<commit>/` are served as files and missing legal URLs return 404. The SPA fallback is for app routes. Test the login and Settings → About links in a clean session and with an installed PWA. Retain commit-specific legal files and corresponding source URLs for older clients and for any applicable license-required period. Workbox precaches this release's local legal files and excludes legal URLs from navigation fallback.

Public deployments of modified WeMatrix should keep the prominent source link current and satisfy applicable AGPL source and distribution requirements. Maintain the actual third-party notices as inputs change. See [the official AGPL text](../../LICENSE) and the [maintainer guide](LICENSING-MAINTAINER-GUIDE.md).

To include the upstream WASM candidate crate list in the local audit, download the [v18.9.2 Cargo.lock](https://raw.githubusercontent.com/matrix-org/matrix-sdk-crypto-wasm/d9d901fa9d54a25be986fbb87f6a3b749c83cff0/Cargo.lock) and run `WEMATRIX_CRYPTO_CARGO_LOCK=/absolute/path/to/Cargo.lock npm run audit:licensing` with Python 3.11 or newer. This verifies the upstream lock digest and adds the candidate entries. Audit builds and their source maps are written to `artifacts/licensing/audit-dist/`.
