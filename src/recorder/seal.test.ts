import sodium from "libsodium-wrappers";

import { concat, fromBase64Url, fromUtf8, lengthPrefixed, toBase64Url, uint32, utf8 } from "@/bytes/bytes";
import {
  audioPart,
  checkOwnerKey,
  meetingWraps,
  type OwnerKey,
  safetyCode,
  sealPart,
} from "./seal";

const EMAIL = "ana@example.com";
const MEETING = "0F7D3A1C-0000-4000-8000-000000000001";

type Account = {
  key: OwnerKey;
  boxPublic: Uint8Array;
  boxSecret: Uint8Array;
  signSecret: Uint8Array;
};

const random = (length: number) => Uint8Array.from(sodium.randombytes_buf(length));

function sign(purpose: string, message: Uint8Array, secret: Uint8Array): string {
  const signed = concat([
    utf8("zumzum/signature/v1"),
    lengthPrefixed(utf8(purpose)),
    lengthPrefixed(message),
  ]);
  return toBase64Url(sodium.crypto_sign_detached(signed, secret));
}

function newAccount(version = 1, previous?: Account): Account {
  const box = sodium.crypto_box_keypair();
  const signing = sodium.crypto_sign_keypair();
  const identity = concat([box.publicKey, signing.publicKey]);
  return {
    key: {
      email: EMAIL,
      version,
      publicIdentity: toBase64Url(identity),
      accountSignature: sign("account", concat([identity, utf8(EMAIL)]), signing.privateKey),
      endorsement: previous
        ? sign("key-change", concat([identity, uint32(version)]), previous.signSecret)
        : null,
    },
    boxPublic: box.publicKey,
    boxSecret: box.privateKey,
    signSecret: signing.privateKey,
  };
}

const pinOf = ({ key }: Account) => ({ version: key.version, publicIdentity: key.publicIdentity });

beforeAll(() => sodium.ready);

describe("sealing for the computer", () => {
  it("makes a part only the owner opens, bound to the meeting and its place", () => {
    const account = newAccount();
    const plain = utf8("um pedaço de áudio");
    const sealed = sealPart({ meetingId: MEETING, kind: "audio", seq: 7, plain, owner: account.key }, random);

    const partKey = sodium.crypto_box_seal_open(
      sealed.subarray(0, 80),
      account.boxPublic,
      account.boxSecret,
    );
    expect(fromUtf8(sealed.subarray(80, 87))).toBe("e2e:v1:");
    const open = (field: string) =>
      sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
        null,
        sealed.subarray(111),
        concat([
          utf8("zumzum/content/v1"),
          lengthPrefixed(utf8(MEETING.toLowerCase())),
          lengthPrefixed(utf8(field)),
        ]),
        sealed.subarray(87, 111),
        partKey,
      );
    expect(fromUtf8(open("web/audio/mic/7"))).toBe("um pedaço de áudio");
    expect(() => open("web/audio/mic/8")).toThrow();
  });

  it("wraps a different key for each part of the meeting", () => {
    const account = newAccount(3);
    const wraps = meetingWraps(account.key, random);
    const keys = wraps.map(({ wrap }) =>
      sodium.crypto_box_seal_open(
        fromBase64Url(wrap) ?? new Uint8Array(),
        account.boxPublic,
        account.boxSecret,
      ),
    );
    expect(wraps.map(({ kind }) => kind)).toEqual(["owner", "summary", "transcript"]);
    expect(wraps.every(({ email, keyVersion }) => email === EMAIL && keyVersion === 3)).toBe(true);
    expect(new Set(keys.map((key) => toBase64Url(key))).size).toBe(3);
    expect(keys.every((key) => key.byteLength === 32)).toBe(true);
  });

  it("puts the header before the audio", () => {
    const header = { v: 1, take: 0, part: 2, startedAt: 10, offsetMs: 20, mime: "audio/ogg" } as const;
    const plain = audioPart(header, Uint8Array.of(9, 8, 7));
    const length = new DataView(plain.buffer).getUint32(0, false);
    expect(JSON.parse(fromUtf8(plain.subarray(4, 4 + length)))).toEqual(header);
    expect([...plain.subarray(4 + length)]).toEqual([9, 8, 7]);
  });
});

describe("the key of the account", () => {
  it("is trusted when it is the one we know", () => {
    const account = newAccount();
    expect(checkOwnerKey(account.key, null)).toBe("first");
    expect(checkOwnerKey(account.key, pinOf(account))).toBe("trusted");
  });

  it("follows a change signed by the previous key", () => {
    const old = newAccount();
    expect(checkOwnerKey(newAccount(2, old).key, pinOf(old))).toBe("rotated");
  });

  it("asks the person about a change nobody signed", () => {
    const old = newAccount();
    expect(checkOwnerKey(newAccount(2).key, pinOf(old))).toBe("changed");
    expect(checkOwnerKey(newAccount(3, old).key, pinOf(old))).toBe("changed");
  });

  it("is refused when the signature belongs to another account", () => {
    const account = newAccount();
    expect(checkOwnerKey({ ...account.key, email: "bia@example.com" }, null)).toBe("invalid");
    expect(checkOwnerKey({ ...account.key, publicIdentity: "curta" }, null)).toBe("invalid");
    expect(
      checkOwnerKey({ ...account.key, accountSignature: newAccount().key.accountSignature }, null),
    ).toBe("invalid");
  });

  it("has a code people can compare", () => {
    expect(safetyCode(newAccount().key)).toMatch(/^\d{5}( \d{5}){5}$/);
  });
});

describe("base64url", () => {
  it("goes and comes back for every length", () => {
    for (let length = 0; length < 70; length += 1) {
      const bytes = random(length || 1).subarray(0, length);
      const text = toBase64Url(bytes);
      expect(text).toBe(sodium.to_base64(bytes, sodium.base64_variants.URLSAFE_NO_PADDING));
      expect([...(fromBase64Url(text) ?? [])]).toEqual([...bytes]);
    }
  });

  it("refuses what is not base64url", () => {
    expect(fromBase64Url("a+b/")).toBeNull();
    expect(fromBase64Url("abcde")).toBeNull();
  });
});
