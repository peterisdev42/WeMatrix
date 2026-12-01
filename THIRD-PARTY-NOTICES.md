# WeMatrix Third-Party Notices

WeMatrix uses third-party components under their respective licenses. The PWA's Open Source Licenses links include the build-generated notices. Those notices reproduce license and notice files found in the installed packages identified in the application output and the Workbox service-worker inputs.

- [Matrix JavaScript SDK](https://github.com/matrix-org/matrix-js-sdk/releases/tag/v45.2.0) supplies Matrix client code under Apache-2.0.
- [Matrix Rust Crypto WebAssembly bindings](https://github.com/matrix-org/matrix-sdk-crypto-wasm/tree/d9d901fa9d54a25be986fbb87f6a3b749c83cff0) ship as JavaScript and a WebAssembly binary. The installed wrapper declares Apache-2.0. The Rust dependency tree, binary notices, and corresponding source/build inputs require separate evidence for the exact shipped version.
- [Workbox](https://github.com/GoogleChrome/workbox) provides the service-worker runtime under MIT. The generated service worker has a separate build pipeline.
- The bundled [CSS reset](src/custom-css-reset.css) closely matches [Josh W. Comeau’s A Modern CSS Reset](https://www.joshwcomeau.com/css/custom-css-reset/). The exact redistribution terms are under review.
- Public icons and demo media are copied into the PWA. Their provenance and redistribution rights still require confirmation.

See the [deployment guide](docs/legal/DEPLOYMENT.md) for the source route and audit command.
