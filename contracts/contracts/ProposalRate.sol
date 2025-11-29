// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, euint32, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title ProposalRate - Privacy-preserving DAO voting system with encrypted scoring
/// @notice A DAO system where members submit encrypted scores (1-10) for proposals.
/// All calculations (sum, average) are performed on encrypted data using FHEVM.
/// @author ProposalRate DApp
contract ProposalRate is ZamaEthereumConfig {
    /// @notice Proposal structure containing encrypted voting data
    struct Proposal {
        uint256 id;
        string description;
        address creator;
        uint256 createdAt;
        bool exists;
        // Encrypted voting data
        euint32 encryptedTotalScore;  // Sum of all encrypted scores
        euint32 encryptedVoteCount;   // Encrypted count of votes (for compatibility)
        euint32 encryptedAverageScore; // Encrypted average score scaled by 100 (see notes below)
        uint32 voteCountPlain;        // Plaintext vote count (required as FHE division denominator must be clear)
        bool isInitialized;           // Whether the proposal has been initialized
    }

    /// @notice Mapping from proposal ID to Proposal
    mapping(uint256 => Proposal) public proposals;

    /// @notice Mapping from (proposalId, voter) to whether they have voted
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    /// @notice Counter for proposal IDs
    uint256 private _proposalCounter;

    /// @notice Event emitted when a new proposal is created
    event ProposalCreated(uint256 indexed proposalId, address indexed creator, string description);

    /// @notice Event emitted when a member submits an encrypted score
    event ScoreSubmitted(uint256 indexed proposalId, address indexed voter);

    /// @notice Event emitted when proposal voting data is initialized
    event ProposalInitialized(uint256 indexed proposalId);

    /// @notice Creates a new proposal
    /// @param description The description of the proposal
    /// @return proposalId The ID of the newly created proposal
    function createProposal(string memory description) external returns (uint256) {
        uint256 proposalId = _proposalCounter;
        _proposalCounter++;

        proposals[proposalId] = Proposal({
            id: proposalId,
            description: description,
            creator: msg.sender,
            createdAt: block.timestamp,
            exists: true,
            encryptedTotalScore: euint32.wrap(0),
            encryptedVoteCount: euint32.wrap(0),
            encryptedAverageScore: euint32.wrap(0),
            voteCountPlain: 0,
            isInitialized: false
        });

        emit ProposalCreated(proposalId, msg.sender, description);
        return proposalId;
    }

    /// @notice Submits an encrypted score for a proposal
    /// @param proposalId The ID of the proposal
    /// @param encryptedScore The encrypted score value (should be 1-10)
    /// @param inputProof The proof for the encrypted input
    /// @dev Each member can only vote once per proposal
    function submitEncryptedScore(
        uint256 proposalId,
        externalEuint32 encryptedScore,
        bytes calldata inputProof
    ) external {
        require(proposals[proposalId].exists, "Proposal does not exist");
        require(!hasVoted[proposalId][msg.sender], "Already voted on this proposal");

        // Convert external encrypted input to internal euint32
        euint32 encryptedEuint32 = FHE.fromExternal(encryptedScore, inputProof);

        Proposal storage proposal = proposals[proposalId];

        if (!proposal.isInitialized) {
            // Initialize the proposal with the first vote
            proposal.encryptedTotalScore = encryptedEuint32;
            proposal.encryptedVoteCount = FHE.asEuint32(1);
            proposal.voteCountPlain = 1;

            // Average scaled by 100: (total * 100) / count
            //  - 100 and count are plaintext as required by FHE division
            proposal.encryptedAverageScore = FHE.div(FHE.mul(encryptedEuint32, uint32(100)), proposal.voteCountPlain);
            proposal.isInitialized = true;
            emit ProposalInitialized(proposalId);
        } else {
            // Add the new score to the total
            proposal.encryptedTotalScore = FHE.add(proposal.encryptedTotalScore, encryptedEuint32);
            
            // Increment the vote count (both encrypted and plaintext)
            proposal.encryptedVoteCount = FHE.add(proposal.encryptedVoteCount, FHE.asEuint32(1));
            proposal.voteCountPlain += 1;
            
            // Recompute encrypted average, scaled by 100, using plaintext denominator
            // averageScaled = (encryptedTotalScore * 100) / voteCountPlain
            proposal.encryptedAverageScore = FHE.div(
                FHE.mul(proposal.encryptedTotalScore, uint32(100)),
                proposal.voteCountPlain
            );
        }

        // Mark this voter as having voted
        hasVoted[proposalId][msg.sender] = true;

        // Grant ACL permissions for decryption
        FHE.allowThis(proposal.encryptedTotalScore);
        FHE.allow(proposal.encryptedTotalScore, msg.sender);
        
        FHE.allowThis(proposal.encryptedVoteCount);
        FHE.allow(proposal.encryptedVoteCount, msg.sender);
        
        FHE.allowThis(proposal.encryptedAverageScore);
        FHE.allow(proposal.encryptedAverageScore, msg.sender);

        emit ScoreSubmitted(proposalId, msg.sender);
    }

    /// @notice Gets the encrypted total score for a proposal
    /// @param proposalId The ID of the proposal
    /// @return The encrypted total score
    function getEncryptedTotalScore(uint256 proposalId) external view returns (euint32) {
        require(proposals[proposalId].exists, "Proposal does not exist");
        return proposals[proposalId].encryptedTotalScore;
    }

    /// @notice Gets the encrypted vote count for a proposal
    /// @param proposalId The ID of the proposal
    /// @return The encrypted vote count
    function getEncryptedVoteCount(uint256 proposalId) external view returns (euint32) {
        require(proposals[proposalId].exists, "Proposal does not exist");
        return proposals[proposalId].encryptedVoteCount;
    }

    /// @notice Gets the encrypted average score for a proposal
    /// @param proposalId The ID of the proposal
    /// @return The encrypted average score
    function getEncryptedAverageScore(uint256 proposalId) external view returns (euint32) {
        require(proposals[proposalId].exists, "Proposal does not exist");
        return proposals[proposalId].encryptedAverageScore;
    }

    /// @notice Gets proposal information
    /// @param proposalId The ID of the proposal
    /// @return id The proposal ID
    /// @return description The proposal description
    /// @return creator The address of the proposal creator
    /// @return createdAt The timestamp when the proposal was created
    /// @return isInitialized Whether the proposal has been initialized with votes
    function getProposal(uint256 proposalId) external view returns (
        uint256 id,
        string memory description,
        address creator,
        uint256 createdAt,
        bool isInitialized
    ) {
        require(proposals[proposalId].exists, "Proposal does not exist");
        Proposal storage proposal = proposals[proposalId];
        return (
            proposal.id,
            proposal.description,
            proposal.creator,
            proposal.createdAt,
            proposal.isInitialized
        );
    }

    /// @notice Checks if a voter has already voted on a proposal
    /// @param proposalId The ID of the proposal
    /// @param voter The address of the voter
    /// @return Whether the voter has voted
    function checkHasVoted(uint256 proposalId, address voter) external view returns (bool) {
        return hasVoted[proposalId][voter];
    }

    /// @notice Gets the total number of proposals
    /// @return The total number of proposals created
    function getProposalCount() external view returns (uint256) {
        return _proposalCounter;
    }
}

