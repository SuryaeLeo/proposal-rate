// ABI generation script
// This script reads from ../contracts/deployments and generates TypeScript files
// Automatically detects deployed contracts and generates ABI and address files

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const contractsDir = join(process.cwd(), '../contracts');
const deploymentsDir = join(contractsDir, 'deployments');
const abiDir = join(process.cwd(), 'abi');

// Chain ID mappings - supports both network names and chain IDs as keys
const CHAIN_ID_MAP = {
  // Network names
  'localhost': { chainId: 31337, chainName: 'localhost' },
  'hardhat': { chainId: 31337, chainName: 'localhost' },
  'sepolia': { chainId: 11155111, chainName: 'sepolia' },
  'mainnet': { chainId: 1, chainName: 'mainnet' },
  // Chain IDs as strings
  '31337': { chainId: 31337, chainName: 'localhost' },
  '11155111': { chainId: 11155111, chainName: 'sepolia' },
  '1': { chainId: 1, chainName: 'mainnet' },
};

// Create abi directory if it doesn't exist
if (!existsSync(abiDir)) {
  mkdirSync(abiDir, { recursive: true });
}

// Function to read deployment files from a network directory
function readDeployments(networkDir) {
  const deployments = {};
  if (!existsSync(networkDir)) {
    return deployments;
  }

  const files = readdirSync(networkDir);
  for (const file of files) {
    if (file.endsWith('.json')) {
      const filePath = join(networkDir, file);
      const stat = statSync(filePath);
      if (stat.isFile()) {
        try {
          const deployment = JSON.parse(readFileSync(filePath, 'utf-8'));
          const contractName = file.replace('.json', '');
          deployments[contractName] = deployment;
        } catch (error) {
          console.warn(`Failed to parse deployment file ${file}:`, error.message);
        }
      }
    }
  }
  return deployments;
}

// Function to get all network directories
function getNetworkDirectories() {
  if (!existsSync(deploymentsDir)) {
    return [];
  }

  const entries = readdirSync(deploymentsDir, { withFileTypes: true });
  return entries
    .filter(entry => entry.isDirectory())
    .map(entry => ({
      name: entry.name,
      path: join(deploymentsDir, entry.name),
    }));
}

// Main function to generate ABI and address files
function generateABI() {
  console.log('Generating ABI files from deployments...');

  if (!existsSync(deploymentsDir)) {
    console.warn('Deployments directory not found. Run deployment first.');
    return;
  }

  const networkDirs = getNetworkDirectories();
  if (networkDirs.length === 0) {
    console.warn('No network deployments found.');
    return;
  }

  // Collect all contracts and their deployments across networks
  const contracts = {};

  for (const networkDir of networkDirs) {
    const deployments = readDeployments(networkDir.path);
    
    for (const [contractName, deployment] of Object.entries(deployments)) {
      if (!contracts[contractName]) {
        contracts[contractName] = {
          abi: deployment.abi || [],
          addresses: {},
        };
      }

      // Try to determine chain ID from network name or deployment
      let chainId = null;
      let chainName = networkDir.name;

      // Check if network name is a chain ID
      if (CHAIN_ID_MAP[networkDir.name]) {
        chainId = CHAIN_ID_MAP[networkDir.name].chainId;
        chainName = CHAIN_ID_MAP[networkDir.name].chainName;
      } else {
        // Try to get chain ID from deployment metadata
        if (deployment.receipt && deployment.receipt.chainId) {
          chainId = deployment.receipt.chainId;
        } else if (deployment.chainId) {
          chainId = deployment.chainId;
        }
      }

      if (deployment.address && chainId) {
        contracts[contractName].addresses[chainId.toString()] = {
          address: deployment.address,
          chainId: chainId,
          chainName: chainName,
        };
      }
    }
  }

  // Generate files for each contract
  for (const [contractName, contractData] of Object.entries(contracts)) {
    const abiFileName = `${contractName}ABI.ts`;
    const addressesFileName = `${contractName}Addresses.ts`;

    // Generate ABI file
    const abiContent = `export const ${contractName}ABI = ${JSON.stringify(contractData.abi, null, 2)} as const;
`;
    writeFileSync(join(abiDir, abiFileName), abiContent);
    console.log(`Generated ${abiFileName}`);

    // Generate addresses file (only if there are addresses)
    if (Object.keys(contractData.addresses).length > 0) {
      const addressesContent = `export const ${contractName}Addresses = ${JSON.stringify(contractData.addresses, null, 2)} as const;
`;
      writeFileSync(join(abiDir, addressesFileName), addressesContent);
      console.log(`Generated ${addressesFileName} with addresses for chains: ${Object.keys(contractData.addresses).join(', ')}`);
    } else {
      console.warn(`No addresses found for ${contractName}, skipping addresses file`);
    }
  }

  console.log('ABI generation completed!');
}

// Run the generation
generateABI();
