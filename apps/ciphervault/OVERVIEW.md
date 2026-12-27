# CipherVault — overview

CipherVault is a public, account-free web tool for encrypting and privately sharing text, files and bundles of attachments. It is aimed at operations teams and anyone who needs to pass sensitive material (vendor contracts, access codes, audit evidence, credentials) to colleagues or partners without trusting a file-sharing service with the contents.

All cryptography happens in the visitor's browser. The app has no server code and no database tables; keys, encrypted notes and an optional activity log live only in the visitor's own browser storage. Visitors share the resulting ciphertext through whatever channel they like and send the password or key separately.

Sections: Home, Encrypt (text, files, Dual Lock, self-expiring packages), Decrypt, Secure Capsule, Multi-Recipient, QR Secure Transfer, File Integrity Checker, Secure Notes, Key Manager, Local History, Settings, About & Security. English and Persian (RTL), dark and light themes.


Identity Encryption: each visitor can create a local identity (random 128-bit numeric ID plus an RSA-OAEP key pair), exchange identity cards with contacts (paste, file or QR), verify fingerprints, and encrypt text or files for one or more contacts without sharing a password. Identity and contacts live in the browser, with password-encrypted backup and recovery. A Features page lists every implemented capability.
