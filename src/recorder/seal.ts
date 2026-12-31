import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { hsalsa, xsalsa20poly1305 } from "@noble/ciphers/salsa.js";
import { ed25519, x25519 } from "@noble/curves/ed25519.js";
import { blake2b } from "@noble/hashes/blake2.js";
import { sha256 } from "@noble/hashes/sha2.js";

import { concat, fromBase64Url, lengthPrefixed, toBase64Url, uint32, utf8 } from "@/bytes/bytes";

export type OwnerKey = {
  email: string;
  version: number;
  publicIdentity: string;
  accountSignature: string;
  endorsement: string | null;
};

export type PinnedKey = { version: number; publicIdentity: string };

export type KeyCheck = "trusted" | "first" | "rotated" | "changed" | "invalid";

export type PartKind = "audio" | "transcript";

export type AudioPartHeader = {
  v: 1;
  take: number;
  part: number;
  startedAt: number;
  offsetMs: number;
  mime: string;
  title?: string;
};

export type TranscriptLine = {
  speaker: number;
  text: string;
  startMs: number;
  endMs: number;
};

export type MeetingWrap = {
  email: string;
  kind: "owner" | "summary" | "transcript";
  keyVersion: number;
  wrap: string;
};

export type RandomBytes = (length: number) => Uint8Array;

const SEALED_PREFIX = "e2e:v1:";
const CONTENT_LABEL = "zumzum/content/v1";
const SIGNATURE_LABEL = "zumzum/signature/v1";
const FINGERPRINT_LABEL = "zumzum/identity/v1";
const SOURCE = "mic";
const IDENTITY_BYTES = 64;
const BOX_KEY_BYTES = 32;
const KEY_BYTES = 32;
const NONCE_BYTES = 24;
const WRAP_KINDS: readonly MeetingWrap["kind"][] = ["owner", "summary", "transcript"];
const SAFETY_GROUPS = 6;
const SAFETY_GROUP_BYTES = 5;
const SIGMA = Uint32Array.of(0x61707865, 0x3320646e, 0x79622d32, 0x6b206574);

function identityOf(value: string): Uint8Array | null {
  const bytes = fromBase64Url(value);
  return bytes?.byteLength === IDENTITY_BYTES ? bytes : null;
}

function signedBy(
  identity: Uint8Array,
  purpose: string,
  message: Uint8Array,
  signature: string | null,
): boolean {
  const bytes = signature ? fromBase64Url(signature) : null;
  if (bytes?.byteLength !== 64) {
    return false;
  }
  const signed = concat([
    utf8(SIGNATURE_LABEL),
    lengthPrefixed(utf8(purpose)),
    lengthPrefixed(message),
  ]);
  try {
    return ed25519.verify(bytes, signed, identity.subarray(BOX_KEY_BYTES));
  } catch {
    return false;
  }
}

export function checkOwnerKey(key: OwnerKey, pinned: PinnedKey | null): KeyCheck {
  const identity = identityOf(key.publicIdentity);
  const email = utf8(key.email.trim().toLowerCase());
  if (!identity || !signedBy(identity, "account", concat([identity, email]), key.accountSignature)) {
    return "invalid";
  }
  if (!pinned) {
    return "first";
  }
  if (pinned.publicIdentity === key.publicIdentity) {
    return "trusted";
  }
  const previous = identityOf(pinned.publicIdentity);
  const endorsed =
    previous !== null &&
    key.version === pinned.version + 1 &&
    signedBy(
      previous,
      "key-change",
      concat([identity, uint32(key.version)]),
      key.endorsement,
    );
  return endorsed ? "rotated" : "changed";
}

function boxPublicKey(key: OwnerKey): Uint8Array {
  const identity = identityOf(key.publicIdentity);
  if (!identity) {
    throw new Error("invalid public identity");
  }
  return identity.slice(0, BOX_KEY_BYTES);
}

function words(bytes: Uint8Array): Uint32Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Uint32Array.from({ length: bytes.byteLength / 4 }, (_, index) =>
    view.getUint32(index * 4, true),
  );
}

function boxKey(secret: Uint8Array, publicKey: Uint8Array): Uint8Array {
  const derived = new Uint32Array(8);
  hsalsa(SIGMA, words(x25519.getSharedSecret(secret, publicKey)), new Uint32Array(4), derived);
  const key = new Uint8Array(KEY_BYTES);
  const view = new DataView(key.buffer);
  derived.forEach((word, index) => view.setUint32(index * 4, word, true));
  return key;
}

function wrapKey(key: Uint8Array, publicKey: Uint8Array, random: RandomBytes): Uint8Array {
  const secret = random(KEY_BYTES);
  const ephemeral = x25519.getPublicKey(secret);
  const nonce = blake2b(concat([ephemeral, publicKey]), { dkLen: NONCE_BYTES });
  const sealed = xsalsa20poly1305(boxKey(secret, publicKey), nonce).encrypt(key);
  secret.fill(0);
  return concat([ephemeral, sealed]);
}

export function sealPart(
  input: { meetingId: string; kind: PartKind; seq: number; plain: Uint8Array; owner: OwnerKey },
  random: RandomBytes,
): Uint8Array {
  const key = random(KEY_BYTES);
  const nonce = random(NONCE_BYTES);
  const aad = concat([
    utf8(CONTENT_LABEL),
    lengthPrefixed(utf8(input.meetingId.toLowerCase())),
    lengthPrefixed(utf8(`web/${input.kind}/${SOURCE}/${input.seq}`)),
  ]);
  const wrap = wrapKey(key, boxPublicKey(input.owner), random);
  const body = xchacha20poly1305(key, nonce, aad).encrypt(input.plain);
  key.fill(0);
  return concat([wrap, utf8(SEALED_PREFIX), nonce, body]);
}

export function meetingWraps(owner: OwnerKey, random: RandomBytes): MeetingWrap[] {
  const publicKey = boxPublicKey(owner);
  return WRAP_KINDS.map((kind) => {
    const key = random(KEY_BYTES);
    const wrap = toBase64Url(wrapKey(key, publicKey, random));
    key.fill(0);
    return { email: owner.email, kind, keyVersion: owner.version, wrap };
  });
}

export function audioPart(header: AudioPartHeader, audio: Uint8Array): Uint8Array {
  return concat([lengthPrefixed(utf8(JSON.stringify(header))), audio]);
}

export function transcriptPart(take: number, lines: readonly TranscriptLine[]): Uint8Array {
  return utf8(JSON.stringify({ v: 1, take, lines }));
}

export function safetyCode(owner: OwnerKey): string {
  const identity = identityOf(owner.publicIdentity);
  if (!identity) {
    throw new Error("invalid public identity");
  }
  const print = sha256(concat([utf8(FINGERPRINT_LABEL), identity]));
  return Array.from({ length: SAFETY_GROUPS }, (_, group) => {
    const bytes = print.subarray(group * SAFETY_GROUP_BYTES, (group + 1) * SAFETY_GROUP_BYTES);
    const value = bytes.reduce((sum, byte) => sum * 256 + byte, 0);
    return String(value % 100_000).padStart(5, "0");
  }).join(" ");
}
