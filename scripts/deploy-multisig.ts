import { network } from "hardhat";

const { ethers } = await network.create();

const [owner, signer1, signer2] = await ethers.getSigners();

const tokenAddress = "0xD73ED600962b5570d8fAC5822892c777eEeFBcF8"; //MTK

const multiSig = await ethers.deployContract("MultiSigContract", [
    tokenAddress,
    [owner.address, signer1.address, signer2.address],
    2
]);

await multiSig.waitForDeployment();

console.log("MultiSig:", await multiSig.getAddress());
console.log("Signer 0:", owner.address);
console.log("Signer 1:", signer1.address);
console.log("Signer 2:", signer2.address);

