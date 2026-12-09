# WeMatrix PWA & WebAPK Compatibility SPEC

- Version: 1.0
- Date: 2026-12-08
- Target branch: `main` (direct commits; no feature branch required)
- Baseline: `fbff6d3d6158631dbd99e6d54d8000b73eed4c54`
- Scope: browser-native installation, manifest correctness, Android launcher integration, and cross-platform regression testing.
- Acceptance status: `PENDING_BUILD_AND_DEVICE_VALIDATION`.

## 1. Goal

Enable WeMatrix to be installable through the browser's native installation menu or share sheet, and to appear as an independently installed application in Android's app drawer when the browser, Android device and installation service support that mechanism (including conventional WebAPK). Preserve the existing pure Vue/Vite PWA architecture, fullscreen experience, Matrix client behavior, and licensing safeguards.

The application drawer is a launcher-provided list of installed apps, not the home screen shortcut grid. WebAPK is a browser/OS installation mechanism, not a new web application format or an API the site can force.

## 2. Explicit non-goals

- No in-app install button, banner, dialog, menu item, onboarding flow or installation instructions UI.
- No installation service, Pinia store, custom installation state machine or platform detection.
- No integration of `beforeinstallprompt`, `appinstalled`, `navigator.install()`, HTML `<install>`, or Android native WebAppManager.
- No TWA/APK packaging, minting server, Android Studio, native wrapper or app-store release.
- No changes to Matrix SDK, authentication, E2EE, business UI, routes, CLA, licensing policy or release approval workflow.
- No promise that every Android browser, ROM or launcher will provide WebAPK or an app drawer.

## 3. Requirements

### R01 — Single manifest (P0)

Keep `public/site.webmanifest` as the canonical manifest, referenced once from `index.html` using `%BASE_URL%site.webmanifest`. Disable the VitePWA-generated manifest with `manifest: false`. Retain automatic Service Worker generation and registration. A clean production build must contain exactly one manifest link, pointing to the actual manifest; no competing generated manifest is allowed.

### R02 — Stable identity and deployment (P0)

Retain `start_url: "./"`, `scope: "./"`, `name`, `short_name` and `display: "fullscreen"`. Root and subpath deployments must resolve start URL, scope and icons correctly. Do not hard-code `id: "/"`: the existing implicit identity derives from the resolved start URL and the repository does not prescribe a canonical hosting origin/base path. An explicit ID may be introduced only after comparing the effective manifest ID of the existing deployed app with the proposed ID at each supported deployment base. When an explicit ID is introduced, use the equivalent origin-relative path, preserve already installed identities, and document migration evidence. Until then the intentionally implicit ID is the compatibility baseline, not an installability failure.

Because earlier production builds may have exposed two manifests, record the effective manifest and computed ID of any existing deployment before upgrading. If they differ from the intended identity, do not declare migration compatibility or blindly reinstall; investigate and document the migration first.

### R03 — Icons and app metadata (P1)

Keep existing 192 and 512 pixel PNG icons and Apple touch icon. Declare ordinary icon purpose explicitly and provide maskable support using the existing 512 pixel artwork only if the complete foreground fits the centered 40%-radius safe zone and the background is opaque; otherwise generate a dedicated maskable icon from the existing artwork and update the manifest. Validate actual PNG dimensions, alpha and cropping on circular and rounded-square launchers. No logo redesign. Add an accurate app description; no unrelated manifest capabilities.

### R04 — Service Worker and hosting (P0)

Preserve `registerType: 'autoUpdate'`, existing Workbox patterns, licensing precache and licensing navigation denylist. Verify Service Worker registration, activation, scope and updates in a clean production preview and over HTTPS. Serve manifest with application/manifest+json (or valid JSON content type), PNGs with image/png, and Service Worker with JavaScript content type. Ensure the SPA fallback does not replace missing static PWA assets with HTML. Do not introduce broad runtime caching of Matrix API responses, credentials or E2EE material.

### R05 — Browser-native installation (P0)

Android Chrome: use browser menu > Add to Home screen / Install app (localized labels vary). Select installation when offered rather than Create shortcut. Browser chooses WebAPK or another supported mechanism; site does not override it. Confirm app drawer entry, system app information, cold launch without ordinary browser chrome, and system-level uninstall on a compatible reference device.

iOS/iPadOS Safari: use share menu > Add to Home Screen. Desktop Chrome/Edge and macOS Safari: use browser-provided installation commands where available. No app-specific installation UI or JavaScript installation API. On browsers without install capability, normal web use must remain unaffected.

### R06 — State and regression (P0)

On each supported platform, exercise login/demo flow, navigation, cold launch, restart, refresh, browser back handling, and update without unwanted loss of session or locally stored data. Use non-production test accounts and avoid exposing tokens. Browser and installed app storage sharing can differ by platform; record actual results rather than requiring universal sharing. Preserve existing release gates and legal links. No unrelated feature changes.

## 4. Implementation plan

1. Read the latest main and retain the existing PWA architecture.
2. Disable duplicate generated manifest; retain manually linked static manifest.
3. Improve icon metadata and app description. Keep the implicit ID until real deployment identity can be verified.
4. Run clean locked-dependency build and static production-output check. Use macOS for local automated acceptance.
5. Perform production-like HTTPS and real-device installation/update testing. Document browser/OS versions, service availability, launcher mode and test results.
6. Commit evidence to main when validated; do not claim real-device acceptance based solely on code or desktop tests.

## 5. Automated acceptance

From a clean checkout, with repository-supported Node and npm:

```sh
npm ci
npm run type-check
npm run build
node scripts/check-pwa-build.mjs
npm run test:unit -- --run
npm run test:e2e
```

The static check must fail on multiple or missing manifest links, invalid manifest, incorrect icon references/dimensions, a missing Service Worker or unintended identity changes. Verify browser DevTools Application > Manifest and Service Workers separately, including on a subpath deployment if supported. Existing licensing checks remain in effect; a preview build is not public-release approval. Run any subpath checks in a separate clean output directory to avoid contaminating a release.

## 6. Device acceptance matrix

| ID | Platform / case | Expected result | Gate |
| --- | --- | --- | --- |
| A01 | Clean production build | Exactly one manifest, correct static files and SW | P0 |
| A02 | HTTPS root/subpath | Correct URLs, MIME types and effective ID | P0 |
| A03 | Android Chrome, WebAPK-capable reference device | Install from native menu; app drawer and Android App info entry | P0 |
| A04 | Android Chrome, same device | Cold launch, fullscreen, uninstall, reinstall | P0 |
| A05 | Redmi Turbo 4 Pro / HyperOS Android 17, if available | Record actual installation mode and app drawer result; do not assume service availability | P0 for claimed support on that device |
| A06 | Android fallback / unsupported browser | Shortcut or normal browser use; no false claim of WebAPK | P1 |
| A07 | iOS/iPadOS Safari | Share-sheet installation and launch | P1 |
| A08 | Desktop Chrome/Edge, macOS Safari | Native install where supported and launch | P1 |
| A09 | Installed app update | SW update, app identity and data preserved, legal links valid | P0 |
| A10 | Android adaptive icon | No important artwork clipped; opaque background | P1 |

For conventional WebAPK, optionally compare before/after output of:

```sh
adb shell pm list packages | grep -i webapk
```

Package naming is implementation-specific. This command is supporting evidence only; the app drawer and system App info must also be checked. A shortcut is not an app-drawer pass. For other Android installation mechanisms, identify the package using Android's App info or package manager. No root or system modification required. Record unsupported environments separately rather than treating them as universal application defects.

## 7. Evidence and exit criteria

Record exact commit, build command/results, browser version, OS/ROM, launcher configuration, test URL/base path, resolved manifest ID, install outcome, app info/app drawer observation, icon screenshots, cold launch, update and uninstall results. Avoid personal data and session secrets.

- `STATIC_ACCEPTANCE_PASS`: all required static checks and build/type checks passed.
- `TECHNICAL_ACCEPTANCE_PASS`: all applicable P0 and required regression checks passed, including A03 on a compatible real Android device; failed or unavailable devices documented.
- `PENDING_BUILD_AND_DEVICE_VALIDATION`: implementation exists but build/device evidence not yet collected.
- `BLOCKED_ENVIRONMENT`: a specific device cannot provide the installation mechanism; identify device and supporting evidence. This does not establish universal failure.
- Public release approval is separate and unchanged.

Initial status: no clean production build or real-device acceptance has been executed by the GitHub editing session. The source icon was visually inspected; binary alpha and launcher masking still require verification.

## 8. References

- [Web App Manifest](https://www.w3.org/TR/appmanifest/)
- [MDN: manifest id](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id)
- [web.dev: Web app manifest](https://web.dev/learn/pwa/web-app-manifest)
- [web.dev: Installation](https://web.dev/learn/pwa/installation)
- [Vite PWA guide](https://vite-pwa-org.netlify.app/guide/)
- [WeMatrix deployment guide](legal/DEPLOYMENT.md)
