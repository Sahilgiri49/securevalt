export interface EncryptedMetadata {
  iv: string;   // Base64 Initialization Vector
  salt: string; // Base64 Salt for Key Derivation
  mimeType: string; // Original MIME type of the file
  fileName?: string; // Original file name (e.g., report.pdf, slides.pptx)
  fileSize?: number; // Original file size in bytes
}

export interface VaultRecord {
  id: string;           // Blockchain ID / Record ID
  ipfsCid: string;      // The pointer to the file
  ownerRef: string;     // Pseudonymous Unique User Key (UK_xxxx)
  userKey?: string;     // Explicit User Key field
  timestamp: number;
  encryptedData: string; // Base64 encoded encrypted string (Simulating IPFS content)
  metadata: EncryptedMetadata;
  hash: string;         // Integrity hash of the encrypted blob
}

export enum VaultState {
  IDLE,
  ENCRYPTING,
  UPLOADING,
  DECRYPTING,
  ERROR,
  SUCCESS
}

export interface DecryptedFile {
  id: string;
  dataUrl: string;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
}

// Backward-compatible alias
export type DecryptedImage = DecryptedFile;