import { EncryptedMetadata } from '../types';

// Optimized Utils for ArrayBuffer <-> Base64 using 32KB chunks
// to prevent call stack limits and memory freezes with larger files (up to 25MB)
const bufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  const len = bytes.length;
  const chunkSize = 0x8000; // 32KB chunk
  let binary = '';
  for (let i = 0; i < len; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, len));
    binary += String.fromCharCode.apply(null, chunk as unknown as number[]);
  }
  return window.btoa(binary);
};

const base64ToBuffer = (base64: string): ArrayBuffer => {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
};

/**
 * Fallback MIME type detection based on file extension
 */
export const getMimeTypeFromFileName = (fileName: string): string => {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  switch (ext) {
    case 'pdf': return 'application/pdf';
    case 'doc': return 'application/msword';
    case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'ppt': return 'application/vnd.ms-powerpoint';
    case 'pptx': return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    case 'xls': return 'application/vnd.ms-excel';
    case 'xlsx': return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case 'csv': return 'text/csv';
    case 'txt': return 'text/plain';
    case 'png': return 'image/png';
    case 'jpg':
    case 'jpeg': return 'image/jpeg';
    case 'gif': return 'image/gif';
    case 'webp': return 'image/webp';
    case 'svg': return 'image/svg+xml';
    case 'zip': return 'application/zip';
    case 'json': return 'application/json';
    default: return 'application/octet-stream';
  }
};

export const formatFileSize = (bytes?: number): string => {
  if (bytes === undefined || bytes === null || isNaN(bytes)) return 'Unknown size';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
};

export type FileCategory = 'image' | 'pdf' | 'word' | 'excel' | 'powerpoint' | 'text' | 'archive' | 'general';

export const getFileCategory = (mimeType?: string, fileName?: string): FileCategory => {
  const mime = (mimeType || '').toLowerCase();
  const ext = (fileName || '').split('.').pop()?.toLowerCase() || '';

  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'ico', 'bmp'].includes(ext)) {
    return 'image';
  }
  if (mime.includes('pdf') || ext === 'pdf') {
    return 'pdf';
  }
  if (mime.includes('word') || ['doc', 'docx'].includes(ext)) {
    return 'word';
  }
  if (mime.includes('excel') || mime.includes('spreadsheet') || ['xls', 'xlsx', 'csv'].includes(ext)) {
    return 'excel';
  }
  if (mime.includes('presentation') || mime.includes('powerpoint') || ['ppt', 'pptx'].includes(ext)) {
    return 'powerpoint';
  }
  if (mime.startsWith('text/') || ['txt', 'md', 'json', 'xml'].includes(ext)) {
    return 'text';
  }
  if (mime.includes('zip') || mime.includes('compressed') || mime.includes('tar') || ['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
    return 'archive';
  }
  return 'general';
};

/**
 * Derives a deterministic, zero-PII user key from the authenticated session UID.
 * Never stores or reveals any personally identifiable information (no email, name, phone).
 * Format: UK_<hex string>
 */
export const deriveUserVaultKey = async (uid: string): Promise<string> => {
  const enc = new TextEncoder();
  const domainSalt = "SECURE_VAULT_ZERO_PII_DOMAIN_SALT_v1";
  const data = enc.encode(`${domainSalt}:${uid}`);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return `UK_${hex.slice(0, 20)}`;
};

/**
 * Derives a cryptographic key from a composite of Master Password + Unique User Key using PBKDF2.
 * SECURITY UPGRADE: Increased iterations to 600,000 (OWASP 2024 Recommendation).
 * 
 * CORE REQUIREMENT: Same Password != Same Access!
 * Two users with the identical password (e.g. '12345') will derive completely different 256-bit AES keys
 * because their userKey is bound into the key material. User A cannot decrypt User B's files.
 */
export const deriveKey = async (password: string, userKey: string, salt: Uint8Array): Promise<CryptoKey> => {
  const enc = new TextEncoder();
  // Bound key derivation: Combines master passphrase + unique user key
  const compositeSecret = `${password}:::${userKey}`;
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(compositeSecret),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 600000, // OWASP recommended minimum for PBKDF2-SHA256
      hash: "SHA-256"
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 }, // AES-256
    false, // Key is not extractable
    ["encrypt", "decrypt"]
  );
};

/**
 * Encrypts file data using AES-GCM-256 bound to password + userKey.
 * Supports any format (PDF, PPT, DOC, XLS, images, etc.)
 * Generates a random IV and Salt.
 */
export const encryptFile = async (
  file: File, 
  password: string,
  userKey: string
): Promise<{ encryptedData: string; metadata: EncryptedMetadata; hash: string }> => {
  if (!userKey) {
    throw new Error("Authentication required: Unique User Key is missing for encryption.");
  }
  
  // 1. Prepare Salt and Key bound to composite (password + userKey)
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey(password, userKey, salt);
  
  // 2. Prepare IV (Initialization Vector) - Must be unique per encryption
  const iv = window.crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV for GCM

  // 3. Read File
  const fileBuffer = await file.arrayBuffer();

  // 4. Encrypt
  const encryptedBuffer = await window.crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv
    },
    key,
    fileBuffer
  );

  // 5. Generate Integrity Hash of the Encrypted Blob (for Blockchain)
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', encryptedBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

  const mimeType = file.type || getMimeTypeFromFileName(file.name);

  return {
    encryptedData: bufferToBase64(encryptedBuffer),
    metadata: {
      iv: bufferToBase64(iv.buffer),
      salt: bufferToBase64(salt.buffer),
      mimeType,
      fileName: file.name,
      fileSize: file.size
    },
    hash: hashHex
  };
};

/**
 * Decrypts data using the password, userKey, and stored metadata (Salt + IV).
 */
export const decryptFile = async (
  encryptedDataBase64: string,
  metadata: EncryptedMetadata,
  password: string,
  userKey: string
): Promise<string> => { // Returns Blob URL
  if (!userKey) {
    throw new Error("Authentication required: Unique User Key is missing for decryption.");
  }

  try {
    // 1. Reconstruct Buffers
    const salt = new Uint8Array(base64ToBuffer(metadata.salt));
    const iv = new Uint8Array(base64ToBuffer(metadata.iv));
    const encryptedData = base64ToBuffer(encryptedDataBase64);

    // 2. Derive Key bound to (password + userKey)
    const key = await deriveKey(password, userKey, salt);

    // 3. Decrypt
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv
      },
      key,
      encryptedData
    );

    // 4. Convert to Blob/URL for display and download
    const mime = metadata.mimeType || (metadata.fileName ? getMimeTypeFromFileName(metadata.fileName) : 'application/octet-stream');
    const blob = new Blob([decryptedBuffer], { type: mime });
    return URL.createObjectURL(blob);
  } catch (error) {
    console.error("Decryption failed", error);
    throw new Error("Invalid password or user key unauthorized for this data.");
  }
};

/**
 * Calculates a simple entropy score for password strength feedback.
 * 0-20: Weak, 20-40: Fair, 40-60: Good, 60+: Strong
 */
export const calculatePasswordStrength = (password: string): { score: number; label: string; color: string } => {
  let score = 0;
  if (!password) return { score: 0, label: 'Empty', color: 'bg-slate-700' };

  // Length Check
  score += password.length * 4;

  // Complexity Checks
  if (/[A-Z]/.test(password)) score += 10;
  if (/[a-z]/.test(password)) score += 10;
  if (/[0-9]/.test(password)) score += 10;
  if (/[^A-Za-z0-9]/.test(password)) score += 15;

  // Deduction for obvious patterns
  if (/^password/i.test(password)) score -= 30;
  if (/^12345/.test(password)) score -= 30;

  // Cap at 100
  score = Math.min(100, Math.max(0, score));

  if (score < 30) return { score, label: 'Weak', color: 'bg-red-500' };
  if (score < 60) return { score, label: 'Fair', color: 'bg-yellow-500' };
  if (score < 80) return { score, label: 'Good', color: 'bg-blue-500' };
  return { score, label: 'Strong', color: 'bg-green-500' };
};