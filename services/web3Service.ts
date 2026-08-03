import { ethers } from 'ethers';

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;
const PRIVATE_KEY = import.meta.env.VITE_ADMIN_PRIVATE_KEY;
const ENV_RPC_URL = import.meta.env.VITE_RPC_URL;

// List of fallback RPC endpoints for Polygon Amoy Testnet (Chain ID 80002)
const DEFAULT_RPC_LIST = [
    ENV_RPC_URL,
    'https://polygon-amoy-bor-rpc.publicnode.com',
    'https://polygon-amoy.drpc.org'
].filter(Boolean) as string[];

// Deduplicate list
const RPC_ENDPOINTS = Array.from(new Set(DEFAULT_RPC_LIST));

const ABI = [
    {
        "inputs": [
            {
                "internalType": "string",
                "name": "_cid",
                "type": "string"
            },
            {
                "internalType": "string",
                "name": "_fileHash",
                "type": "string"
            }
        ],
        "name": "addFile",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "getMyFiles",
        "outputs": [
            {
                "components": [
                    {
                        "internalType": "string",
                        "name": "cid",
                        "type": "string"
                    },
                    {
                        "internalType": "string",
                        "name": "fileHash",
                        "type": "string"
                    },
                    {
                        "internalType": "uint256",
                        "name": "timestamp",
                        "type": "uint256"
                    }
                ],
                "internalType": "struct SecureVault.FileData[]",
                "name": "",
                "type": "tuple[]"
            }
        ],
        "stateMutability": "view",
        "type": "function"
    }
];

const getContractWithProvider = (rpcUrl: string) => {
    if (!PRIVATE_KEY || !CONTRACT_ADDRESS) {
        throw new Error("Blockchain configuration missing (PRIVATE_KEY or CONTRACT_ADDRESS)");
    }

    // Pass staticNetwork option to bypass extra eth_chainId probes in browser
    const provider = new ethers.JsonRpcProvider(rpcUrl, 80002, { staticNetwork: true });
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, wallet);
    return { contract, wallet, provider };
};

/**
 * Execute a blockchain operation with automatic RPC failover.
 */
async function executeWithRpcFallback<T>(operation: (contract: ethers.Contract, wallet: ethers.Wallet) => Promise<T>): Promise<T> {
    let lastError: any = null;

    for (const rpcUrl of RPC_ENDPOINTS) {
        try {
            console.log(`Connecting to Polygon Amoy RPC: ${rpcUrl}`);
            const { contract, wallet } = getContractWithProvider(rpcUrl);
            return await operation(contract, wallet);
        } catch (error: any) {
            console.warn(`RPC call failed on ${rpcUrl}:`, error.message || error);
            lastError = error;
        }
    }

    throw lastError || new Error("All RPC endpoints failed to respond.");
}

export const addToBlockchain = async (cid: string, fileHash: string) => {
    console.log("Minting to blockchain...", { cid, fileHash });

    return executeWithRpcFallback(async (contract, wallet) => {
        const address = await wallet.getAddress();
        const balance = await wallet.provider?.getBalance(address);
        console.log(`Using Wallet: ${address} | Balance: ${ethers.formatEther(balance || 0)} POL`);

        // Estimate Gas
        try {
            const gasEstimate = await contract.addFile.estimateGas(cid, fileHash);
            const feeData = await wallet.provider?.getFeeData();
            const gasPrice = feeData?.gasPrice || 0n;

            console.log(`Estimated Gas Units: ${gasEstimate}`);
            console.log(`Current Gas Price: ${ethers.formatUnits(gasPrice, 'gwei')} Gwei`);
            console.log(`Estimated Total Cost: ${ethers.formatEther(gasEstimate * gasPrice)} POL`);
        } catch (e: any) {
            console.warn("Could not estimate gas locally:", e);
            if (e.code === 'INSUFFICIENT_FUNDS' || e.message?.includes('insufficient funds')) {
                throw new Error(`Insufficient POL (Gas). Needed ~0.015 POL.`);
            }
        }

        try {
            const tx = await contract.addFile(cid, fileHash);
            console.log("Transaction sent:", tx.hash);

            await tx.wait(); // Wait for confirmation
            console.log("Transaction confirmed!");
            return tx.hash;
        } catch (error: any) {
            if (error.code === 'INSUFFICIENT_FUNDS' || error.message?.includes('insufficient funds')) {
                throw new Error(`Insufficient POL. Balance: ${(ethers.formatEther(await wallet.provider?.getBalance(await wallet.getAddress()) || 0)).substring(0, 6)} POL.`);
            }
            throw error;
        }
    });
};

export const fetchFromBlockchain = async () => {
    return executeWithRpcFallback(async (contract) => {
        const result = await contract.getMyFiles();

        return result.map((item: any) => ({
            cid: item.cid,
            fileHash: item.fileHash,
            timestamp: Number(item.timestamp) * 1000 // Convert BigInt to number and seconds to ms
        }));
    });
};

