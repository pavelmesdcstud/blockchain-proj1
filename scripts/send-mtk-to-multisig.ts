import { network } from "hardhat";

const { ethers } = await network.create();
const [owner] = await ethers.getSigners();

const multiSig = await ethers.getContractAt(
    "MultiSigContract",
    "0x91c3D7B5096D7c6deb37f2A81be9EE9e727DeeB4"
);

const token = new ethers.Contract(
    await multiSig.token(),
    [
        "function transfer(address to, uint256 amount) returns (bool)",
        "function decimals() view returns (uint8)",
        "function balanceOf(address account) view returns (uint256)"
    ],
    owner
);

await (await token.transfer(
    await multiSig.getAddress(),
    ethers.parseUnits("100", await token.decimals())
)).wait();

console.log("MultiSig balance:", ethers.formatUnits(
    await token.balanceOf(await multiSig.getAddress()),
    await token.decimals()
));
