import { Address, Cell } from "@ton/core";
import { sha256, signVerify } from "@ton/crypto";

export type TonProofInput = {
  address: string;
  chain: string;
  publicKey: string;
  walletStateInit: string;
  proof: {
    timestamp: number;
    domain: { lengthBytes: number; value: string };
    payload: string;
    signature: string;
  };
};

function uint32BE(value: number) {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32BE(value);
  return bytes;
}

function uint32LE(value: number) {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32LE(value);
  return bytes;
}

function uint64LE(value: number) {
  const bytes = Buffer.alloc(8);
  bytes.writeBigUInt64LE(BigInt(value));
  return bytes;
}

export async function verifyTonProof(input: TonProofInput, expectedDomain: string, now = Date.now()) {
  const domainBytes = Buffer.from(input.proof.domain.value, "utf8");
  if (input.proof.domain.value !== expectedDomain || input.proof.domain.lengthBytes !== domainBytes.length) {
    throw new Error("Wallet proof was issued for a different club address.");
  }
  if (!Number.isInteger(input.proof.timestamp) || Math.abs(now / 1000 - input.proof.timestamp) > 600) {
    throw new Error("Wallet proof expired. Connect again.");
  }
  if (!/^[a-f0-9]{64}$/i.test(input.publicKey) || input.chain !== "-239") {
    throw new Error("Only TON mainnet wallets can be linked.");
  }

  const address = Address.parse(input.address);
  const stateInit = Cell.fromBase64(input.walletStateInit);
  if (!stateInit.hash().equals(address.hash) || stateInit.refs.length < 2) {
    throw new Error("Wallet contract does not match this TON address.");
  }
  const data = stateInit.refs[1]?.beginParse();
  if (!data || data.remainingBits < 288) throw new Error("Unsupported wallet contract. Try a standard TON wallet.");
  data.skip(32);
  const derivedPublicKey = data.loadBuffer(32);
  const claimedPublicKey = Buffer.from(input.publicKey, "hex");
  if (!derivedPublicKey.equals(claimedPublicKey)) throw new Error("Wallet public key could not be verified.");

  const workchain = uint32BE(address.workChain);
  const message = Buffer.concat([
    Buffer.from("ton-proof-item-v2/", "utf8"),
    workchain,
    address.hash,
    uint32LE(domainBytes.length),
    domainBytes,
    uint64LE(input.proof.timestamp),
    Buffer.from(input.proof.payload, "utf8"),
  ]);
  const messageHash = await sha256(message);
  const fullMessage = Buffer.concat([Buffer.from([0xff, 0xff]), Buffer.from("ton-connect", "utf8"), messageHash]);
  const signature = Buffer.from(input.proof.signature, "base64");
  if (signature.length !== 64 || !signVerify(await sha256(fullMessage), signature, claimedPublicKey)) {
    throw new Error("Wallet signature is invalid. Connect again.");
  }
  return address.toRawString();
}
