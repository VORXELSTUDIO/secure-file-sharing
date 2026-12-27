# Deployment & GitHub

## How this app is hosted today
CipherVault is built on Zite and published from the Zite editor (**Publish**). The published app is a set of pages and scripts served by Zite's hosting; it has no server-side code paths that touch user content — there are no server functions, API routes or database calls. All encryption happens in the visitor's browser.

## Static hosting (GitHub Pages / Cloudflare Pages)
The app is a TanStack Start project whose build is produced by the Zite platform. Its output is not a plain `index.html` + assets bundle out of the box, so dropping it onto GitHub Pages requires converting the build to a static single-page export (for example, a Vite SPA build of the same `src/` tree with a `404.html` fallback). The cryptographic core (`src/lib/crypto/`) and all UI code are framework-light and have no server dependencies, so such a port is straightforward, but it is not configured in this repository.

If you port it:
1. Create a GitHub repository and push the source (no secrets are needed — the app uses none).
2. Build a static SPA bundle (`vite build` with a SPA config) so routes like `/decrypt` fall back to `index.html`.
3. GitHub Pages: enable **Settings → Pages → Source: GitHub Actions** and deploy the build folder with the official `actions/upload-pages-artifact` + `actions/deploy-pages` workflow.
4. Cloudflare Pages: connect the repository, set the build command and output directory, and add a SPA fallback.
5. Every push to the default branch redeploys.

## Security notes for any host
- Serve only over HTTPS. Browser crypto trusts the JavaScript the host delivers.
- Do not add analytics or third-party scripts.
- Consider a strict Content-Security-Policy once the final asset hosts are known.
