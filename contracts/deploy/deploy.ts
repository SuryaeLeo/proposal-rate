import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedProposalRate = await deploy("ProposalRate", {
    from: deployer,
    log: true,
    waitConfirmations: 1,
  });

  console.log(`ProposalRate contract: `, deployedProposalRate.address);
};
export default func;
func.id = "deploy_proposalRate"; // id required to prevent reexecution
func.tags = ["ProposalRate"];

