import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("MultiSigContract", function () {
    let multiSig: any;
    let token: any;
    let owner: any;
    let signer1: any;
    let signer2: any;
    let receiver: any;

    beforeEach(async function () {
        [owner, signer1, signer2, receiver] = await ethers.getSigners();

        token = await ethers.deployContract("TestToken");

        multiSig = await ethers.deployContract("MultiSigContract", [
            await token.getAddress(),
            [owner.address, signer1.address, signer2.address],
            2
        ]);

        await token.transfer(await multiSig.getAddress(), 1000);
    });

    it("Should have correct signers and threshold", async function () {
        expect(await multiSig.threshold()).to.equal(2n);
        expect(await multiSig.isSigner(owner.address)).to.equal(true);
        expect(await multiSig.isSigner(receiver.address)).to.equal(false);
    });

    it("Should create a transaction", async function () {
        await multiSig.start(receiver.address, 100);

        const transaction = await multiSig.transactions(0);

        expect(transaction.to).to.equal(receiver.address);
        expect(transaction.amount).to.equal(100n);
        expect(transaction.executed).to.equal(false);
        expect(transaction.signatures).to.equal(0n);
    });

    it("Should sign a transaction", async function () {
        await multiSig.start(receiver.address, 100);
        await multiSig.connect(signer1).sign(0);

        const transaction = await multiSig.transactions(0);

        expect(transaction.signatures).to.equal(1n);
    });

    it("Should not allow signing twice", async function () {
        await multiSig.start(receiver.address, 100);
        await multiSig.connect(signer1).sign(0);

        await expect(
            multiSig.connect(signer1).sign(0)
        ).to.revert(ethers);
    });

    it("Should revoke a signature", async function () {
        await multiSig.start(receiver.address, 100);
        await multiSig.connect(signer1).sign(0);
        await multiSig.connect(signer1).revoke(0);

        const transaction = await multiSig.transactions(0);

        expect(transaction.signatures).to.equal(0n);
    });

    it("Should not revoke a missing signature", async function () {
        await multiSig.start(receiver.address, 100);

        await expect(
            multiSig.connect(signer1).revoke(0)
        ).to.revert(ethers);
    });

    it("Should not execute without enough signatures", async function () {
        await multiSig.start(receiver.address, 100);
        await multiSig.connect(signer1).sign(0);

        await expect(multiSig.execute(0)).to.revert(ethers);
    });

    it("Should execute with enough signatures", async function () {
        await multiSig.start(receiver.address, 100);

        await multiSig.connect(signer1).sign(0);
        await multiSig.connect(signer2).sign(0);

        await multiSig.execute(0);

        expect(await token.balanceOf(receiver.address)).to.equal(100n);
        expect(await token.balanceOf(await multiSig.getAddress()))
            .to.equal(900n);

        const transaction = await multiSig.transactions(0);

        expect(transaction.executed).to.equal(true);
    });

    it("Should not execute a transaction twice", async function () {
        await multiSig.start(receiver.address, 100);

        await multiSig.connect(signer1).sign(0);
        await multiSig.connect(signer2).sign(0);

        await multiSig.execute(0);

        await expect(multiSig.execute(0)).to.revert(ethers);
    });

    it("Should not allow non-signers to create transactions", async function () {
        await expect(
            multiSig.connect(receiver).start(receiver.address, 100)
        ).to.be.revertedWith("Not a signer");
    });

    it("Should not allow non-signers to sign transactions", async function () {
        await multiSig.start(receiver.address, 100);

        await expect(
            multiSig.connect(receiver).sign(0)
        ).to.be.revertedWith("Not a signer");
    });
});
