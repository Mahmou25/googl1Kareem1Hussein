export const MAGIC_ENC_PREFIX = 'ENC:';
export const MAGIC_HSH_PREFIX = 'HSH:';
const DB_NAME = 'SalesSystemSecurity';
const STORE_NAME = 'Keys';
const KEY_ALIAS = 'DeviceRootKey';

// --- IndexedDB Key Storage ---
const openDB = (): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME);
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

export const initDeviceKey = async (): Promise<CryptoKey> => {
    const db = await openDB();
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(KEY_ALIAS);

    return new Promise((resolve, reject) => {
        request.onsuccess = async () => {
            if (request.result) {
                resolve(request.result);
            } else {
                // Generate a new non-extractable AES-256-GCM key
                const newKey = await crypto.subtle.generateKey(
                    { name: 'AES-GCM', length: 256 },
                    false, // Non-extractable for military-grade security
                    ['encrypt', 'decrypt']
                );
                const saveTransaction = db.transaction(STORE_NAME, 'readwrite');
                const saveStore = saveTransaction.objectStore(STORE_NAME);
                saveStore.put(newKey, KEY_ALIAS);
                saveTransaction.oncomplete = () => resolve(newKey);
                saveTransaction.onerror = () => reject(saveTransaction.error);
            }
        };
        request.onerror = () => reject(request.error);
    });
};

export const getDeviceKey = async (): Promise<CryptoKey> => {
    const db = await openDB();
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(KEY_ALIAS);

    return new Promise((resolve, reject) => {
        request.onsuccess = () => {
            if (request.result) resolve(request.result);
            else reject(new Error('Device key not initialized'));
        };
        request.onerror = () => reject(request.error);
    });
};

export const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    bytes.forEach((byte) => binary += String.fromCharCode(byte));
    return window.btoa(binary);
};

export const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
    const binary_string = window.atob(base64);
    const len = binary_string.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binary_string.charCodeAt(i);
    }
    return bytes.buffer;
};

export const getCryptoKey = async (password: string, salt: Uint8Array) => {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        enc.encode(password),
        { name: 'PBKDF2' },
        false,
        ['deriveKey']
    );
    return crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: salt as any,
            iterations: 600000, // Upgraded to 600k for military-grade security
            hash: 'SHA-256',
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
    );
};

export const hashString = async (str: string) => {
    const encoder = new TextEncoder();
    const data = encoder.encode(str);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

export const generateSignature = async (data: any, masterKey: string) => {
    const encoder = new TextEncoder();
    const { integritySignature, ...signingData } = data;

    const sortObject = (obj: any): any => {
        if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) return obj;
        return Object.keys(obj).sort().reduce((acc: any, key) => {
            acc[key] = sortObject(obj[key]);
            return acc;
        }, {});
    };

    const sortedData = sortObject(signingData);
    const dataString = JSON.stringify(sortedData);
    const keyBuffer = encoder.encode(masterKey);
    const dataBuffer = encoder.encode(dataString);

    const combinedBuffer = new Uint8Array(keyBuffer.length + dataBuffer.length);
    combinedBuffer.set(keyBuffer);
    combinedBuffer.set(dataBuffer, keyBuffer.length);

    const hashBuffer = await crypto.subtle.digest('SHA-256', combinedBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

/** @deprecated Used only for legacy migration. */
export const getInternalKey = () => atob('U0FMRVMtU1lTVEVNLVNFQ1VSRS1LRVktVjEtMjAyNC1GVUxMLUFFUw==');
export const LEGACY_ENCRYPTION_KEY = getInternalKey();

export const getLegacyInternalCryptoKey = async () => {
    const rawKey = getInternalKey();
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.digest('SHA-256', enc.encode(rawKey));
    return crypto.subtle.importKey(
        'raw',
        keyMaterial,
        { name: 'AES-GCM' },
        false,
        ['encrypt', 'decrypt']
    );
};

// --- Fixed Salt for Stable Password Encryption ---
const STABLE_SALT = new Uint8Array([
    0x53, 0x41, 0x4c, 0x45, 0x53, 0x5f, 0x53, 0x59, 
    0x53, 0x54, 0x45, 0x4d, 0x5f, 0x56, 0x31, 0x5f
]); // "SALES_SYSTEM_V1_"

// --- Fixed Master Key (Hidden inside the program) ---
const getMasterKeyV4 = () => atob('WE9YLU1BU1RFUi1LRVktU0FQLVNFQ1VSRS1WMi0yMDI2LUZJWEVE'); // "XOX-MASTER-KEY-SAP-SECURE-V2-2026-FIXED"

export const getMasterCryptoKey = async () => {
    const rawKey = getMasterKeyV4();
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.digest('SHA-256', enc.encode(rawKey));
    return crypto.subtle.importKey(
        'raw',
        keyMaterial,
        { name: 'AES-GCM' },
        false,
        ['encrypt', 'decrypt']
    );
};

export const hashData = async (data: string): Promise<string> => {
    const encoder = new TextEncoder();
    const pepper = "SALES-SYSTEM-PEPPER-V1-2024"; // Additional secret layer
    const dataBuffer = encoder.encode(data + pepper);
    const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hash;
};

export const encryptData = async (data: string, password?: string): Promise<string> => {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(data);
    
    // Mode V4: Fingerprint-Based (Deterministic IV from data hash)
    // This ensures that the same data always produces the same encrypted output (the 'fingerprint')
    const hash = await crypto.subtle.digest('SHA-256', dataBuffer);
    const iv = new Uint8Array(hash).slice(0, 12); 

    if (password) {
        // Mode V3P: Portable / Password-Based / Stable Salt
        const salt = STABLE_SALT; 
        const key = await getCryptoKey(password, salt);
        const encryptedContent = await crypto.subtle.encrypt(
            { name: 'AES-GCM', iv: iv },
            key,
            dataBuffer
        );

        const combined = new Uint8Array(salt.length + iv.length + encryptedContent.byteLength);
        combined.set(salt, 0);
        combined.set(iv, salt.length);
        combined.set(new Uint8Array(encryptedContent), salt.length + iv.length);

        return MAGIC_ENC_PREFIX + 'V3P:' + arrayBufferToBase64(combined.buffer);
    } else {
        // Mode V4M: Fixed Master Key (Hidden & Deterministic)
        const key = await getMasterCryptoKey();
        const encryptedContent = await crypto.subtle.encrypt(
            { name: 'AES-GCM', iv: iv },
            key,
            dataBuffer
        );

        const combined = new Uint8Array(iv.length + encryptedContent.byteLength);
        combined.set(iv, 0);
        combined.set(new Uint8Array(encryptedContent), iv.length);

        return MAGIC_ENC_PREFIX + 'V4M:' + arrayBufferToBase64(combined.buffer);
    }
};

export const decryptData = async (encryptedDataStr: string, fallbackPassword?: string): Promise<string> => {
    try {
        // Handle V4M (Fixed Master Key)
        if (encryptedDataStr.startsWith(MAGIC_ENC_PREFIX + 'V4M:')) {
            const dataBase64 = encryptedDataStr.slice((MAGIC_ENC_PREFIX + 'V4M:').length);
            const data = base64ToArrayBuffer(dataBase64);
            const iv = data.slice(0, 12);
            const ciphertext = data.slice(12);

            const key = await getMasterCryptoKey();
            const decryptedContent = await crypto.subtle.decrypt(
                { name: 'AES-GCM', iv: new Uint8Array(iv) },
                key,
                ciphertext
            );
            return new TextDecoder().decode(decryptedContent);
        }

        // Handle V3D (Device-Bound)
        if (encryptedDataStr.startsWith(MAGIC_ENC_PREFIX + 'V3D:') || encryptedDataStr.startsWith(MAGIC_ENC_PREFIX + 'V3:')) {
            const prefix = encryptedDataStr.startsWith(MAGIC_ENC_PREFIX + 'V3D:') ? MAGIC_ENC_PREFIX + 'V3D:' : MAGIC_ENC_PREFIX + 'V3:';
            const dataBase64 = encryptedDataStr.slice(prefix.length);
            const data = base64ToArrayBuffer(dataBase64);
            const iv = data.slice(0, 12);
            const ciphertext = data.slice(12);

            const key = await getDeviceKey();
            const decryptedContent = await crypto.subtle.decrypt(
                { name: 'AES-GCM', iv: new Uint8Array(iv) },
                key,
                ciphertext
            );
            return new TextDecoder().decode(decryptedContent);
        }

        // Handle V3P (Portable / Password-Based)
        if (encryptedDataStr.startsWith(MAGIC_ENC_PREFIX + 'V3P:')) {
            const dataBase64 = encryptedDataStr.slice((MAGIC_ENC_PREFIX + 'V3P:').length);
            const data = base64ToArrayBuffer(dataBase64);
            const salt = data.slice(0, 16);
            const iv = data.slice(16, 28);
            const ciphertext = data.slice(28);

            // Must have a password for V3P
            const password = fallbackPassword;
            if (!password) throw new Error('Password required for portable backup');

            const key = await getCryptoKey(password, new Uint8Array(salt));
            const decryptedContent = await crypto.subtle.decrypt(
                { name: 'AES-GCM', iv: new Uint8Array(iv) },
                key,
                ciphertext
            );
            return new TextDecoder().decode(decryptedContent);
        }
        
        // Handle Legacy V2
        if (encryptedDataStr.startsWith(MAGIC_ENC_PREFIX + 'V2:')) {
            const dataBase64 = encryptedDataStr.slice((MAGIC_ENC_PREFIX + 'V2:').length);
            const data = base64ToArrayBuffer(dataBase64);
            const iv = data.slice(0, 12);
            const ciphertext = data.slice(12);

            const key = await getLegacyInternalCryptoKey();
            const decryptedContent = await crypto.subtle.decrypt(
                { name: 'AES-GCM', iv: new Uint8Array(iv) },
                key,
                ciphertext
            );
            return new TextDecoder().decode(decryptedContent);
        }

        throw new Error('Fallback to V1 decryption');
    } catch (e) {
        // Fallback for V1 (Old Password-Based or Master Key)
        let salt: ArrayBuffer;
        let iv: ArrayBuffer;
        let ciphertext: ArrayBuffer;

        if (encryptedDataStr.startsWith(MAGIC_ENC_PREFIX)) {
            const content = encryptedDataStr.slice(MAGIC_ENC_PREFIX.length);
            // Check if it's one of the known V2/V3 prefixes that failed (rare)
            if (content.startsWith('V2:') || content.startsWith('V3:') || content.startsWith('V3D:') || content.startsWith('V3P:')) {
                 throw e; // Re-throw if it was a versioned format that failed
            }
            const data = base64ToArrayBuffer(content);
            salt = data.slice(0, 16);
            iv = data.slice(16, 28);
            ciphertext = data.slice(28);
        } else {
            const parsed = JSON.parse(encryptedDataStr);
            salt = base64ToArrayBuffer(parsed.salt);
            iv = base64ToArrayBuffer(parsed.iv);
            ciphertext = base64ToArrayBuffer(parsed.ciphertext);
        }

        try {
            if (fallbackPassword) {
                const key = await getCryptoKey(fallbackPassword, new Uint8Array(salt));
                const decryptedContent = await crypto.subtle.decrypt(
                    { name: 'AES-GCM', iv: new Uint8Array(iv) },
                    key,
                    ciphertext
                );
                return new TextDecoder().decode(decryptedContent);
            } else {
                 throw new Error('No password provided for V1 decryption');
            }
        } catch (innerError) {
             const key = await getCryptoKey(LEGACY_ENCRYPTION_KEY, new Uint8Array(salt));
             const decryptedContent = await crypto.subtle.decrypt(
                 { name: 'AES-GCM', iv: new Uint8Array(iv) },
                 key,
                 ciphertext
             );
             return new TextDecoder().decode(decryptedContent);
        }
    }
};

