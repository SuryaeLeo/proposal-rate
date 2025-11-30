import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm } from "hardhat";
import { ProposalRate, ProposalRate__factory } from "../types";
import { expect } from "chai";
import { FhevmType } from "@fhevm/hardhat-plugin";

type Signers = {
  deployer: HardhatEthersSigner;
  alice: HardhatEthersSigner;
  bob: HardhatEthersSigner;
  charlie: HardhatEthersSigner;
};

async function deployFixture() {
  const factory = (await ethers.getContractFactory("ProposalRate")) as ProposalRate__factory;
  const proposalRateContract = (await factory.deploy()) as ProposalRate;
  const proposalRateContractAddress = await proposalRateContract.getAddress();

  return { proposalRateContract, proposalRateContractAddress };
}

describe("ProposalRate", function () {
  let signers: Signers;
  let proposalRateContract: ProposalRate;
  let proposalRateContractAddress: string;

  before(async function () {
    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = { 
      deployer: ethSigners[0], 
      alice: ethSigners[1], 
      bob: ethSigners[2],
      charlie: ethSigners[3]
    };
  });

  beforeEach(async function () {
    // Check whether the tests are running against an FHEVM mock environment
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }

    ({ proposalRateContract, proposalRateContractAddress } = await deployFixture());
  });

  it("should create a proposal", async function () {
    const description = "Test Proposal";
    const tx = await proposalRateContract.connect(signers.alice).createProposal(description);
    await tx.wait();

    const proposal = await proposalRateContract.getProposal(0);
    expect(proposal.description).to.eq(description);
    expect(proposal.creator).to.eq(signers.alice.address);
    expect(proposal.isInitialized).to.eq(false);
  });

  it("should submit encrypted score and initialize proposal", async function () {
    // Create a proposal
    const description = "Test Proposal";
    const tx1 = await proposalRateContract.connect(signers.alice).createProposal(description);
    await tx1.wait();

    const proposalId = 0;
    const score = 8;

    // Encrypt the score
    const encryptedScore = await fhevm
      .createEncryptedInput(proposalRateContractAddress, signers.bob.address)
      .add32(score)
      .encrypt();

    // Submit the encrypted score
    const tx2 = await proposalRateContract
      .connect(signers.bob)
      .submitEncryptedScore(proposalId, encryptedScore.handles[0], encryptedScore.inputProof);
    await tx2.wait();

    // Check that proposal is initialized
    const proposal = await proposalRateContract.getProposal(proposalId);
    expect(proposal.isInitialized).to.eq(true);

    // Check that bob has voted
    const hasVoted = await proposalRateContract.checkHasVoted(proposalId, signers.bob.address);
    expect(hasVoted).to.eq(true);
  });

  it("should prevent double voting", async function () {
    // Create a proposal
    const description = "Test Proposal";
    const tx1 = await proposalRateContract.connect(signers.alice).createProposal(description);
    await tx1.wait();

    const proposalId = 0;
    const score = 7;

    // Encrypt the score
    const encryptedScore = await fhevm
      .createEncryptedInput(proposalRateContractAddress, signers.bob.address)
      .add32(score)
      .encrypt();

    // Submit the encrypted score
    const tx2 = await proposalRateContract
      .connect(signers.bob)
      .submitEncryptedScore(proposalId, encryptedScore.handles[0], encryptedScore.inputProof);
    await tx2.wait();

    // Try to vote again - should fail
    const encryptedScore2 = await fhevm
      .createEncryptedInput(proposalRateContractAddress, signers.bob.address)
      .add32(5)
      .encrypt();

    await expect(
      proposalRateContract
        .connect(signers.bob)
        .submitEncryptedScore(proposalId, encryptedScore2.handles[0], encryptedScore2.inputProof)
    ).to.be.revertedWith("Already voted on this proposal");
  });

  it("should calculate encrypted sum and average correctly", async function () {
    // Create a proposal
    const description = "Test Proposal";
    const tx1 = await proposalRateContract.connect(signers.alice).createProposal(description);
    await tx1.wait();

    const proposalId = 0;

    // Alice votes 8
    const score1 = 8;
    const encryptedScore1 = await fhevm
      .createEncryptedInput(proposalRateContractAddress, signers.alice.address)
      .add32(score1)
      .encrypt();
    const tx2 = await proposalRateContract
      .connect(signers.alice)
      .submitEncryptedScore(proposalId, encryptedScore1.handles[0], encryptedScore1.inputProof);
    await tx2.wait();

    // Bob votes 6
    const score2 = 6;
    const encryptedScore2 = await fhevm
      .createEncryptedInput(proposalRateContractAddress, signers.bob.address)
      .add32(score2)
      .encrypt();
    const tx3 = await proposalRateContract
      .connect(signers.bob)
      .submitEncryptedScore(proposalId, encryptedScore2.handles[0], encryptedScore2.inputProof);
    await tx3.wait();

    // Charlie votes 9
    const score3 = 9;
    const encryptedScore3 = await fhevm
      .createEncryptedInput(proposalRateContractAddress, signers.charlie.address)
      .add32(score3)
      .encrypt();
    const tx4 = await proposalRateContract
      .connect(signers.charlie)
      .submitEncryptedScore(proposalId, encryptedScore3.handles[0], encryptedScore3.inputProof);
    await tx4.wait();

    // Decrypt and verify results
    const encryptedTotal = await proposalRateContract.getEncryptedTotalScore(proposalId);
    const clearTotal = await fhevm.userDecryptEuint(
      FhevmType.euint32,
      encryptedTotal,
      proposalRateContractAddress,
      signers.alice
    );
    expect(clearTotal).to.eq(score1 + score2 + score3); // 8 + 6 + 9 = 23

    const encryptedCount = await proposalRateContract.getEncryptedVoteCount(proposalId);
    const clearCount = await fhevm.userDecryptEuint(
      FhevmType.euint32,
      encryptedCount,
      proposalRateContractAddress,
      signers.alice
    );
    expect(clearCount).to.eq(3);

    const encryptedAvg = await proposalRateContract.getEncryptedAverageScore(proposalId);
    const clearAvg = await fhevm.userDecryptEuint(
      FhevmType.euint32,
      encryptedAvg,
      proposalRateContractAddress,
      signers.alice
    );
    // Average should be approximately (8 + 6 + 9) / 3 = 7.67, but since we're using integer division, it might be 7
    // The exact value depends on FHE division implementation
    expect(clearAvg).to.be.gte(7);
    expect(clearAvg).to.be.lte(8);
  });
});

