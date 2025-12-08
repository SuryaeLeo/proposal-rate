"use client";

import { useFhevm } from "../fhevm/useFhevm";
import { useInMemoryStorage } from "../hooks/useInMemoryStorage";
import { useMetaMaskEthersSigner } from "../hooks/metamask/useMetaMaskEthersSigner";
import { useProposalRate } from "@/hooks/useProposalRate";
import { useState, useEffect } from "react";

export const ProposalRateDemo = () => {
  const { storage: fhevmDecryptionSignatureStorage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    accounts,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
    error: fhevmError,
  } = useFhevm({
    provider,
    chainId,
    initialMockChains,
    enabled: true,
  });

  const proposalRate = useProposalRate({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const [newProposalDescription, setNewProposalDescription] = useState("");
  const [scoreToSubmit, setScoreToSubmit] = useState<number>(5);
  const [showMessage, setShowMessage] = useState(false);

  // Auto-hide message after 5 seconds
  useEffect(() => {
    if (proposalRate.message) {
      setShowMessage(true);
      const timer = setTimeout(() => {
        setShowMessage(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [proposalRate.message]);

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-indigo-600 rounded-full mb-4">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Proposal Rate</h1>
            <p className="text-gray-600 mb-8">Privacy-Preserving DAO Voting System</p>
          </div>
          <button
            onClick={connect}
            className="inline-flex items-center px-8 py-4 bg-indigo-600 text-white font-semibold rounded-lg shadow-lg hover:bg-indigo-700 active:bg-indigo-800 transition-all duration-200 transform hover:scale-105"
          >
            <svg className="w-6 h-6 mr-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M22.8 7.3L13.5 1.4c-.8-.5-1.9-.5-2.7 0L1.5 7.3c-.8.5-.8 1.4 0 1.9l9.3 5.9c.8.5 1.9.5 2.7 0l9.3-5.9c.8-.5.8-1.4 0-1.9zm-10.5 8.4l-9.3-5.9c-.8-.5-.8-1.4 0-1.9l9.3-5.9c.8-.5 1.9-.5 2.7 0l9.3 5.9c.8.5.8 1.4 0 1.9l-9.3 5.9c-.8.5-1.9.5-2.7 0z" />
            </svg>
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }

  if (proposalRate.isDeployed === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 border-l-4 border-red-500">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-8 w-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Contract Not Deployed</h3>
              <p className="text-gray-700 mb-4">
                The ProposalRate contract is not deployed on the current network (Chain ID: {chainId}).
              </p>
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <p className="text-sm font-mono text-gray-800">
                  cd contracts && npm run deploy:local
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const formatAddress = (address: string) => {
    if (!address) return "";
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getMessageStyle = (message: string) => {
    if (message.toLowerCase().includes("success") || message.toLowerCase().includes("created")) {
      return "bg-green-50 border-green-200 text-green-800";
    } else if (message.toLowerCase().includes("failed") || message.toLowerCase().includes("error")) {
      return "bg-red-50 border-red-200 text-red-800";
    } else if (message.toLowerCase().includes("submitting") || message.toLowerCase().includes("creating") || message.toLowerCase().includes("decrypting")) {
      return "bg-blue-50 border-blue-200 text-blue-800";
    }
    return "bg-gray-50 border-gray-200 text-gray-800";
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-indigo-600 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">ProposalRate</h1>
              <p className="text-indigo-100 mt-1">Privacy-Preserving DAO Voting System</p>
            </div>
            <div className="hidden md:flex items-center space-x-4">
              <div className="bg-indigo-700 rounded-lg px-4 py-2">
                <div className="text-xs text-indigo-200 uppercase tracking-wide">Chain ID</div>
                <div className="text-sm font-semibold">{chainId}</div>
              </div>
              <div className="bg-indigo-700 rounded-lg px-4 py-2">
                <div className="text-xs text-indigo-200 uppercase tracking-wide">Account</div>
                <div className="text-sm font-mono font-semibold">{formatAddress(accounts?.[0] || "")}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Message Banner */}
      {showMessage && proposalRate.message && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
          <div className={`rounded-lg border p-4 ${getMessageStyle(proposalRate.message)}`}>
            <div className="flex items-start">
              <div className="flex-shrink-0">
                {proposalRate.message.toLowerCase().includes("success") ? (
                  <svg className="h-5 w-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                ) : proposalRate.message.toLowerCase().includes("failed") || proposalRate.message.toLowerCase().includes("error") ? (
                  <svg className="h-5 w-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5 text-blue-600 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                )}
              </div>
              <div className="ml-3 flex-1">
                <p className="text-sm font-medium">{proposalRate.message}</p>
              </div>
              <button
                onClick={() => setShowMessage(false)}
                className="ml-3 flex-shrink-0 inline-flex text-gray-400 hover:text-gray-600"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Info & Create */}
          <div className="lg:col-span-1 space-y-6">
            {/* System Info Card */}
            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">System Information</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <span className="text-sm text-gray-600">Contract Address</span>
                  <span className="text-sm font-mono font-semibold text-gray-900">
                    {formatAddress(proposalRate.contractAddress || "")}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <span className="text-sm text-gray-600">FHEVM Status</span>
                  <span className={`badge ${fhevmStatus === 'ready' ? 'badge-success' : 'badge-warning'}`}>
                    {fhevmStatus}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-gray-600">Total Proposals</span>
                  <span className="text-sm font-bold text-indigo-600">{proposalRate.proposals.length}</span>
                </div>
              </div>
            </div>

            {/* Create Proposal Card */}
            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Create New Proposal
              </h2>
              <div className="space-y-3">
                <textarea
                  value={newProposalDescription}
                  onChange={(e) => setNewProposalDescription(e.target.value)}
                  placeholder="Describe your proposal..."
                  rows={4}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-indigo-500 focus:outline-none text-gray-900 placeholder-gray-400 resize-none"
                />
                <button
                  disabled={!newProposalDescription || proposalRate.isCreating}
                  onClick={() => {
                    proposalRate.createProposal(newProposalDescription);
                    setNewProposalDescription("");
                  }}
                  className="w-full inline-flex items-center justify-center px-4 py-3 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 active:bg-indigo-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {proposalRate.isCreating ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Creating...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Create Proposal
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column - Proposals List */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-md border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-gray-900 flex items-center">
                  <svg className="w-6 h-6 mr-2 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  All Proposals
                </h2>
              </div>
              <div className="p-6">
                {proposalRate.proposals.length === 0 ? (
                  <div className="text-center py-12">
                    <svg className="mx-auto h-16 w-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <h3 className="mt-4 text-lg font-semibold text-gray-900">No proposals yet</h3>
                    <p className="mt-2 text-sm text-gray-600">Create your first proposal to get started!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {proposalRate.proposals.map((proposal) => (
                      <div key={proposal.id}>
                        <div
                          className={`p-5 border-2 rounded-lg cursor-pointer transition-all duration-200 ${
                            proposalRate.selectedProposalId === proposal.id
                              ? "border-indigo-500 bg-indigo-50 shadow-md"
                              : "border-gray-200 hover:border-indigo-300 hover:shadow-sm"
                          }`}
                          onClick={() => {
                            if (proposalRate.selectedProposalId === proposal.id) {
                              proposalRate.setSelectedProposalId(undefined);
                            } else {
                              proposalRate.setSelectedProposalId(proposal.id);
                            }
                          }}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-indigo-600 text-white">
                                  #{proposal.id}
                                </span>
                                {proposal.isInitialized && (
                                  <span className="badge badge-success">Active</span>
                                )}
                              </div>
                              <p className="text-base font-semibold text-gray-900 mb-1">{proposal.description}</p>
                              <p className="text-sm text-gray-600">
                                Created by {formatAddress(proposal.creator)}
                              </p>
                            </div>
                            <svg
                              className={`w-6 h-6 text-gray-400 transition-transform duration-200 ${
                                proposalRate.selectedProposalId === proposal.id ? "rotate-180" : ""
                              }`}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </div>
                        </div>

                        {/* Expanded Proposal Details */}
                        {proposalRate.selectedProposalId === proposal.id && (
                          <div className="mt-4 space-y-4 pl-4">
                            {/* Voting Section */}
                            <div className="bg-white rounded-lg border-2 border-gray-200 p-5">
                              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                                <svg className="w-5 h-5 mr-2 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                </svg>
                                Cast Your Vote
                              </h3>
                              {proposalRate.hasVoted ? (
                                <div className="flex items-center p-4 bg-green-50 border border-green-200 rounded-lg">
                                  <svg className="w-6 h-6 text-green-600 mr-3" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                  </svg>
                                  <span className="text-green-800 font-semibold">You have already voted on this proposal</span>
                                </div>
                              ) : (
                                <div>
                                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                                    Rate this proposal (1-10):
                                  </label>
                                  <div className="flex items-center gap-4">
                                    <input
                                      type="range"
                                      min="1"
                                      max="10"
                                      value={scoreToSubmit}
                                      onChange={(e) => setScoreToSubmit(Number(e.target.value))}
                                      className="flex-1 h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                                    />
                                    <div className="flex items-center justify-center w-16 h-12 bg-indigo-600 text-white text-xl font-bold rounded-lg">
                                      {scoreToSubmit}
                                    </div>
                                  </div>
                                  <button
                                    disabled={proposalRate.isSubmitting || scoreToSubmit < 1 || scoreToSubmit > 10}
                                    onClick={() => proposalRate.submitScore(proposalRate.selectedProposalId!, scoreToSubmit)}
                                    className="mt-4 w-full inline-flex items-center justify-center px-6 py-3 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 active:bg-indigo-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                  >
                                    {proposalRate.isSubmitting ? (
                                      <>
                                        <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Encrypting and Submitting...
                                      </>
                                    ) : (
                                      <>
                                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                        </svg>
                                        Submit Encrypted Vote
                                      </>
                                    )}
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Encrypted Results Section */}
                            <div className="bg-white rounded-lg border-2 border-gray-200 p-5">
                              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                                <svg className="w-5 h-5 mr-2 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                                Encrypted Results
                              </h3>
                              <div className="space-y-3 mb-4">
                                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                                  <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                                    Total Score (Encrypted)
                                  </div>
                                  <div className="text-sm font-mono text-gray-800 break-all">
                                    {proposalRate.encryptedTotalScore ? `${proposalRate.encryptedTotalScore.slice(0, 30)}...` : "Not available"}
                                  </div>
                                </div>
                                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                                  <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                                    Vote Count (Encrypted)
                                  </div>
                                  <div className="text-sm font-mono text-gray-800 break-all">
                                    {proposalRate.encryptedVoteCount ? `${proposalRate.encryptedVoteCount.slice(0, 30)}...` : "Not available"}
                                  </div>
                                </div>
                                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                                  <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                                    Average Score (Encrypted)
                                  </div>
                                  <div className="text-sm font-mono text-gray-800 break-all">
                                    {proposalRate.encryptedAverageScore ? `${proposalRate.encryptedAverageScore.slice(0, 30)}...` : "Not available"}
                                  </div>
                                </div>
                              </div>
                              <button
                                disabled={!proposalRate.encryptedAverageScore || proposalRate.isDecrypting}
                                onClick={proposalRate.decryptScores}
                                className="w-full inline-flex items-center justify-center px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg shadow-md hover:bg-purple-700 active:bg-purple-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {proposalRate.isDecrypting ? (
                                  <>
                                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Decrypting Results...
                                  </>
                                ) : (
                                  <>
                                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                                    </svg>
                                    Decrypt Results
                                  </>
                                )}
                              </button>
                            </div>

                            {/* Decrypted Results Section */}
                            {(proposalRate.clearTotalScore || proposalRate.clearVoteCount || proposalRate.clearAverageScore) && (
                              <div className="bg-green-50 rounded-lg border-2 border-green-500 p-5">
                                <h3 className="text-lg font-bold text-green-900 mb-4 flex items-center">
                                  <svg className="w-5 h-5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                  Decrypted Results
                                </h3>
                                <div className="space-y-3">
                                  {proposalRate.clearTotalScore && (
                                    <div className="bg-white rounded-lg p-4 border border-green-200">
                                      <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                                        Total Score
                                      </div>
                                      <div className="text-2xl font-bold text-green-700">
                                        {String(proposalRate.clearTotalScore.clear)}
                                      </div>
                                    </div>
                                  )}
                                  {proposalRate.clearVoteCount && (
                                    <div className="bg-white rounded-lg p-4 border border-green-200">
                                      <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                                        Total Votes
                                      </div>
                                      <div className="text-2xl font-bold text-green-700">
                                        {String(proposalRate.clearVoteCount.clear)}
                                      </div>
                                    </div>
                                  )}
                                  {proposalRate.clearAverageScore && (
                                    <div className="bg-white rounded-lg p-4 border border-green-200">
                                      <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                                        Average Score
                                      </div>
                                      <div className="text-2xl font-bold text-green-700">
                                        {(Number(proposalRate.clearAverageScore.clear) / 100).toFixed(2)}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
