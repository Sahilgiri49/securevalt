import { VaultRecord, EncryptedMetadata } from '../types';
import { addToBlockchain, fetchFromBlockchain } from './web3Service';

const getLocalStorageKey = (userKey: string): string => `secure_vault_ledger_${userKey}`;

/**
 * Uploads an encrypted bundle isolated to the authenticated user's unique userKey.
 */
export const uploadRecord = async (
  encryptedData: string,
  metadata: EncryptedMetadata,
  hash: string,
  userKey: string
): Promise<VaultRecord> => {
  if (!userKey) {
    throw new Error("Authentication required: Unique User Key is missing for upload.");
  }

  // 1. Prepare JSON Payload (Data + Metadata + User Key)
  // We store the encrypted data, metadata, hash, and userKey together.
  const payload = JSON.stringify({
    encryptedData,
    metadata,
    hash,
    userKey
  });

  const blob = new Blob([payload], { type: 'application/json' });
  const file = new File([blob], `secure_record_${Date.now()}.json`);

  // 2. Upload to Pinata IPFS with isolated metadata keyvalues
  const formData = new FormData();
  formData.append('file', file);

  const pinataMetadata = JSON.stringify({
    name: `SecureVault_${userKey.slice(0, 10)}_${Date.now()}`,
    keyvalues: {
      type: 'encrypted_bundle',
      userKey: userKey, // Filterable on Pinata API
      hash_integrity: hash
    }
  });
  formData.append('pinataMetadata', pinataMetadata);
  formData.append('pinataOptions', JSON.stringify({ cidVersion: 1 }));

  try {
    const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_PINATA_JWT}`
      },
      body: formData,
    });

    if (!res.ok) throw new Error(`Pinata Upload Failed: ${res.statusText}`);

    const resData = await res.json();
    const realCid = resData.IpfsHash;

    // 3. Mint to Blockchain (Polygon Amoy) for timestamp and tamper-proof verification
    try {
      await addToBlockchain(realCid, hash);
    } catch (chainErr) {
      console.warn("Blockchain mint warning (file pinned to IPFS):", chainErr);
    }

    // 4. Create Record isolated to userKey
    const newRecord: VaultRecord = {
      id: crypto.randomUUID(),
      ipfsCid: realCid,
      ownerRef: userKey,
      userKey: userKey,
      timestamp: Date.now(),
      encryptedData,
      metadata,
      hash
    };

    updateLocalCache(newRecord, userKey);
    return newRecord;

  } catch (error) {
    console.error("Upload/Mint Error:", error);
    throw error;
  }
};

/**
 * Fetches only records strictly belonging to the given userKey.
 * Never returns records belonging to other users.
 */
export const fetchRecords = async (userKey: string): Promise<VaultRecord[]> => {
  if (!userKey) {
    return [];
  }

  try {
    // 1. Retrieve local cache for this specific user
    const localData = getLocalCache(userKey);

    // 2. Query Pinata for pins tagged with this userKey (for cross-browser / fresh device sync)
    let cloudPins: any[] = [];
    try {
      const pinataRes = await fetch(
        `https://api.pinata.cloud/data/pinList?status=pinned&metadata[keyvalues]={"userKey":{"value":"${userKey}","op":"eq"}}`,
        {
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_PINATA_JWT}`
          }
        }
      );
      if (pinataRes.ok) {
        const pinataData = await pinataRes.json();
        cloudPins = pinataData.rows || [];
      }
    } catch (pinErr) {
      console.warn("Pinata user pinList fetch failed, using local cache", pinErr);
    }

    // 3. Merge Pinata cloud records into user's local records if not present
    const recordsMap = new Map<string, VaultRecord>();
    
    // First, add all locally cached items (strictly matching userKey)
    localData.filter(r => r.ownerRef === userKey || r.userKey === userKey).forEach(r => {
      recordsMap.set(r.ipfsCid, r);
    });

    // Second, add cloud items that belong to this userKey
    cloudPins.forEach(pin => {
      const cid = pin.ipfs_pin_hash;
      if (!recordsMap.has(cid)) {
        recordsMap.set(cid, {
          id: crypto.randomUUID(),
          ipfsCid: cid,
          ownerRef: userKey,
          userKey: userKey,
          timestamp: new Date(pin.date_pinned).getTime(),
          encryptedData: '', // Needs IPFS hydration
          metadata: { iv: '', salt: '', mimeType: '' },
          hash: pin.metadata?.keyvalues?.hash_integrity || ''
        });
      }
    });

    const merged = Array.from(recordsMap.values()).sort((a, b) => b.timestamp - a.timestamp);
    return merged;

  } catch (err) {
    console.warn("Error fetching user records, falling back to local cache", err);
    return getLocalCache(userKey).filter(r => r.ownerRef === userKey || r.userKey === userKey);
  }
};

/**
 * Hydrates file content from IPFS while verifying the payload belongs to expectedUserKey.
 */
export const hydrateRecordFromIPFS = async (
  cid: string,
  expectedUserKey: string
): Promise<{ encryptedData: string; metadata: EncryptedMetadata }> => {
  try {
    const res = await fetch(`https://gateway.pinata.cloud/ipfs/${cid}`);
    if (!res.ok) throw new Error("Failed to fetch from IPFS");

    const json = await res.json();

    // Strict cross-user protection: verify the decrypted payload belongs to this userKey
    if (json.userKey && json.userKey !== expectedUserKey) {
      throw new Error("Access Denied: Record belongs to another user space.");
    }

    return {
      encryptedData: json.encryptedData,
      metadata: json.metadata
    };
  } catch (err) {
    console.error("IPFS Hydrate Error", err);
    throw err;
  }
};

/**
 * Deletes a record from the user's isolated vault with authorization checks.
 */
export const deleteRecord = async (
  recordId: string,
  userKey: string
): Promise<void> => {
  if (!userKey) throw new Error("Unauthorized: missing user key.");

  const cache = getLocalCache(userKey);
  const target = cache.find(r => r.id === recordId);

  if (target && target.ownerRef !== userKey && target.userKey !== userKey) {
    throw new Error("Unauthorized: You do not own this record.");
  }

  // Remove from local cache
  const updated = cache.filter(r => r.id !== recordId);
  localStorage.setItem(getLocalStorageKey(userKey), JSON.stringify(updated));

  // Optionally unpin from Pinata in background if CID is known
  if (target?.ipfsCid) {
    fetch(`https://api.pinata.cloud/pinning/unpin/${target.ipfsCid}`, {
      method: "DELETE",
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_PINATA_JWT}`
      }
    }).catch(e => console.warn("Pinata unpin warning:", e));
  }
};

// Local Storage Helpers Scoped to userKey
function getLocalCache(userKey: string): VaultRecord[] {
  if (!userKey) return [];
  const raw = localStorage.getItem(getLocalStorageKey(userKey));
  return raw ? JSON.parse(raw) : [];
}

function updateLocalCache(record: VaultRecord, userKey: string) {
  if (!userKey) return;
  const cache = getLocalCache(userKey);
  const filtered = cache.filter(r => r.ipfsCid !== record.ipfsCid);
  localStorage.setItem(getLocalStorageKey(userKey), JSON.stringify([record, ...filtered]));
}

export const clearVault = (userKey: string) => {
  if (userKey) {
    localStorage.removeItem(getLocalStorageKey(userKey));
  }
};