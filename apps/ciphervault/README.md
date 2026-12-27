# CipherVault

Client-side encryption and secure sharing for text, files and multi-file capsules. Every cryptographic operation runs in the browser with the Web Crypto API. The app contains **no server functions, no API routes and no database access**: user content, passwords and keys never leave the device.

## Features
- Text & file encryption — AES-256-GCM, PBKDF2-HMAC-SHA256 (600k iterations, random 128-bit salt) or random 256-bit keys
- Streaming, chunked format (1 MiB segments) with real progress and cancellation
- Secure Capsule — messages + attachments in one encrypted package
- Multi-recipient — hybrid AES-256-GCM + RSA-OAEP-3072/SHA-256 key envelopes
- Dual Lock — two independent encryption layers
- Self-expiring packages (expiry in authenticated encrypted metadata, enforced on open)
- QR transfer (generate PNG/SVG, scan via camera or image with `jsqr`)
- SHA-256 integrity checker (streamed with `@noble/hashes`)
- Encrypted notes vault (IndexedDB), key manager with encrypted backups, local history
- English / Persian (RTL), dark / light themes, built-in engine self-test on the home page

## Package format (CVLT v1)
```
"CVLT" | 0x01 | u32 headerLen | header JSON | (u32 len | AES-GCM ciphertext+tag) × (n+1)
```
- Segment 0: encrypted metadata JSON (name, MIME type, size, created, optional expiry)
- Segments 1..n: content chunks
- IV(i) = 8-byte random per-package prefix ‖ u32(i); every package uses a fresh key, so IVs never repeat under a key
- AAD(i) = header bytes ‖ u32(i) ‖ lastFlag — header, chunk order and truncation are authenticated
- Text form: `CVLT1.` + base64url(package)

Code: `src/lib/crypto/` (`primitives.ts`, `package.ts`, `capsule.ts`) is the whole cryptographic core and is small enough to audit in one sitting.

## Project layout
```
src/lib/crypto/   cryptographic core
src/lib/          storage (IndexedDB), settings, i18n, notes vault, key backups
src/components/   UI building blocks
src/routes/       one file per section
```

See `DEPLOY.md` for hosting and GitHub notes, and `LICENSE.md` for licensing guidance.
