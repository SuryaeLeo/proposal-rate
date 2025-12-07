"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";

// Import generated ABI and addresses from genabi.mjs script
import { ProposalRateABI } from "@/abi/ProposalRateABI";
import { ProposalRateAddresses } from "@/abi/ProposalRateAddresses";

type ProposalRateInfoType = {
  abi: typeof ProposalRateABI;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getProposalRateByChainId(
  chainId: number | undefined
): ProposalRateInfoType {
  if (!chainId) {
    return { abi: ProposalRateABI };
  }

  const chainIdStr = chainId.toString();
  const entry = (ProposalRateAddresses as Record<string, { address: `0x${string}`; chainId: number; chainName: string }>)[chainIdStr];

  if (!entry || entry.address === ethers.ZeroAddress) {
    return { abi: ProposalRateABI, chainId };
  }

  return {
    address: entry.address,
    chainId: entry.chainId,
    chainName: entry.chainName,
    abi: ProposalRateABI,
  };
}

export type ClearValueType = {
  handle: string;
  clear: string | bigint | boolean;
};

export const useProposalRate = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
}) => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  const [proposals, setProposals] = useState<Array<{
    id: number;
    description: string;
    creator: string;
    createdAt: bigint;
    isInitialized: boolean;
  }>>([]);
  const [selectedProposalId, setSelectedProposalId] = useState<number | undefined>(undefined);
  const [encryptedTotalScore, setEncryptedTotalScore] = useState<string | undefined>(undefined);
  const [encryptedVoteCount, setEncryptedVoteCount] = useState<string | undefined>(undefined);
  const [encryptedAverageScore, setEncryptedAverageScore] = useState<string | undefined>(undefined);
  const [clearTotalScore, setClearTotalScore] = useState<ClearValueType | undefined>(undefined);
  const [clearVoteCount, setClearVoteCount] = useState<ClearValueType | undefined>(undefined);
  const [clearAverageScore, setClearAverageScore] = useState<ClearValueType | undefined>(undefined);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [hasVoted, setHasVoted] = useState<boolean>(false);

  const proposalRateRef = useRef<ProposalRateInfoType | undefined>(undefined);
  const selectedProposalIdRef = useRef<number | undefined>(undefined);
  const isRefreshingRef = useRef<boolean>(isRefreshing);
  const isDecryptingRef = useRef<boolean>(isDecrypting);
  const isSubmittingRef = useRef<boolean>(isSubmitting);

  const proposalRate = useMemo(() => {
    const c = getProposalRateByChainId(chainId);
    proposalRateRef.current = c;
    if (!c.address) {
      setMessage(`The ProposalRate contract has not been deployed on this network yet.`);
    }
    return c;
  }, [chainId]);

  const isDeployed = useMemo(() => {
    if (!proposalRate) {
      return undefined;
    }
    return Boolean(proposalRate.address) && proposalRate.address !== ethers.ZeroAddress;
  }, [proposalRate]);

  // Load proposals
  const refreshProposals = useCallback(async () => {
    if (!proposalRate.address || !ethersReadonlyProvider) {
      return;
    }

    try {
      const contract = new ethers.Contract(
        proposalRate.address,
        proposalRate.abi,
        ethersReadonlyProvider
      );

      const count = await contract.getProposalCount();
      const proposalList = [];

      for (let i = 0; i < Number(count); i++) {
        const proposal = await contract.getProposal(i);
        proposalList.push({
          id: Number(proposal.id),
          description: proposal.description,
          creator: proposal.creator,
          createdAt: proposal.createdAt,
          isInitialized: proposal.isInitialized,
        });
      }

      if (sameChain.current(chainId)) {
        setProposals(proposalList);
      }
    } catch (e) {
      const error = e as Error;
      setMessage(`Unable to load proposals. Please check your connection and try again.`);
      console.error("Error loading proposals:", error);
    }
  }, [proposalRate.address, proposalRate.abi, ethersReadonlyProvider, chainId, sameChain]);

  // Refresh encrypted scores for selected proposal
  const refreshEncryptedScores = useCallback(async () => {
    if (isRefreshingRef.current || selectedProposalId === undefined || !proposalRate.address || !ethersReadonlyProvider) {
      return;
    }

    isRefreshingRef.current = true;
    setIsRefreshing(true);

    try {
      const contract = new ethers.Contract(
        proposalRate.address,
        proposalRate.abi,
        ethersReadonlyProvider
      );

      const [total, count, avg] = await Promise.all([
        contract.getEncryptedTotalScore(selectedProposalId),
        contract.getEncryptedVoteCount(selectedProposalId),
        contract.getEncryptedAverageScore(selectedProposalId),
      ]);

      if (sameChain.current(chainId) && selectedProposalId === selectedProposalIdRef.current) {
        setEncryptedTotalScore(total);
        setEncryptedVoteCount(count);
        setEncryptedAverageScore(avg);
      }

      // Check if current user has voted
      if (ethersSigner) {
        const voted = await contract.checkHasVoted(selectedProposalId, await ethersSigner.getAddress());
        setHasVoted(voted);
      }
    } catch (e) {
      const error = e as Error;
      setMessage(`Unable to load voting results. Please try again.`);
      console.error("Error refreshing scores:", error);
    } finally {
      isRefreshingRef.current = false;
      setIsRefreshing(false);
    }
  }, [selectedProposalId, proposalRate.address, proposalRate.abi, ethersReadonlyProvider, ethersSigner, chainId, sameChain]);

  // Create proposal
  const createProposal = useCallback(async (description: string) => {
    if (isCreating || !proposalRate.address || !ethersSigner) {
      return;
    }

    setIsCreating(true);
    setMessage("Creating your proposal...");

    try {
      const contract = new ethers.Contract(
        proposalRate.address,
        proposalRate.abi,
        ethersSigner
      );

      const tx = await contract.createProposal(description);
      await tx.wait();

      setMessage("Your proposal has been created successfully!");
      await refreshProposals();
    } catch (e) {
      const error = e as Error;
      if (error.message.includes("user rejected")) {
        setMessage("Transaction was cancelled.");
      } else {
        setMessage("Unable to create proposal. Please try again.");
      }
      console.error("Error creating proposal:", error);
    } finally {
      setIsCreating(false);
    }
  }, [proposalRate.address, proposalRate.abi, ethersSigner, refreshProposals, isCreating]);

  // Submit encrypted score
  const submitScore = useCallback(async (proposalId: number, score: number) => {
    if (isSubmittingRef.current || !proposalRate.address || !instance || !ethersSigner || score < 1 || score > 10) {
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setMessage(`Encrypting your vote (score: ${score})...`);

    try {
      const input = instance.createEncryptedInput(
        proposalRate.address,
        await ethersSigner.getAddress()
      );
      input.add32(score);

      const enc = await input.encrypt();

      const contract = new ethers.Contract(
        proposalRate.address,
        proposalRate.abi,
        ethersSigner
      );

      setMessage("Submitting your encrypted vote...");
      const tx = await contract.submitEncryptedScore(
        proposalId,
        enc.handles[0],
        enc.inputProof
      );

      await tx.wait();

      setMessage("Your vote has been recorded successfully!");
      setHasVoted(true);
      await refreshEncryptedScores();
    } catch (e) {
      const error = e as Error;
      if (error.message.includes("user rejected")) {
        setMessage("Transaction was cancelled.");
      } else if (error.message.includes("already voted")) {
        setMessage("You have already voted on this proposal.");
      } else {
        setMessage("Unable to submit your vote. Please try again.");
      }
      console.error("Error submitting score:", error);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [proposalRate.address, proposalRate.abi, instance, ethersSigner, refreshEncryptedScores]);

  // Decrypt scores
  const decryptScores = useCallback(async () => {
    if (isDecryptingRef.current || !proposalRate.address || !instance || !ethersSigner) {
      return;
    }

    if (!encryptedTotalScore || !encryptedVoteCount || !encryptedAverageScore) {
      setMessage("No encrypted data available to decrypt yet.");
      return;
    }

    isDecryptingRef.current = true;
    setIsDecrypting(true);
    setMessage("Preparing decryption signature...");

    try {
      const sig = await FhevmDecryptionSignature.loadOrSign(
        instance,
        [proposalRate.address],
        ethersSigner,
        fhevmDecryptionSignatureStorage
      );

      if (!sig) {
        setMessage("Unable to create decryption signature. Please try again.");
        return;
      }

      setMessage("Decrypting voting results...");
      const handles = [
        { handle: encryptedTotalScore, contractAddress: proposalRate.address },
        { handle: encryptedVoteCount, contractAddress: proposalRate.address },
        { handle: encryptedAverageScore, contractAddress: proposalRate.address },
      ];

      const res = await instance.userDecrypt(
        handles,
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        sig.contractAddresses,
        sig.userAddress,
        sig.startTimestamp,
        sig.durationDays
      );

      setClearTotalScore({ handle: encryptedTotalScore, clear: res[encryptedTotalScore as `0x${string}`] });
      setClearVoteCount({ handle: encryptedVoteCount, clear: res[encryptedVoteCount as `0x${string}`] });
      setClearAverageScore({ handle: encryptedAverageScore, clear: res[encryptedAverageScore as `0x${string}`] });

      setMessage("Results have been decrypted successfully!");
    } catch (e) {
      const error = e as Error;
      if (error.message.includes("user rejected")) {
        setMessage("Decryption signature was cancelled.");
      } else {
        setMessage("Unable to decrypt results. Please try again.");
      }
      console.error("Error decrypting scores:", error);
    } finally {
      isDecryptingRef.current = false;
      setIsDecrypting(false);
    }
  }, [proposalRate.address, instance, ethersSigner, fhevmDecryptionSignatureStorage, encryptedTotalScore, encryptedVoteCount, encryptedAverageScore]);

  // Update ref when selected proposal changes
  useEffect(() => {
    selectedProposalIdRef.current = selectedProposalId;
  }, [selectedProposalId]);

  // Clear previous encrypted/clear state when switching proposals
  useEffect(() => {
    // Reset encrypted handles and decrypted values to avoid leaking previous proposal's data
    setEncryptedTotalScore(undefined);
    setEncryptedVoteCount(undefined);
    setEncryptedAverageScore(undefined);
    setClearTotalScore(undefined);
    setClearVoteCount(undefined);
    setClearAverageScore(undefined);
    setHasVoted(false);
  }, [selectedProposalId]);

  // Auto refresh when proposal is selected
  useEffect(() => {
    if (selectedProposalId !== undefined) {
      refreshEncryptedScores();
    }
  }, [selectedProposalId, refreshEncryptedScores]);

  // Auto refresh proposals on mount
  useEffect(() => {
    refreshProposals();
  }, [refreshProposals]);

  return {
    contractAddress: proposalRate.address,
    isDeployed,
    proposals,
    selectedProposalId,
    setSelectedProposalId,
    encryptedTotalScore,
    encryptedVoteCount,
    encryptedAverageScore,
    clearTotalScore,
    clearVoteCount,
    clearAverageScore,
    isRefreshing,
    isDecrypting,
    isSubmitting,
    isCreating,
    message,
    hasVoted,
    createProposal,
    submitScore,
    decryptScores,
    refreshProposals,
    refreshEncryptedScores,
  };
};

