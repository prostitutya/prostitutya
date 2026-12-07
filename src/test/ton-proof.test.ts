import { describe, expect, it } from "vitest";
import { Address, beginCell } from "@ton/core";
import { getSecureRandomBytes, keyPairFromSeed, sha256, sign } from "@ton/crypto";
import { verifyTonProof } from "@/lib/ton-proof";

async function makeWalletProof(overrides?: { timestamp?: number; tamper?: boolean }) {
  const seed = await getSecureRandomBytes(32);
  const keys = keyPairFromSeed(seed);
  const code = beginCell().storeUint(7, 8).endCell();
  const data = beginCell().storeUint(0, 32).storeBuffer(keys.publicKey).endCell();
  const state = beginCell().storeUint(0, 2).storeMaybeRef(code).storeMaybeRef(data).endCell();
  const address = new Address(0, state.hash());
  const timestamp = overrides?.timestamp ?? 1_800_000_000;
  const domain = { lengthBytes: 10, value: "putya.test" };
  const payload = "verified-challenge";
  const domainLength = Buffer.alloc(4);
  domainLength.writeUInt32LE(domain.lengthBytes);
  const time = Buffer.alloc(8);
  time.writeBigUInt64LE(BigInt(timestamp));
  const workchain = Buffer.alloc(4);
  workchain.writeUInt32BE(0);
  const message = Buffer.concat([
    Buffer.from("ton-proof-item-v2/"), workchain, address.hash,
    domainLength, Buffer.from(domain.value), time, Buffer.from(payload),
  ]);
  const messageHash = await sha256(message);
  const fullMessage = Buffer.concat([Buffer.from([0xff, 0xff]), Buffer.from("ton-connect"), messageHash]);
  const signature = await sign(await sha256(fullMessage), keys.secretKey);
  if (overrides?.tamper) signature[0] = (signature[0] ?? 0) ^ 1;
  return {
    expectedAddress: address.toRawString(),
    input: {
      address: address.toRawString(),
      proof: {
        timestamp,
        domain,
        payload,
        signature: signature.toString("base64"),
      },
      chain: "-239",
      publicKey: keys.publicKey.toString("hex"),
      walletStateInit: state.toBoc().toString("base64"),
    },
  };
}

describe("TON Connect proof verification", () => {
  it("re-derives the address and public key from stateInit and accepts a valid signature", async () => {
    const { input, expectedAddress } = await makeWalletProof();
    await expect(verifyTonProof(input, "putya.test", 1_800_000_000_000)).resolves.toBe(expectedAddress);
  });

  it("rejects a tampered signature even when all other fields are valid", async () => {
    const { input } = await makeWalletProof({ tamper: true });
    await expect(verifyTonProof(input, "putya.test", 1_800_000_000_000)).rejects.toThrow("Wallet signature is invalid");
  });

  it("rejects stale proof timestamps", async () => {
    const { input } = await makeWalletProof({ timestamp: 1_799_999_000 });
    await expect(verifyTonProof(input, "putya.test", 1_800_000_000_000)).rejects.toThrow("expired");
  });

  it("rejects a proof created for another domain", async () => {
    const { input } = await makeWalletProof();
    await expect(verifyTonProof(input, "other.test", 1_800_000_000_000)).rejects.toThrow("different club address");
  });
});
