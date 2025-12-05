// Mock FHEVM implementation for local development
// This file should be dynamically imported to avoid including in production bundle

// Placeholder - implement based on @fhevm/mock-utils
export async function fhevmMockCreateInstance(parameters: {
  rpcUrl: string;
  chainId: number;
  metadata: {
    ACLAddress: `0x${string}`;
    InputVerifierAddress: `0x${string}`;
    KMSVerifierAddress: `0x${string}`;
    gatewayChainId: number;
  };
}) {
  // Dynamic import of @fhevm/mock-utils and ethers
  const { MockFhevmInstance, contracts } = await import("@fhevm/mock-utils");
  const { ethers } = await import("ethers");
  
  // Create providers
  const readonlyEthersProvider = new ethers.JsonRpcProvider(parameters.rpcUrl);
  const relayerProvider = readonlyEthersProvider as any; // MinimalProvider compatible
  
  // First, read the EIP712 domain from the InputVerifier contract on-chain
  // Then override the chainId with gatewayChainId to ensure consistency
  const tempInputVerifier = await contracts.InputVerifier.create(
    readonlyEthersProvider,
    parameters.metadata.InputVerifierAddress,
    undefined,
    {}
  );
  const onChainEip712Domain = tempInputVerifier.eip712Domain;

  // Also read the EIP712 domain from the KMSVerifier contract on-chain
  const tempKMSVerifier = await contracts.KMSVerifier.create(
    readonlyEthersProvider,
    parameters.metadata.KMSVerifierAddress,
    undefined,
    {}
  );
  const kmsOnChainEip712Domain = tempKMSVerifier.eip712Domain;
  
  // Override the chainId with gatewayChainId from metadata
  // This ensures the EIP712 domain matches the plugin's configuration
  const correctedEip712Domain = {
    ...onChainEip712Domain,
    chainId: BigInt(parameters.metadata.gatewayChainId),
  };
  
  // Create MockFhevmInstance using the static create method
  // Use gatewayChainId from metadata to ensure consistency with plugin's EIP712 domain
  const instance = await MockFhevmInstance.create(
    relayerProvider,
    readonlyEthersProvider,
    {
      aclContractAddress: parameters.metadata.ACLAddress,
      inputVerifierContractAddress: parameters.metadata.InputVerifierAddress,
      kmsContractAddress: parameters.metadata.KMSVerifierAddress,
      chainId: parameters.chainId,
      gatewayChainId: parameters.metadata.gatewayChainId,
      // Must match KMSVerifier.eip712Domain.verifyingContract on gateway chain
      verifyingContractAddressDecryption: kmsOnChainEip712Domain.verifyingContract as `0x${string}`,
      // Must match InputVerifier.eip712Domain.verifyingContract on gateway chain
      verifyingContractAddressInputVerification: correctedEip712Domain.verifyingContract as `0x${string}`,
    },
    {
      inputVerifierProperties: { eip712Domain: correctedEip712Domain },
      kmsVerifierProperties: { eip712Domain: kmsOnChainEip712Domain },
    }
  );
  
  return instance;
}

