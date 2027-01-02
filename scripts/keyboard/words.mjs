import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const ANDROID =
  "https://android.googlesource.com/platform/packages/inputmethods/LatinIME/+/refs/heads/main/dictionaries";
const SENTENCES = "https://downloads.tatoeba.org/exports/per_language/por/por_sentences.tsv.bz2";
const ASSETS = new URL("../../targets/keyboard/assets/", import.meta.url);

const STEPS = 12;
const TOP = -3.4;
const TOP_FREQUENCY = 221;
const SLOPE = 0.082;
const SPOKEN_SHARE = 0.65;
const ENGLISH = -13.5;
const ENGLISH_FREQUENCY = 90;
const RAREST_FREQUENCY = 30;
const LONGEST = 24;
const PAIR_TIMES = 8;
const PAIRS_EACH = 24;
const START = "^";

const EXAMPLE_NAMES = new Set(
  "tom mary maria john boston sami layla ziri fadil mennad yanni tatoeba esperanto".split(" "),
);

const SPOKEN = {
  6.2: "pra né tá",
  7: "aí tô pro vc ok oi cadê",
  8: "q pq hj vcs app link pras pros tbm kkk cê ué opa email site chat",
  8.6: "ah eh oh tb mto blz vlw msg td obg pfv dps haha print online pix wifi post login feedback eita",
  9.5: "mta mt mtas mtos tds msgs qdo qnd cmg ctg fds obgd pfvr flw bj bjs abs rs rsrs kkkk kkkkk hahaha apps links prints posts chats stories zap kd oq nd ngm tlgd sdds aff ata hehe tmj mds sla slk",
};
const NEVER = new Set("ai ate ja la nao so ta to voce nda tres mes pos ve vo".split(" "));

const FINE = new Set(
  "crianças negro peito adulto seio garotas exposto botão supremacia escrava lábios coroas proibidas vacas sujo maduras playboy colegiais anormal lamber sufocar carnal cadela chupeta malcriado caminhoneira pinto auréola cofrinho lactante lactação".split(
    " ",
  ),
);

const folded = (word) =>
  word
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[-'’]/g, "");

const isWord = (word) =>
  word.length <= LONGEST && /^[A-Za-zÀ-ÖØ-öø-ÿ]+(?:[-'][A-Za-zÀ-ÖØ-öø-ÿ]+)*$/.test(word) && /^[a-z]+$/.test(folded(word));

async function download(url) {
  const answer = await fetch(url);
  if (!answer.ok) {
    throw new Error(`${url} answered ${answer.status}`);
  }
  return Buffer.from(await answer.arrayBuffer());
}

async function readAndroid(name) {
  const packed = await download(`${ANDROID}/${name}_wordlist.combined.gz?format=TEXT`);
  const text = gunzipSync(Buffer.from(packed.toString("latin1"), "base64")).toString("utf8");
  const words = new Map();
  for (const [, word, frequency, rest] of text.matchAll(/^ word=([^,]+),f=(\d+)(.*)$/gm)) {
    words.set(word, { frequency: Number(frequency), rude: rest.includes("possibly_offensive=true") });
  }
  return words;
}

async function readSentences() {
  const folder = mkdtempSync(join(tmpdir(), "keyboard-words-"));
  try {
    const packed = join(folder, "sentences.bz2");
    writeFileSync(packed, await download(SENTENCES));
    const text = execFileSync("bunzip2", ["-c", packed], { maxBuffer: 1 << 28 }).toString("utf8");
    return text
      .split("\n")
      .map((line) => line.split("\t")[2])
      .filter(Boolean);
  } finally {
    rmSync(folder, { recursive: true });
  }
}

function count(sentences) {
  const times = new Map();
  const pairs = new Map();
  let all = 0;
  const add = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
  for (const sentence of sentences) {
    let before = START;
    for (const [token] of sentence.replace(/’/g, "'").matchAll(/[\p{L}]+(?:[-'][\p{L}]+)*|[.!?…,;:]/gu)) {
      if (/[.!?…]/.test(token)) {
        before = START;
        continue;
      }
      if (/[,;:]/.test(token) || EXAMPLE_NAMES.has(token.toLowerCase())) {
        before = null;
        continue;
      }
      const word = before === START || token.length === 1 ? token.toLowerCase() : token;
      add(times, word);
      all += 1;
      if (before) {
        if (!pairs.has(before)) pairs.set(before, new Map());
        add(pairs.get(before), word);
      }
      before = word;
    }
  }
  return { times, pairs, all };
}

function weigh(android, english, { times, all }) {
  const chance = new Map();
  const quiet = new Set();
  for (const [word, { frequency }] of android) {
    if (isWord(word) && word.length > 1 && frequency >= RAREST_FREQUENCY) {
      chance.set(word, (1 - SPOKEN_SHARE) * Math.exp(TOP - (TOP_FREQUENCY - frequency) * SLOPE));
    }
  }
  for (const [word, seen] of times) {
    const known = chance.has(word);
    if (!isWord(word) || (!known && seen < (/[-']/.test(word) ? 10 : 3))) {
      continue;
    }
    const lower = word.toLowerCase();
    if (!known && lower !== word && (times.get(lower) ?? 0) >= seen) {
      continue;
    }
    chance.set(word, (chance.get(word) ?? 0) + (SPOKEN_SHARE * seen) / all);
  }
  const keys = new Map();
  for (const [word, value] of chance) {
    const key = folded(word);
    keys.set(key, [...(keys.get(key) ?? []), { word, value }]);
  }
  for (const forms of keys.values()) {
    const best = forms.reduce((one, other) => (other.value > one.value ? other : one));
    for (const { word, value } of forms) {
      const plain = word.toLowerCase() === folded(word);
      const seen = times.get(word) ?? 0;
      const accented = best.word.toLowerCase() !== folded(best.word);
      if (plain && accented && best.value > 20 * value && seen <= Math.max(2, 0.01 * (times.get(best.word) ?? 0))) {
        chance.delete(word);
      }
    }
  }
  for (const [word, { frequency }] of english) {
    if (frequency >= ENGLISH_FREQUENCY && /^[a-z]{4,}$/.test(word) && !keys.has(word)) {
      chance.set(word, Math.exp(ENGLISH));
      quiet.add(word);
    }
  }
  for (const [cost, words] of Object.entries(SPOKEN)) {
    for (const word of words.split(" ")) {
      chance.set(word, Math.max(chance.get(word) ?? 0, Math.exp(-Number(cost))));
      quiet.delete(word);
    }
  }
  for (const word of NEVER) chance.delete(word);
  for (const word of [...chance.keys()]) {
    const lower = word.toLowerCase();
    if (word === lower || !chance.has(word) || !chance.has(lower)) continue;
    if (chance.get(lower) > chance.get(word)) chance.delete(word);
    else if (chance.get(word) > 8 * chance.get(lower)) chance.delete(lower);
  }
  for (const [word, { rude }] of [...english, ...android]) {
    if (rude && !FINE.has(word)) quiet.add(word);
  }
  return { chance, quiet };
}

const byKey = ([a], [b]) => {
  const [one, other] = [folded(a), folded(b)];
  return one < other ? -1 : one > other ? 1 : a < b ? -1 : 1;
};

const [android, english, sentences] = await Promise.all([
  readAndroid("pt_BR"),
  readAndroid("en_US"),
  readSentences(),
]);
const counts = count(sentences);
const { chance, quiet } = weigh(android, english, counts);

const words = [...chance].sort(byKey).map(([word, value]) => {
  const cost = Math.min(255, Math.max(0, Math.round(-Math.log(value) * STEPS)));
  return `${word}\t${cost}${quiet.has(word) ? "!" : ""}`;
});

const pairs = [];
for (const [before, after] of counts.pairs) {
  if (before !== START && !chance.has(before)) continue;
  const all = [...after.values()].reduce((sum, times) => sum + times, 0);
  const often = [...after]
    .filter(([word, times]) => times >= PAIR_TIMES && (chance.has(word) || word.length === 1) && !quiet.has(word))
    .sort(([, a], [, b]) => b - a)
    .slice(0, PAIRS_EACH)
    .map(([word, times]) => `${word} ${Math.round(-Math.log(times / all) * STEPS)}`);
  if (often.length > 0) pairs.push(`${before}\t${often.join("\t")}`);
}

writeFileSync(new URL("words.txt", ASSETS), `${words.join("\n")}\n`);
writeFileSync(new URL("pairs.txt", ASSETS), `${pairs.sort().join("\n")}\n`);
console.log(`${words.length} words, ${pairs.length} words with a next one`);
