import { network } from "hardhat";

const { ethers } = await network.create({ network: "sepolia" });
console.log("syntax: address_index <create|sign|revoke|execute|info> <...args>")
console.log("for create args: to, amount")
console.log("for sign: id")
console.log("for revoke: id")
console.log("for execute: id")
console.log("for info: id")

const [index, action, arg1, arg2] = process.argv.slice(2);

const signers = await ethers.getSigners();
const signer = signers[Number(index)];

const multiSig = await ethers.getContractAt(
  "MultiSigContract",
  "0x91c3D7B5096D7c6deb37f2A81be9EE9e727DeeB4",
  signer
);

console.log("Acting as:", signer.address);

switch (action) {
  case "create":
    const token = new ethers.Contract(
      await multiSig.token(),
      ["function decimals() view returns (uint8)"],
      signer
    );

    await (await multiSig.start(
      arg1,
      ethers.parseUnits(arg2, await token.decimals())
    )).wait();
    break;

  case "sign":
    await (await multiSig.sign(arg1)).wait();
    break;

  case "revoke":
    await (await multiSig.revoke(arg1)).wait();
    break;

  case "execute":
    await (await multiSig.execute(arg1)).wait();
    break;

  case "info":
    console.log(await multiSig.transactions(arg1));
    break;

  default:
    throw new Error("Unknown action");
}

console.log("Done");
