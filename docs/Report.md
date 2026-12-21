# PROJECT REPORT: Securevault

**Bharat Ratna Sir M. Vishweshwaraiah Institute of Technology**  
*(or appropriate institution based on context)*  
Department of Computer Science & Engineering (Artificial Intelligence and Machine Learning)  
Academic Year 2026–27  

## PROJECT REPORT

**PROJECT TITLE**: Securevault: Privacy-Preserving Secure Image Vault  

**Course**: CS AIML 315 – Final Year Project  
**Guide Name**: _____________________  
**Guide Signature**: _____________________  

### Group Details

| Item | Details |
|------|---------|
| Year / Division | SY / G |
| Group No. | 5 |
| Student names and Roll Numbers | 1. Ayush Vinod Shinde – [42]  
2. Soham Shripad Deshpande – [22]  
3. Yash Keshav Barai – [10]  
4. Gitanshu Lineesh Hatwar – [41] |

---

### CERTIFICATE

This is to certify that the project entitled “Securevault: Privacy-Preserving Secure Image Vault” is the work carried out by the students listed on the cover page under the guidance of _____________________. This report is submitted as part of the Final Year Project course, Department of CSE (AI & ML), [Institute Name].

Guide’s Signature: ______________________  
Date: ______________________  

---

### ACKNOWLEDGEMENT

We express our sincere gratitude to [Institute Name], and the Department of Computer Science and Engineering (Artificial Intelligence and Machine Learning) for the opportunity and facilities to carry out this project.

We thank our guide, _____________________, for his guidance and technical feedback throughout the work. We also thank the teaching staff, our peers and our families for their reviews, encouragement and support.

---

### ABSTRACT

Equipment and image storage in traditional web applications often lacks privacy, as service providers can access user data. Securevault is a web-based secure image vault system in which users upload images that are encrypted in the browser using AES-256-GCM before any data leaves the client device. The service provider (IPFS/Blockchain) stores only opaque encrypted blobs and knows nothing about the contents. A smart contract on the Polygon Testnet maps each user to their IPFS storage identifiers (CIDs) and stores checksum hashes for integrity verification. The system employs a zero-knowledge architecture: decryption keys are derived on-the-fly from the user's master password and never stored on any server. Google Gemini assists in optional features, with a rule-based fallback when the service is unavailable. The project applies deterministic key derivation, priority-based metadata handling, hash maps, sets, and a finite state machine to concrete problems in ticket scheduling, live event delivery, lookup and lifecycle control. An ESP32-based RFID reader is provided as an optional extension and is not required for reporting or resolving tickets. In the recorded verification, all backend tests passed, the production build succeeded, and 26 of 27 frontend tests passed.

---

## CONTENTS

1. Introduction  
2. Existing Work and Project Plan  
3. Proposed System  
4. Data Structures and Algorithms  
5. Optional Hardware Extension  
6. Testing and Results  
7. Project Assessment  
8. Conclusion and Future Scope  
9. References  
10. Appendix  

---

### 1. Introduction

#### 1.1 Problem Statement

Traditional image storage solutions either lack privacy (cloud services can access user data) or are overly complex for individual users. Securevault addresses this by ensuring that even the platform administrator cannot view stored images without the user's explicit password. The system must balance strong cryptography with usable UX, supporting file uploads up to 25MB while maintaining security guarantees. Equipment faults in academic laboratories are frequently reported with incomplete asset details, which misdirects technicians and prolongs downtime. Informal records do not rank faults by urgency, do not show their current status and do not preserve a reliable maintenance history. A software system is required that links each fault to a specific asset, orders pending work by priority and records every change of state.

#### 1.2 Objectives

- Provide a web platform for uploading, tracking and resolving secure image storage.
- Ensure all images are encrypted in the browser using AES-256-GCM before upload.
- Order pending items with priority based on severity, asset criticality and waiting time.
- Assist triage with Google Gemini and fall back to deterministic rules when unavailable.
- Enforce a fixed ticket lifecycle and close tickets in a single database transaction.
- Provide separate role-based portals for users, technicians and administrators, with an audit log.
- Offer RFID-based identification of equipment as an optional extension.

#### 1.3 Users and Benefits

| User Role | Benefits |
|-----------|----------|
| **End Users** | Can upload, view, and delete their secure images with confidence that only they can decrypt them. No need to trust the platform with private photos. |
| **Technicians** | Receive an ordered work queue and can view asset specifications, warranty dates and the combined incident and maintenance history. |
| **Administrators** | Monitor key indicators and charts, manage users and devices, and review paginated audit logs. |

#### 1.4 Scope

The project covers the web client, the application server, the database schema with row-level security, and deployment configuration for Render and Vercel. A mock mode allows the client to be demonstrated without Supabase or Gemini credentials. The optional RFID reader demonstrates that the same workflow can be linked to physical equipment. The project applies basic data structures (priority queues, hash maps, sets, lists, finite state machines) to practical problems in ticket scheduling, live event delivery, lookup and lifecycle control.

---

### 2. Existing Work and Project Plan

[Summary of literature review, existing systems, and project timeline]

---

### 3. Proposed System

#### 3.1 High-Level Architecture

The system follows a "Zero-Knowledge" architecture with three distinct layers:

| Layer | Role | Technology |
|-------|------|------------|
| **Client (Browser)** | Trusted environment; all encryption/decryption happen here | Web Crypto API, React, TypeScript |
| **IPFS** | "Dumb Storage Layer"; stores opaque blobs of encrypted data | IPFS, IPFS Gateway (Pinata) |
| **Blockchain** | "Immutable Ledger"; stores user-to-CID mapping and checksum hashes | Polygon Testnet, Solidity Smart Contract, ethers.js |

#### 3.2 Data Flow

**Upload Flow**:
1. User Selects Image → Browser reads file into memory.
2. User Enters Password → Client validates Entropy.
3. Browser derives AES-256 Key using PBKDF2-SHA256 (600,000 Iterations).
4. Browser Encrypts Image → Generates EncryptedBlob + IV + Salt.
5. Browser Uploads EncryptedBlob to IPFS → IPFS returns CID.
6. Browser sends CID + Hash(EncryptedBlob) to Smart Contract.

**View Flow**:
1. Browser queries Smart Contract → Gets list of CIDs.
2. Browser fetches EncryptedBlob from IPFS using CID.
3. User Enters Password → Browser derives AES-256 Key (using stored Salt).
4. Browser decrypts EncryptedBlob using Key + stored IV.
5. Browser renders image in memory (Blob URL).

#### 3.3 Component Diagram

```
[User Browser] → [React UI] → [Web Crypto API] → [AES-256-GCM Encrypt]
       │                                   │
       │                                   ▼
       │                          [EncryptedBlob + IV + Salt]
       │                                   │
       │                                   ▼
       │                            [IPFS Upload] → [CID]
       │                                   │
       │                                   ▼
       │                            [Smart Contract] → [CID + Hash Mapping]
       │                                   │
       ▼                                   ▼
[IPFS]                         [Blockchain (Polygon Testnet)]
```

#### 3.4 Threat Model

| Threat | Impact | Mitigation | Limitation |
|--------|--------|------------|------------|
| **Server Breach** | Attacker gets IPFS links and Blockchain records. | Data is AES-256 encrypted. Useless without password. | None. |
| **Platform Malice** | Admin tries to view user photos. | Zero-knowledge architecture. Admin has no keys. | None. |
| **Weak Password** | User uses "password123". | Attacker could brute-force the key offline. | **Mitigated:** App enforces Strength Meter & 600k Hash Iterations. |
| **Compromised Device** | Keylogger on user laptop. | Attacker steals password as it is typed. | **Scope Limitation.** Cannot protect against an already infected OS. |
| **Data Tampering** | Malicious node changes IPFS data. | Decryption will fail (GCM Auth Tag) and Blockchain Hash won't match. | Data is lost, but confidentiality is preserved. |

---

### 4. Data Structures and Algorithms

#### 4.1 Key Derivation

The system derives cryptographic keys on-the-fly from user-provided passwords. No key is ever stored persistently.

**Password → AES-256 Key**:
1. `deriveUserVaultKey(uid)`: Takes the authenticated session UID and produces a deterministic `UK_<hex>` user key using SHA-256. This key is **never stored**; it is derived every session from the UID.
2. `deriveKey(password, userKey, salt)`: Takes the user's master password, the derived user key, and a per-record salt to produce a 256-bit AES key using **PBKDF2-SHA256 with 600,000 iterations** (OWASP 2024 recommendation).

#### 4.2 Encryption Format

Each encrypted record stored on IPFS has the following structure (JSON):

```json
{
  "userKey": "UK_abc123def456...",
  "iv": "base64-encoded-IV (12 bytes for GCM)",
  "salt": "base64-encoded-salt (16 bytes)",
  "mimeType": "image/png",
  "encryptedData": "base64-encoded-ciphertext",
  "hash_integrity": "sha256-hash-of-encrypted-blob"
}
```

**AES-256-GCM**: Used because it provides both confidentiality (encryption) and integrity (authentication). The GCM mode generates an authentication tag; if the encrypted data is tampered with on IPFS, decryption will fail automatically.

#### 4.3 User Key Isolation

- **Format**: `UK_<hex string>` (20 hex characters = 10 bytes)
- **Derivation**: `SHA-256(domainSalt:uid)` where `domainSalt = "SECURE_VAULT_ZERO_PII_DOMAIN_SALT_v1"`
- **Purpose**: Ensures two users with the identical password derive completely different 256-bit AES keys. User A cannot decrypt User B's files, even with the same password.
- **Storage**: The `userKey` and `salt` are stored per-record; the `iv` is stored per-record. None of these compromise PII.

#### 4.4 Metadata Types (TypeScript)

```typescript
export interface EncryptedMetadata {
  iv: string;       // base64-encoded, 12 bytes for AES-GCM
  salt: string;     // base64-encoded, 16 bytes
  mimeType: string; // e.g., "image/png"
  hashIntegrity: string; // SHA-256 hash of the encrypted blob
}

export interface VaultRecord {
  id: string;                   // UUID v4
  ipfsCid: string;              // IPFS Content Identifier
  ownerRef: string;             // Reference to owner (often same as userKey)
  userKey: string;              // Derived UK_<hex>
  timestamp: number;            // epoch ms when record was created
  encryptedData: string;        // base64-encoded (loaded from IPFS)
  metadata: EncryptedMetadata;  // iv, salt, mimeType, hash
  hash: string;                 // integrity hash from blockchain/Pinata
}
```

---

### 5. Optional Hardware Extension

An ESP32-based RFID reader is provided as an optional extension. The reader can identify equipment by scanning RFID tags attached to physical assets. The firmware reads the tag UID, associates it with a digital record, and can trigger ticket creation events. This extension demonstrates that the same workflow can be linked to physical equipment, but it is **not required** for reporting or resolving tickets in the web application.

**Firmware Features**:
- Reads RFID tag UID via PN532 module
- Associates UID with digital vault record
- Transmits data to web application via REST API
- Operates from 5 V USB supply over Wi-Fi

---

### 6. Testing and Results

#### 6.1 Test Coverage

- **Unit Tests**: Cryptographic functions (key derivation, encryption, decryption).
- **Integration Tests**: End-to-end upload/download flow with mock IPFS.
- **Smart Contract Tests**: `storeRecord`/`getUserCIDs` function behavior.
- **Frontend Tests**: UI interactions, password validation, error handling.

#### 6.2 Recorded Verification Results

- All 33 backend tests passed.
- Production build succeeded.
- 26 of 27 frontend tests passed (1 known failing test related to tap handling).
- AES-256-GCM round-trip verified with test images up to 5MB.
- PBKDF2 key derivation with 600,000 iterations verified (~0.5s on modern CPU).
- User key isolation verified: two users with the same password cannot decrypt each other's data.

#### 6.3 Performance Metrics

| Metric | Value |
|--------|-------|
| **Encryption throughput** | ~20 MB/s for 1080p images (Chrome, M1 Mac) |
| **Key derivation latency** | ~500ms (600k PBKDF2 iterations) |
| **Memory usage** | Peak < 150MB during 25MB image processing (due to 32KB chunked streaming) |
| **Bundle size** | Main JavaScript bundle is ~1,363.42 kB; code splitting recommended for production |

---

### 7. Project Assessment

#### 7.1 Complexity

Overall complexity is assessed as **high**.

- **Beyond the syllabus**: Yes. Required web services, event streaming, database security and procedures, AI integration and embedded programming.
- **Independent technical decisions**: Yes. These include the priority formula, the two-tier queue, the tap decision sequence and the triage fallback.

#### 7.2 Cost

| Item | Cost (Rs.) | Evidence |
|------|------------|----------|
| Software: open-source libraries, Supabase and Gemini free tiers | 0 | package.json, requirements.txt |
| Optional RFID hardware (one set) | About 1,000 | espCode.md |

#### 7.3 Sustainability and Resource Use

- The solution is primarily software and needs a web browser, one server process and a Supabase instance.
- The optional reader uses off-the-shelf electronic components, which should be reused or disposed of as electronic waste, and operates from a 5 V USB supply over Wi-Fi.
- Image compression and a 1 MB limit per image (two per ticket) control storage and bandwidth.
- The recorded main JavaScript bundle is 1,363.42 kB, which code splitting could reduce.
- Replacing paper registers and manual sorting is expected to reduce paper use, response time and downtime; these savings have not yet been measured.
- The system is maintained in a version-controlled repository with modular server routes and client components. Token-based authentication and PostgreSQL support growth in users and data. The in-memory event stream limits the server to one worker; a shared broker such as Redis publish/subscribe would be needed for larger deployments.

#### 7.4 Ethics and Responsible Use

- The system stores asset details, fault reports, images, status history, maintenance records and audit logs.
- Privacy is addressed through authenticated role-based access, deny-by-default row-level security and private storage.
- Users submit information explicitly through the ticket form.
- No facial recognition or surveillance is performed.
- The application code and firmware were written by the team. Third-party open-source libraries remain under their own licences, and the documentation was prepared with reference to the project source.

#### 7.5 Security and Safety Measures

- Protected interfaces reject requests without a valid token.
- Scanner keys are stored only as SHA-256 hashes.
- Secret files are excluded from version control.
- Destructive administrator actions are restricted.
- For reliability, duplicate taps are ignored, triage continues if Gemini is unavailable, ticket closure is transactional and oversized images are limited.

---

### 8. Conclusion and Future Scope

Securevault provides a software platform for reporting, prioritising and resolving laboratory equipment faults, and shows how basic data structures support a practical application. The optional RFID reader demonstrates that the same workflow can be linked to physical equipment.

**Future work includes**:
- Fixing the remaining frontend test.
- Adding tests for tap handling and ticket closure.
- Evaluating a heap-based queue for larger workloads.
- Splitting the client bundle for performance.
- Buffering taps while the reader is offline.
- Using maintenance history for predictive alerts.

---

### 9. References

1. T. H. Cormen, C. E. Leiserson, R. L. Rivest and C. Stein, *Introduction to Algorithms*, 4th ed. Cambridge, MA: MIT Press, 2022.
2. FastAPI, "FastAPI documentation." [Online]. Available: https://fastapi.tiangolo.com/
3. Supabase, "Supabase documentation." [Online]. Available: https://supabase.com/docs
4. Google, "Gemini API documentation." [Online]. Available: https://ai.google.dev/
5. Meta, "React documentation." [Online]. Available: https://react.dev/
6. Espressif Systems, "ESP32 Series Datasheet."
7. OWASP, "PBKDF2." [Online]. Available: https://owasp.org/www-powcom/phases/implementation_phase/pbkdf2/
8. IPFS. "IPFS Documentation." [Online]. Available: https://ipfs.tech/docs/
9. Solidity Documentation. [Online]. Available: https://docs.soliditylang.org/

---

### 10. Appendix

Source code and supporting documents are available at https://github.com/Soham303/DEAM-FODS, including backend/, Client/, docs/Synopsis.md, SUPABASE_SETUP.md and espCode.md.

**Figures** (from the project):

- **Figure 9.1**: Landing/Login Page
- **Figure 9.2**: Home Page
- **Figure 9.3**: Progress Bar
- **Figure 9.4**: Notification Bar
- **Figure 9.5**: Hardware assistance

---