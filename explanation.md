# SecureVault — complete explanation

This document explains the project as it is implemented in this repository. It covers what the app is for, every major technology, what each file does, and the full path a file takes from signup to decrypt.

`PROJECT_THESIS.md` describes an earlier plan (image-only vault, Mumbai testnet, mock storage). The running app is broader than that document: it encrypts any file up to 25 MB, stores ciphertext on Pinata/IPFS, and writes a checksum to the Polygon Amoy testnet.

---

## 1. What this project is

SecureVault is a single-page web application. A signed-in user picks a file and a vault password. The browser encrypts the file before any network upload. The storage service receives only ciphertext plus public parameters needed to decrypt later (salt and IV). The encryption key is never written to disk, never sent to Firebase, never sent to IPFS, and never sent to the blockchain.

The practical promise is:

- The file bytes that leave the laptop are AES-256-GCM ciphertext.
- Opening the file later requires the same vault password and the same account (because the account is mixed into key derivation).
- Losing the vault password means the file cannot be recovered. There is no password reset for the vault secret. Firebase can reset the login password; that does not restore the vault password.

There are two different passwords. Mixing them up is the most common misunderstanding.

| Password | Where it is typed | What it protects | Who can reset it |
| --- | --- | --- | --- |
| Account password | Signup and Login | Firebase login only | Firebase (email reset, if configured in the Firebase console). It is not used by the crypto code. |
| Master / vault password | The vault screen, field labeled “Master Password” | AES key for every file | Nobody. It is not stored. |

Google sign-in has no account password in this app. The user still must type a vault password to encrypt or decrypt.

---

## 2. High-level architecture

```text
Browser (trusted environment)
  React UI
  Web Crypto API  ---> AES-256-GCM key lives only in memory
        |
        | ciphertext + salt + IV + filename + userKey
        v
Pinata HTTP API  ---> pins the bundle onto IPFS, returns a CID
        |
        | CID + SHA-256(ciphertext)
        v
Polygon Amoy smart contract  ---> immutable record of that CID and hash

Firebase Authentication  ---> who is logged in (email or Google)
localStorage             ---> cache of this user's records on this browser
```

Four systems, four jobs:

1. **Browser.** Reads the file, derives the key, encrypts, decrypts, and shows or downloads the plaintext. This is the only place the real file exists.
2. **Firebase Authentication.** Creates the account and keeps a session. From the Firebase user id the app derives a public label called the user key (`UK_…`). Firebase does not store vault files.
3. **Pinata / IPFS.** Durable storage of the encrypted bundle. Pinata is a pinning service: it keeps an IPFS object online and gives back a content identifier (CID).
4. **Polygon Amoy.** A public test network. After a successful pin, the app submits the CID and the SHA-256 hash of the ciphertext. That transaction is a tamper-evident log. The chain does not hold the file and does not hold the key.

A fifth, local store sits beside these:

5. **`localStorage`.** After upload, the browser saves the record (including the ciphertext) under a key that includes the user key. Listing the vault merges this cache with a Pinata query. Decrypting on the same browser can skip the IPFS download.

---

## 3. Technologies, what each one is, and how this project uses it

### 3.1 Languages and build tools

**TypeScript.** A typed superset of JavaScript. Source files are `.ts` and `.tsx`. `tsconfig.json` targets ES2022, uses the bundler module resolution, enables JSX (`react-jsx`), and maps the `@/` import alias to the project root. `noEmit: true` means TypeScript only type-checks; Vite emits the JavaScript.

**React 19.** A UI library. The screen is a tree of components. State changes re-render the relevant parts. The app uses function components and hooks (`useState`, `useEffect`, `useRef`, `useContext`).

**React DOM.** Mounts the React tree into the `<div id="root">` in `index.html`. Entry point: `index.tsx`. `React.StrictMode` is on, so React double-invokes some setup in development to surface unsafe side effects.

**Vite 6.** The development server and production bundler. `npm run dev` starts Vite. `vite.config.ts` sets the dev server to port **3000** on host `0.0.0.0` (reachable from other devices on the network). `@vitejs/plugin-react` compiles JSX. The `@` alias points at the project root so imports like `@/lib/utils` work.

**Node package manager.** Dependencies are declared in `package.json` and locked in `package-lock.json`. Install with `npm install`.

**Scripts**

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on port 3000 with hot reload. |
| `npm run build` | Production bundle written to `dist/`. |
| `npm run preview` | Serves the production build locally. |
| `node scripts/checkWallet.js` | Prints the admin wallet address and POL balance using the RPC URL and private key from `.env`. Diagnostic only. Not part of the UI. |

### 3.2 Routing and app shell

**React Router 7** (`react-router-dom`). Client-side routes. The URL changes without a full page reload.

| Path | Component | Who can open it |
| --- | --- | --- |
| `/` | `pages/Landing.tsx` | Anyone. If already logged in, the nav shows “Go to Vault” and “Log Out”. |
| `/login` | `pages/Login.tsx` | Logged-out users. A logged-in user is redirected to `/vault`. |
| `/signup` | `pages/Signup.tsx` | Logged-out users. A logged-in user is redirected to `/vault`. |
| `/vault` | `components/Vault.tsx` | Logged-in users only. Otherwise redirect to `/login`. |

`App.tsx` wraps everything in `AuthProvider` and `BrowserRouter`. `PrivateRoute` checks `currentUser`. `PublicRoute` sends an already signed-in user away from login and signup.

### 3.3 Styling and icons

**Tailwind CSS, loaded from a CDN** in `index.html` (`https://cdn.tailwindcss.com`). Class names such as `bg-slate-950` and `rounded-xl` are the styling. There is no separate Tailwind config file in the repo. `index.css` is imported from `index.tsx` for any extra global styles.

**Inter** is loaded from Google Fonts in `index.html` and set as the body font. The page background is slate (`#0f172a`).

**lucide-react.** Icon set. Examples: `Lock`, `Shield`, `Upload`, `Camera`, `Trash2`. Icons are React components, not image files.

**class-variance-authority, clsx, tailwind-merge.** Used by the small button system. `lib/utils.ts` exports `cn()`, which joins class names and lets Tailwind classes override each other. `components/ui/button.tsx` is a button with size and style variants, built on Radix’s `Slot` (so the button styles can be applied to a child element). `components/ui/button-shiny.tsx` wraps that button for the landing-page call to action (“Secure Upload” / “Continue to Vault”).

### 3.4 Visual-only components

These do not encrypt, store, or authenticate. They are decoration.

| File | Library | Where it appears |
| --- | --- | --- |
| `components/ui/flow-field-background.tsx` | Canvas 2D (no library) | Landing page background. A particle field named `NeuralBackground`. Props used: color `#a855f7`, speed `0.8`, `particleCount` 600, `trailOpacity` 0.15. |
| `components/ui/database-with-rest-api.tsx` | `framer-motion` | Landing architecture section and the right half of the vault control panel. Animated diagram. On the vault it is labeled “ACTIVE SESSION” with circle text “SECURE”. It does not call an API. |
| `components/ui/animated-shader-background.tsx` | `three` | Present in the repo. Not imported by any page. |
| `components/ui/dot-shader-background.tsx` | `@react-three/fiber`, `@react-three/drei`, `three`, `next-themes` | Present in the repo. Not imported by any page. |

`framer-motion` is the animation library used by the diagram. The `motion` package is also listed in `package.json`; the diagram imports `framer-motion`. `@react-three/fiber` is a React renderer for Three.js. `@react-three/drei` adds helpers such as `shaderMaterial` and `useTrailTexture`. `next-themes` reads light/dark theme; only the unused dot-shader file imports it.

### 3.5 Firebase Authentication

**What Firebase Auth is.** A hosted login service. It creates users, checks passwords, issues a session, and can send a verification email. The browser talks to Google’s servers through the `firebase` JavaScript SDK.

**How this project uses it.** `lib/firebase.ts` calls `initializeApp` with the web config (API key, auth domain, project id `valt-8abe5`, and related public client fields) and exports `getAuth`. Those client fields are meant to ship in the browser. They identify the Firebase project. They are not the vault encryption key.

`context/AuthContext.tsx` is the single place the rest of the UI asks “who is logged in?”.

| Method | SDK call | Behavior in this app |
| --- | --- | --- |
| `signup(email, password)` | `createUserWithEmailAndPassword` | Creates the Firebase user. |
| `login(email, password)` | `signInWithEmailAndPassword` | Signs in. |
| `loginWithGoogle()` | `signInWithPopup` + `GoogleAuthProvider` | Google account picker (`prompt: select_account`). |
| `logout()` | `signOut` | Clears the session and sets `userKey` to null. |
| `sendEmailVerification(user)` | `sendEmailVerification` | Used by signup. |
| session listener | `onAuthStateChanged` | On every load, if a user exists, reloads the user from the server. If the account was deleted, it signs out. If the user is valid, it derives `userKey`. While this runs, the UI shows “Initializing Security Protocols…”. |

**Email signup rules** (`pages/Signup.tsx`):

- Password and confirm password must match.
- All five rules must pass: 8+ characters, one uppercase, one lowercase, one number, one special character.
- After creation, a verification email is sent and the app immediately signs the user out. They cannot enter the vault until they verify.

**Email login rules** (`pages/Login.tsx`):

- After `signIn`, the app calls `user.reload()` so `emailVerified` is fresh.
- If `emailVerified` is false, it logs the user out and shows an error telling them to check their inbox.
- Google sign-in does not run this email check. A successful Google popup navigates to `/vault`.

Firebase Authentication is not used as file storage. `getAnalytics` is initialized in `lib/firebase.ts`. The rest of the app does not read analytics events.

### 3.6 Web Crypto API (the actual encryption)

**What it is.** `window.crypto.subtle` is built into the browser. It implements standard algorithms (SHA-256, PBKDF2, AES-GCM) in native code. This project does not ship its own cipher.

All of it lives in `services/cryptoService.ts`.

#### User key — `deriveUserVaultKey(uid)`

**What it is.** A stable public label for the logged-in account.

**How it is computed.**

```text
SHA-256( "SECURE_VAULT_ZERO_PII_DOMAIN_SALT_v1" + ":" + firebaseUid )
userKey = "UK_" + first 20 hex characters of that hash
```

Example shape: `UK_a1b2c3d4e5f67890abcd`.

The fixed prefix string is a domain separation string so this hash is not identical to a bare hash of the user id. The Firebase uid is not an email. The email and display name are not written into the encrypted bundle as identity fields. The user key itself is stored in the clear (Pinata metadata, and inside the JSON bundle). Anyone who sees a bundle can see which user-key label it was tagged with. They still cannot decrypt it.

The same Firebase account always produces the same user key, on every browser. That is how a second device can find “this user’s pins”.

#### Key derivation — `deriveKey(password, userKey, salt)`

**What PBKDF2 is.** Password-Based Key Derivation Function 2. A password is a short, guessable string. AES needs a 256-bit key that looks random. PBKDF2 hashes the password many times so guessing is slow.

**Parameters used here.**

| Parameter | Value | Why |
| --- | --- | --- |
| Input | `password + ":::" + userKey` | Two users who pick the same vault password still get different AES keys. |
| Salt | 16 random bytes, new for every file | Same user and same password still produce a different key per file. Stops precomputed tables. |
| Algorithm | PBKDF2 | Standard stretching function available in Web Crypto. |
| Hash | SHA-256 | The hash PBKDF2 iterates. |
| Iterations | 600,000 | Matches the count cited in the thesis as the OWASP 2024 PBKDF2-SHA256 recommendation. Makes offline guessing expensive. |
| Output | AES-GCM key, 256 bits | The key `encrypt` and `decrypt` actually use. |
| Extractable | `false` | JavaScript cannot export the raw key bytes. |

600,000 iterations run on the main thread. Encrypt and decrypt of a new file therefore pause the UI for a noticeable moment. The button text during that time is “Deriving Key & Encrypting…”.

#### Encryption — `encryptFile(file, password, userKey)`

**What AES-GCM is.** Advanced Encryption Standard in Galois/Counter Mode. AES provides confidentiality. GCM also produces an authentication tag. If one bit of the ciphertext, IV, or tag is changed, `decrypt` throws. The app then shows a failure instead of a corrupted file.

Steps, in order:

1. Reject the call if `userKey` is missing.
2. Draw 16 random bytes with `crypto.getRandomValues` — the salt.
3. Derive the AES key.
4. Draw 12 random bytes — the IV (nonce). GCM wants a 96-bit IV that is unique for that key. A fresh random IV per file is how this app gets uniqueness.
5. Read the file with `file.arrayBuffer()`.
6. `crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, fileBytes)`.
7. SHA-256 the ciphertext. Hex-encode it. This is the integrity hash stored beside the CID.
8. Return:
   - `encryptedData`: ciphertext (including the GCM tag) encoded as Base64.
   - `metadata`: Base64 salt, Base64 IV, MIME type, original file name, original size in bytes.
   - `hash`: the hex SHA-256.

**Salt and IV are not secrets.** They are stored next to the ciphertext on purpose. Decryption is impossible without them, and publishing them does not reveal the password. The password and the AES key are the secrets.

**MIME type.** `file.type` from the browser, or a fallback from the extension (`getMimeTypeFromFileName`). That type is later used only to build the decrypted `Blob` so the browser knows whether to treat the bytes as a PNG, a PDF, and so on. The type string is not encrypted.

**Base64 helpers.** `bufferToBase64` encodes in 32 KB chunks. A single `String.fromCharCode(...hugeArray)` can blow the call stack. Chunking is why files up to the 25 MB limit can be encoded. IPFS still receives a JSON text file, so the stored object is larger than the original (Base64 expands bytes by about 4/3, plus JSON overhead).

#### Decryption — `decryptFile(encryptedDataBase64, metadata, password, userKey)`

1. Decode salt, IV, and ciphertext from Base64.
2. Derive the key again with the same password, user key, and salt. The function is deterministic: same inputs, same key.
3. `crypto.subtle.decrypt` with AES-GCM and the stored IV.
4. Wrap the plaintext in a `Blob` using the stored MIME type.
5. Return `URL.createObjectURL(blob)`. That URL is valid in this tab only. It is not uploaded.

Any failure (wrong password, wrong user key, truncated ciphertext, flipped bit) is caught and rethrown as “Invalid password or user key unauthorized for this data.” AES-GCM does not tell the attacker which of those cases happened.

#### Password strength meter — `calculatePasswordStrength`

This is a UI hint, not a second KDF. Score starts at `length * 4`, adds points for uppercase, lowercase, digits, and symbols, subtracts points if the string starts with `password` or `12345`, and is clamped to 0–100.

| Score | Label | Bar color |
| --- | --- | --- |
| under 30 | Weak | red |
| under 60 | Fair | yellow |
| under 80 | Good | blue |
| 80 and above | Strong | green |

On upload, a score below 30 opens a confirm dialog. The user can continue anyway. The meter does not block a weak password.

#### File helpers in the same module

`formatFileSize` prints bytes, KB, or MB.

`getFileCategory` maps MIME type or extension to one of: `image`, `pdf`, `word`, `excel`, `powerpoint`, `text`, `archive`, `general`. The vault uses that only to pick an icon and a label.

### 3.7 Pinata and IPFS

**What IPFS is.** InterPlanetary File System. Content is addressed by a hash of the bytes, called a CID (content identifier). The same bytes always yield the same CID. Asking the network for that CID returns those bytes. IPFS does not know that the bytes are a SecureVault bundle.

**What Pinata is.** A hosted pinning service with an HTTP API. “Pinning” tells Pinata to keep the object available. This app does not run a local IPFS node and does not use `ipfs-http-client`. It uses `fetch` against Pinata’s REST API.

**Credential.** `VITE_PINATA_JWT` in `.env`. Vite exposes variables that start with `VITE_` to the browser. The JWT is therefore inside the frontend bundle. That is how the browser can upload without a backend. It also means anyone who can load the app can extract that token and call Pinata as this project. The token is an operational secret, separate from the user’s vault password.

**Upload** — `uploadRecord` in `services/storageService.ts`:

1. Build a JSON object:

```json
{
  "encryptedData": "<base64 ciphertext>",
  "metadata": {
    "iv": "<base64>",
    "salt": "<base64>",
    "mimeType": "image/png",
    "fileName": "passport.png",
    "fileSize": 2048000
  },
  "hash": "<sha256 hex of ciphertext>",
  "userKey": "UK_…"
}
```

2. Wrap it in a `File` named `secure_record_<timestamp>.json`.
3. `POST https://api.pinata.cloud/pinning/pinFileToIPFS` as `multipart/form-data` with header `Authorization: Bearer <JWT>`.
4. Pinata metadata attached to the pin:

```json
{
  "name": "SecureVault_<first 10 chars of userKey>_<timestamp>",
  "keyvalues": {
    "type": "encrypted_bundle",
    "userKey": "UK_…",
    "hash_integrity": "<sha256 hex>"
  }
}
```

`pinataOptions.cidVersion` is `1` (CIDv1).

5. The response field `IpfsHash` is the CID. Despite the field name, for CIDv1 this is a CID string such as `bafybei…`, not a raw SHA-256.

**List** — `fetchRecords(userKey)`:

1. Read this browser’s cache.
2. `GET https://api.pinata.cloud/data/pinList?status=pinned&metadata[keyvalues]={"userKey":{"value":"<userKey>","op":"eq"}}`.
3. Merge by CID. Local rows win if both exist, because they already contain the ciphertext. A pin that exists only in the cloud becomes a placeholder: correct CID, user key, pin time, and hash from Pinata metadata, but empty `encryptedData`. The card then shows “Cloud Only (IPFS)”.
4. Sort newest first.

If the Pinata list call fails, the function keeps the local cache and logs a warning.

**Download one bundle** — `hydrateRecordFromIPFS(cid, expectedUserKey)`:

`GET https://gateway.pinata.cloud/ipfs/<cid>`, parse JSON, and refuse it if `json.userKey` is set and does not equal the logged-in user key. Then return `encryptedData` and `metadata`.

**Delete** — `deleteRecord`:

Removes the row from this user’s `localStorage` after checking the stored owner matches the user key. Then `DELETE https://api.pinata.cloud/pinning/unpin/<cid>`. Unpin failure is only a warning. Unpinning asks Pinata to stop storing it. It does not erase copies that other IPFS nodes may already have, and it does not delete the blockchain transaction.

**Clear local view** — `clearVault(userKey)` deletes the `localStorage` entry only. Pins remain. The UI copy says cloud data can be synced again. The refresh button calls `loadRecords`, which is this Pinata-plus-cache merge. The button tooltip says “Sync from Blockchain”, but the function it calls does not read the contract.

### 3.8 Blockchain — Polygon Amoy and ethers.js

**What a blockchain is, in this project.** A shared ledger. Once a transaction is confirmed, changing that record means convincing the network to rewrite history. SecureVault uses that property for a checksum log, not for storing the file and not for login.

**What Polygon Amoy is.** Polygon’s public test network. Chain id **80002**. The token used for fees is testnet POL, not mainnet MATIC and not real money. The thesis text says “Mumbai”. The code’s RPC list and `staticNetwork: 80002` are Amoy. Mumbai is retired.

**What ethers.js v6 is.** A library that speaks Ethereum JSON-RPC: build a wallet from a private key, encode a contract call, estimate gas, send a transaction, wait for a receipt, and call view functions. Imported as `ethers` in `services/web3Service.ts`.

**What a smart contract is here.** A program already deployed at `VITE_CONTRACT_ADDRESS`. The Solidity source is not in this repository. The app knows the contract only through a hand-written ABI fragment:

- `addFile(string _cid, string _fileHash)` — state-changing. Costs gas.
- `getMyFiles()` — read-only. Returns `SecureVault.FileData[]`, each item `{ cid, fileHash, timestamp }`. `timestamp` is a unix time in seconds. The client multiplies by 1000 to get milliseconds.

**Who signs.** Not the user’s MetaMask. `VITE_ADMIN_PRIVATE_KEY` builds an `ethers.Wallet`. Every `addFile` is sent by that one admin wallet. Consequences:

- Users do not need a wallet or testnet POL.
- The admin wallet must hold enough POL or `addFile` fails with an insufficient-funds error.
- On-chain, every file is “owned” by the admin address, because `getMyFiles` is whatever the contract returns for `msg.sender`. The app does not currently call `fetchFromBlockchain` when drawing the vault. User separation on the chain is not implemented in the UI. User separation that does work is the Pinata `userKey` filter, the user key inside the JSON, and the per-user `localStorage` key.
- The private key is loaded into the frontend (`import.meta.env`). Anyone who obtains the built JavaScript can spend that wallet’s POL and call `addFile`. This is a demo/admin-relayer pattern, not a user-held key.

**RPC failover.** `executeWithRpcFallback` tries, in order: `VITE_RPC_URL`, `https://polygon-amoy-bor-rpc.publicnode.com`, `https://polygon-amoy.drpc.org`. Duplicates are removed. The provider is constructed with `{ staticNetwork: true }` so ethers does not send an extra `eth_chainId` probe. The first endpoint that completes the operation wins.

**What `addToBlockchain` does.**

1. Log the wallet address and POL balance.
2. `estimateGas` for `addFile(cid, fileHash)` and log gas units, gas price, and estimated POL cost. An insufficient-funds estimate throws before sending.
3. Send `addFile`, log the transaction hash, `tx.wait()` until it is mined, return the hash.

**Failure policy.** In `uploadRecord`, the blockchain call is inside its own try/catch. If it throws, the error is logged as “Blockchain mint warning” and the function still returns success, because the file is already pinned. The vault can work with IPFS alone. The on-chain checksum is best-effort.

`fetchFromBlockchain` exists and maps the contract array into `{ cid, fileHash, timestamp }`. `storageService.ts` imports it and never calls it.

`scripts/checkWallet.js` loads `.env` with `dotenv`, connects to `VITE_RPC_URL`, and prints a shortened private key, the address, and the POL balance. It does not send a transaction.

### 3.9 Browser storage and camera

**localStorage.** A origin-scoped key/value store that survives reloads. Key pattern: `secure_vault_ledger_<userKey>`. Value: JSON array of `VaultRecord`. It is not encrypted again. On a shared computer, someone with access to that browser profile can read the ciphertext, salt, IV, filename, and hash. They still need the vault password to decrypt. “Delete Local Storage” in the vault calls `clearVault` and clears React state. It does not unpin IPFS.

**MediaDevices / camera.** `navigator.mediaDevices.getUserMedia({ video: true })` opens the webcam. A modal shows the `<video>`. Capture draws the current frame onto a hidden `<canvas>`, `toBlob` produces a PNG, and that PNG becomes a `File` named `camera_capture_<timestamp>.png`. The stream tracks are stopped when the modal closes. `metadata.json` declares a `camera` frame permission for hosted preview environments. The browser still prompts the user.

**Clipboard.** The copy button writes `userKey` with `navigator.clipboard.writeText`.

**Blob URLs.** `URL.createObjectURL` turns a `Blob` or a local image `File` into a temporary `blob:` URL for `<img>`, “Open”, and “Download”. The selected-image preview revokes its URL when the selection changes. Decrypted URLs are held in React state until the record is removed or the page is left.

### 3.10 Environment variables

`.env` is gitignored. Names the code reads:

| Name | Read by | Purpose |
| --- | --- | --- |
| `VITE_PINATA_JWT` | `storageService.ts` | Pinata Authorization bearer token. |
| `VITE_CONTRACT_ADDRESS` | `web3Service.ts` | Deployed contract address. |
| `VITE_ADMIN_PRIVATE_KEY` | `web3Service.ts`, `scripts/checkWallet.js` | Signs `addFile`. |
| `VITE_RPC_URL` | `web3Service.ts`, `scripts/checkWallet.js` | First JSON-RPC endpoint. |
| `GEMINI_API_KEY` | `vite.config.ts` only | Injected as `process.env.API_KEY` and `process.env.GEMINI_API_KEY`. No application source reads those. Leftover from the Vite template. |

Do not commit `.env`. Do not paste those values into documentation or screenshots.

---

## 4. Repository map

| Path | Role |
| --- | --- |
| `index.html` | HTML shell, Tailwind CDN, Inter font, `#root`. |
| `index.tsx` | Mounts `<App />`. |
| `index.css` | Global CSS imported at startup. |
| `App.tsx` | Auth provider, router, public and private routes. |
| `types.ts` | `EncryptedMetadata`, `VaultRecord`, `VaultState`, `DecryptedFile`. |
| `context/AuthContext.tsx` | Firebase session and `userKey`. |
| `lib/firebase.ts` | Firebase init. |
| `lib/utils.ts` | `cn()` className helper. |
| `services/cryptoService.ts` | User key, PBKDF2, AES-GCM, strength meter, file-type helpers. |
| `services/storageService.ts` | Pinata upload, list, hydrate, unpin, local cache. |
| `services/web3Service.ts` | ethers.js, Amoy, `addFile` / `getMyFiles`. |
| `pages/Landing.tsx` | Marketing page. |
| `pages/Login.tsx` | Email login, verification gate, Google login. |
| `pages/Signup.tsx` | Account creation, password rules, verification email. |
| `components/Vault.tsx` | The product: password, upload, camera, list, decrypt, delete. |
| `components/ui/*` | Buttons, landing background, animated diagram, two unused shader backgrounds. |
| `scripts/checkWallet.js` | Wallet balance check. |
| `vite.config.ts` | Port, React plugin, `@` alias, unused Gemini define. |
| `metadata.json` | App name, description, camera permission hint. |
| `PROJECT_THESIS.md` | Earlier architecture write-up. Useful background. A few deployment details are out of date. |
| `README.md` | Currently only the words “style remain”. |
| `.gitignore` | Ignores `node_modules`, `dist`, logs, and `.env`. |

### Data types (`types.ts`)

`EncryptedMetadata`: `iv`, `salt`, `mimeType`, optional `fileName`, optional `fileSize`.

`VaultRecord`:

| Field | Meaning |
| --- | --- |
| `id` | `crypto.randomUUID()` created in the browser when the record is built. Not the chain id. A cloud-only row gets a new UUID on each fetch, so React keys for unsynced pins can change between reloads. |
| `ipfsCid` | Pinata/IPFS content id. |
| `ownerRef` | The user key. |
| `userKey` | Same user key, stored again explicitly. |
| `timestamp` | `Date.now()` on upload, or the Pinata pin date for a cloud-only row. |
| `encryptedData` | Base64 ciphertext. Empty string until hydrated. |
| `metadata` | Salt, IV, type, name, size. Empty placeholders on a cloud-only row. |
| `hash` | SHA-256 hex of the ciphertext. |

`VaultState`: `IDLE`, `ENCRYPTING`, `UPLOADING`, `DECRYPTING`, `ERROR`, `SUCCESS`. The upload button uses `IDLE`, `ENCRYPTING`, `UPLOADING`, `ERROR`, and `SUCCESS`. Per-card decrypt uses a separate `decryptingId`, not `VaultState.DECRYPTING`.

`DecryptedFile`: `{ id, dataUrl, fileName?, mimeType?, fileSize? }`. `DecryptedImage` is an alias.

---

## 5. Full flow, start to end

### 5.1 First visit

1. Browser loads `index.html`, then `/index.tsx`.
2. `AuthProvider` subscribes to Firebase. No user: `currentUser` and `userKey` are null. Loading spinner ends.
3. Router shows `Landing` at `/`.
4. The user chooses Get Started (`/signup`) or Log In (`/login`).

### 5.2 Create an email account

1. User enters email, password, confirm password.
2. Client checks the five password rules and that the two fields match.
3. `createUserWithEmailAndPassword`.
4. `sendEmailVerification`.
5. Immediate `signOut`. Success text tells the user to open the email.
6. User clicks the Firebase link (handled by Firebase, not by a route in this repo).
7. User opens `/login`, enters the same email and account password.
8. App reloads the user, sees `emailVerified === true`, navigates to `/vault`.
9. `onAuthStateChanged` derives `userKey` from `user.uid`.

Google path: popup, then `/vault`, then the same user-key derivation. No verification email.

### 5.3 Open the vault

1. `PrivateRoute` allows the page because `currentUser` is set.
2. `Vault` reads `userKey` from context.
3. `useEffect` calls `loadRecords` → `fetchRecords(userKey)`.
4. Empty account: “Vault is empty.”
5. The header shows the user key and a copy button. A badge says “Zero PII”.

### 5.4 Encrypt and store one file

Example. Alice’s user key is `UK_a1b2c3d4e5f67890abcd`. She selects `passport.png` (2 MB) and types the vault password `Correct-Horse-Battery-9!`.

1. `handleFileSelect` rejects anything over `25 * 1024 * 1024` bytes. Images get a local preview URL. Other types get an icon from `getCategoryDetails`.
2. She can instead press Camera, allow the webcam, and capture a PNG. That PNG goes through the same size check.
3. The strength meter scores the vault password. Under 30, a confirm dialog appears.
4. Encrypt & Mint is disabled until both a file and a password exist, and while another upload is in progress.
5. Status becomes `ENCRYPTING`.
6. `encryptFile`:
   - salt = 16 random bytes, for example conceptually `9f2c…`
   - key = PBKDF2(`Correct-Horse-Battery-9!:::UK_a1b2c3d4e5f67890abcd`, that salt, 600000, SHA-256) → AES-256-GCM key
   - iv = 12 random bytes
   - ciphertext = AES-GCM(png bytes)
   - hash = SHA-256(ciphertext)
7. Status becomes `UPLOADING`. The button label is “Minting to Polygon Blockchain…”. The code path is Pinata first, chain second.
8. `uploadRecord` pins the JSON bundle. Pinata returns `bafybeiExampleCid`.
9. `addToBlockchain("bafybeiExampleCid", hash)` sends `addFile` from the admin wallet. If the wallet is empty, this step warns and the pin still counts as success.
10. A `VaultRecord` is written to `localStorage` key `secure_vault_ledger_UK_a1b2c3d4e5f67890abcd` and the list reloads.
11. Status `SUCCESS` for two seconds: “Encryption Successful. IPFS CID generated.” The file picker clears. The password field is left as the user typed it, so the next decrypt on this page can reuse it. It is only React state. Reload clears it.

Bob, with user key `UK_ffff…` and the same vault password, derives a different AES key. `decrypt` of Alice’s ciphertext fails the GCM tag.

### 5.5 Come back on the same browser

1. Firebase session restores (unless it expired or the user logged out).
2. `fetchRecords` reads localStorage. Rows already contain ciphertext, salt, and IV.
3. Alice types the vault password and presses Decrypt Content on the card.
4. `handleDecryptView` sees `encryptedData` is present, so it does not call IPFS.
5. `decryptFile` rebuilds the key and returns a blob URL.
6. If the category is `image`, the card shows the picture and a Download action on hover.
7. Otherwise it shows the type icon, the file name, and size. PDF, image, and text also get an Open link (`target=_blank`). Every decrypted card gets Download. The download name is the original file name.

Wrong password: the card shows “Incorrect password or unauthorized user key”.

### 5.6 Come back on a different browser

1. Login creates the same `userKey`, because the Firebase uid did not change.
2. `localStorage` on this browser is empty.
3. Pinata `pinList` returns pins whose keyvalue `userKey` equals Alice’s key.
4. Cards render with empty ciphertext and the badge “Cloud Only (IPFS)”. The CID and the integrity hash from Pinata metadata are visible. The file name is not, until hydration, because the name lives inside the IPFS JSON, not in the pin list mapping the UI keeps.
5. Decrypt Content calls `hydrateRecordFromIPFS`. The gateway returns the JSON. The user key inside the JSON must match.
6. Decrypt proceeds as before. The in-memory record is updated so a second click does not download again. That hydrated ciphertext is not written back to `localStorage` by the decrypt path. A later upload on this browser will cache that new record. A refresh before any new upload builds cloud placeholders again.
7. “My Data” runs the same hydrate-and-decrypt loop across every card and skips failures. It needs the vault password. It does not filter by a different account; the list is already limited to this user key. The name means “decrypt what this password can open”.

### 5.7 Delete

- Trash icon: confirm, remove that id from `localStorage`, drop it from React state, unpin the CID at Pinata.
- “Delete Local Storage”: confirm, delete the whole localStorage key for this user, clear the on-screen list. Pins stay. Refresh pulls cloud placeholders again.

### 5.8 Log out

Vault header or the landing nav calls `logout()`. `userKey` is cleared. `PublicRoute` / `PrivateRoute` send the user to login if they open `/vault`. Decrypted blob URLs die with the page.

---

## 6. What is stored where

| Data | Browser memory | localStorage | Firebase | Pinata / IPFS | Polygon |
| --- | --- | --- | --- | --- | --- |
| Account email | in the Firebase user object | Firebase SDK may cache the session | yes | no | no |
| Account password | only while typing on login/signup | no | Firebase stores a verifier, not this app | no | no |
| Vault password | React state until refresh or navigation drops it | no | no | no | no |
| AES key | non-extractable CryptoKey during one operation | no | no | no | no |
| User key `UK_…` | React state | inside cached records | no (derived from uid) | pin metadata and inside JSON | no |
| Ciphertext | yes after fetch | yes after a local upload | no | yes | no |
| Salt, IV, file name, MIME, size | yes | yes after local upload | no | yes, inside the JSON | no |
| SHA-256 of ciphertext | yes | yes | no | pin metadata `hash_integrity` and inside JSON | yes, as `fileHash` if mint succeeded |
| CID | yes | yes | no | yes | yes, if mint succeeded |
| Plaintext file | blob URL after decrypt | no | no | no | no |

The filename is readable by anyone who can fetch the CID. Encryption covers the file bytes, not the name, the type, the size, the user key, the salt, or the IV.

---

## 7. Threat model, matched to this code

| Threat | What actually happens |
| --- | --- |
| Pinata or an IPFS gateway is read | Attacker gets ciphertext, salt, IV, file name, user key, hash. Without the vault password the AES key is not recoverable from that bundle except by guessing the password against PBKDF2. |
| Password is weak | 600,000 iterations slow each guess. They do not make `password123` safe. The meter warns and still allows it. |
| Ciphertext is modified | GCM decryption throws. The stored SHA-256 will also differ if someone recomputes it, but the UI does not compare the downloaded ciphertext to `record.hash` or to the chain before decrypting. Integrity at decrypt time is the GCM tag. |
| Chain mint fails | File remains on IPFS. The vault still lists it via Pinata. There is no on-chain checksum for that file. |
| Another logged-in user | Different user key → different KDF input → decrypt fails. Pinata list is filtered by user key. Hydrate rejects a mismatched `userKey` field. |
| Admin wallet key leaks | Attacker can submit `addFile` transactions and spend the testnet POL. They cannot decrypt files with that key. |
| Pinata JWT leaks | Attacker can pin, list, and unpin using this project’s Pinata account. They still cannot decrypt. |
| Malware or a keylogger on the laptop | Sees the vault password as it is typed, and can read the decrypted blob. Out of scope; the thesis says the same. |
| Lost vault password | No escrow, no recovery question, no Shamir sharing. The ciphertext stays, and it is not decryptable. |
| Shared browser profile | localStorage holds ciphertext and metadata in the clear. |

“Zero knowledge” in this project means the operators’ storage does not receive the plaintext or the vault password, and the AES key is derived on the client. It does not mean the client bundle is free of infrastructure secrets. The Pinata JWT and the admin private key are compiled into the frontend.

---

## 8. Worked numerical picture of one encryption

These values are illustrative, to show shapes. A real run uses random salt and IV, so the ciphertext and hash change every time.

```text
File name:     passport.png
File size:     2,048,000 bytes
MIME:          image/png
Vault password: Correct-Horse-Battery-9!
User key:      UK_a1b2c3d4e5f67890abcd
KDF input:     Correct-Horse-Battery-9!:::UK_a1b2c3d4e5f67890abcd
Salt:          16 bytes, random, stored as Base64
IV:            12 bytes, random, stored as Base64
Cipher:        AES-256-GCM
KDF:           PBKDF2-SHA256 × 600,000
Hash:          SHA-256(ciphertext) as 64 hex characters
Stored object: one JSON file on IPFS
Pointer:       CID returned by Pinata
Ledger row:    addFile(cid, hash) on Polygon Amoy, admin wallet
```

Decrypt on a new laptop repeats the KDF with the password, the user key derived again from the Firebase uid, and the salt taken out of that JSON. The IV from the JSON is passed to AES-GCM. The output blob is typed `image/png` and shown in the card.

---

## 9. UI behavior details that are easy to miss

- Upload needs `file`, `password`, and `userKey`. There is no separate “create key” step. The user key already exists from login.
- The master password is one field for both encrypt and decrypt. There is no per-file password in the data model. Nothing stops the user from encrypting a later file with a different password. Files encrypted under the old password then fail until that old password is typed again. “My Data” silently skips those failures.
- Success and error banners for upload sit under the button. Decrypt errors sit on the card.
- Cloud-only cards use a dimmed style (`opacity-60`) until ciphertext is present. Presence is “this session or this cache has the bundle”, not “the user is allowed to see it”.
- The chain is not queried to verify the hash before decrypt.
- `id` for a cloud-only record is a fresh UUID every time `fetchRecords` builds the placeholder. After refresh, in-memory decrypted previews are gone anyway because blob URLs were in React state.
- Accept attribute on the file input lists common extensions and also `*/*`, so other types can be chosen. Unknown types become category `general` and MIME `application/octet-stream` if the browser does not supply one.
- Landing footer links (Privacy, Terms, GitHub) are `href="#"`. They do not navigate to documents.
- Landing feature text says the salt is “stored securely on the cloud”. In the implementation the salt is stored in the IPFS JSON in the clear, which is normal and required. “Securely” here should be read as “stored with the ciphertext”, not “stored as a secret”.

---

## 10. How to run it

1. Install Node.js and run `npm install` in this directory.
2. Create `.env` with `VITE_PINATA_JWT`, `VITE_CONTRACT_ADDRESS`, `VITE_ADMIN_PRIVATE_KEY`, and `VITE_RPC_URL`. The admin wallet needs Amoy POL for on-chain records. Uploads still pin if the chain step fails.
3. `npm run dev`.
4. Open `http://localhost:3000`.
5. Sign up, verify email, log in, set a vault password, encrypt a small file, then decrypt it.
6. Optional: `node scripts/checkWallet.js` to see whether the admin wallet has POL. That script expects `dotenv` to be resolvable; it is not listed in `package.json`, so it only runs if `dotenv` is installed separately.

Firebase configuration is already in `lib/firebase.ts`. Email verification must be enabled in that Firebase project or email signup can create a user who can never pass the login check.

---

## 11. What the thesis planned and what the code does now

| Topic | `PROJECT_THESIS.md` | Current code |
| --- | --- | --- |
| File types | Images | Any file the browser can read, capped at 25 MB, plus webcam PNG. |
| Storage | IPFS via `ipfs-http-client` (phase 4, listed as not done) | Pinata HTTP pinning, implemented. |
| Chain | Polygon Mumbai via a user-linked contract (phase 5, listed as not done) | Polygon Amoy via an admin wallet, implemented as best-effort. |
| Listing files | Query the contract for CIDs | Query Pinata by `userKey`, merge with localStorage. Contract reader is unused. |
| Key material | Password and salt | Password, user key, and per-file salt. |
| Auth | Not the focus of the thesis | Firebase email verification and Google sign-in. |

Future ideas listed in the thesis and not present in the code: Shamir secret sharing for password recovery, WebAssembly encryption, and a gas relayer that is separate from shipping the admin key in the client. The admin wallet already pays gas; the key handling is the part that does not match a production relayer.
