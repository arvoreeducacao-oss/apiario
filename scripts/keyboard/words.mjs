import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const ANDROID =
  "https://android.googlesource.com/platform/packages/inputmethods/LatinIME/+/refs/heads/main/dictionaries";
const SENTENCES = "https://downloads.tatoeba.org/exports/per_language";
const ASSETS = new URL("../../targets/keyboard/assets/", import.meta.url);

const STEPS = 12;
const TOP = -3.4;
const TOP_FREQUENCY = 221;
const SLOPE = 0.082;
const SPOKEN_SHARE = 0.65;
const LONGEST = 24;
const PAIRS_EACH = 24;
const START = "^";

const EXAMPLE_NAMES = new Set(
  "tom mary maria john boston sami layla ziri fadil mennad yanni tatoeba esperanto".split(" "),
);

const listed = (text) => new Set(text.split(" "));

const PORTUGUESE = {
  name: "pt",
  dictionary: "pt_BR",
  sentences: "por",
  rarestFrequency: 30,
  pairTimes: 8,
  accepts: (word, { frequency }, seen) => frequency !== undefined || seen >= (/[-']/.test(word) ? 10 : 3),
  lowered: (word) => word.toLowerCase(),
  spoken: {
    6.2: "pra né tá",
    7: "aí tô pro vc ok oi cadê",
    8: "q pq hj vcs app link pras pros tbm kkk cê ué opa email site chat",
    8.6: "ah eh oh tb mto blz vlw msg td obg pfv dps haha print online pix wifi post login feedback eita",
    9.5: "mta mt mtas mtos tds msgs qdo qnd cmg ctg fds obgd pfvr flw bj bjs abs rs rsrs kkkk kkkkk hahaha apps links prints posts chats stories zap kd oq nd ngm tlgd sdds aff ata hehe tmj mds sla slk",
  },
  never: listed("ai ate ja la nao so ta to voce nda tres mes pos ve vo"),
  fine: listed(
    "crianças negro peito adulto seio garotas exposto botão supremacia escrava lábios coroas proibidas vacas sujo maduras playboy colegiais anormal lamber sufocar carnal cadela chupeta malcriado caminhoneira pinto auréola cofrinho lactante lactação",
  ),
};

const ENGLISH = {
  name: "en",
  dictionary: "en_US",
  sentences: "eng",
  rarestFrequency: 60,
  pairTimes: 30,
  accepts: (word, { frequency = -1 }, seen) => {
    if (word.length === 1) return word === "a" || word === "I";
    if (/^[A-Z]/.test(word) && !word.startsWith("I'")) {
      return !word.endsWith("'s") && (frequency >= 90 || (frequency > 0 && seen >= 20));
    }
    if (word.endsWith("'s")) return frequency > 0 && seen >= 50;
    if (word.length < 4) return frequency >= 100 || (frequency > 0 && seen >= 20);
    return frequency >= 60 || (frequency > 0 && seen >= 10);
  },
  lowered: (word) => (/^I(?:'|$)/.test(word) ? word : word.toLowerCase()),
  spoken: {
    7.5: "ok okay yeah hey hi",
    8.5: "gonna wanna gotta lol thanks pls thx btw app email online website",
    9.5: "repo deploy merge commit backend frontend login logout feedback blog emoji selfie podcast omg idk tbh asap fyi wifi apps repos emails",
  },
  never: listed("cant wont im ive i id'd"),
  fine: listed(
    "asap kW screw screws screwed screwing serials urine urinary fetus uterus morphine supremacy penetration seminal stud nasty",
  ),
};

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

async function readSentences(language) {
  const folder = mkdtempSync(join(tmpdir(), "keyboard-words-"));
  try {
    const packed = join(folder, "sentences.bz2");
    writeFileSync(packed, await download(`${SENTENCES}/${language}/${language}_sentences.tsv.bz2`));
    const text = execFileSync("bunzip2", ["-c", packed], { maxBuffer: 1 << 28 }).toString("utf8");
    return text
      .split("\n")
      .map((line) => line.split("\t")[2])
      .filter(Boolean);
  } finally {
    rmSync(folder, { recursive: true });
  }
}

function count(sentences, lowered) {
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
      if (/[,;:]/.test(token) || EXAMPLE_NAMES.has(token.toLowerCase().replace(/'s$/, ""))) {
        before = null;
        continue;
      }
      const word = before === START || token.length === 1 ? lowered(token) : token;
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

function weigh({ rarestFrequency, accepts, spoken, never }, android, { times, all }) {
  const chance = new Map();
  for (const [word, { frequency }] of android) {
    if (
      isWord(word) && word.length > 1 && frequency >= rarestFrequency &&
      accepts(word, { frequency }, times.get(word) ?? 0)
    ) {
      chance.set(word, (1 - SPOKEN_SHARE) * Math.exp(TOP - (TOP_FREQUENCY - frequency) * SLOPE));
    }
  }
  for (const [word, seen] of times) {
    const known = chance.has(word);
    if (!isWord(word) || (!known && !accepts(word, android.get(word) ?? {}, seen))) {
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
  for (const [cost, words] of Object.entries(spoken)) {
    for (const word of words.split(" ")) {
      chance.set(word, Math.max(chance.get(word) ?? 0, Math.exp(-Number(cost))));
    }
  }
  for (const word of never) chance.delete(word);
  for (const word of [...chance.keys()]) {
    const lower = word.toLowerCase();
    if (word === lower || !chance.has(word) || !chance.has(lower)) continue;
    if (chance.get(lower) > chance.get(word)) chance.delete(word);
    else if (chance.get(word) > 8 * chance.get(lower)) chance.delete(lower);
  }
  return chance;
}

const byKey = ([a], [b]) => {
  const [one, other] = [folded(a), folded(b)];
  return one < other ? -1 : one > other ? 1 : a < b ? -1 : 1;
};

function write(language, { chance, pairs: followed }, rude) {
  const isQuiet = (word) => rude.has(word) && !language.fine.has(word);
  const words = [...chance].sort(byKey).map(([word, value]) => {
    const cost = Math.min(255, Math.max(0, Math.round(-Math.log(value) * STEPS)));
    return `${word}\t${cost}${isQuiet(word) ? "!" : ""}`;
  });
  const pairs = [];
  for (const [before, after] of followed) {
    if (before !== START && !chance.has(before)) continue;
    const all = [...after.values()].reduce((sum, times) => sum + times, 0);
    const often = [...after]
      .filter(([word, times]) => times >= language.pairTimes && (chance.has(word) || word.length === 1) && !isQuiet(word))
      .sort(([, a], [, b]) => b - a)
      .slice(0, PAIRS_EACH)
      .map(([word, times]) => `${word} ${Math.round(-Math.log(times / all) * STEPS)}`);
    if (often.length > 0) pairs.push(`${before}\t${often.join("\t")}`);
  }
  writeFileSync(new URL(`words-${language.name}.txt`, ASSETS), `${words.join("\n")}\n`);
  writeFileSync(new URL(`pairs-${language.name}.txt`, ASSETS), `${pairs.sort().join("\n")}\n`);
  console.log(`${language.name}: ${words.length} words, ${pairs.length} words with a next one`);
}

const LANGUAGES = [PORTUGUESE, ENGLISH];
const dictionaries = await Promise.all(LANGUAGES.map(({ dictionary }) => readAndroid(dictionary)));
const rude = new Set(dictionaries.flatMap((words) => [...words].filter(([, { rude }]) => rude).map(([word]) => word)));
for (const [at, language] of LANGUAGES.entries()) {
  const counts = count(await readSentences(language.sentences), language.lowered);
  write(language, { chance: weigh(language, dictionaries[at], counts), pairs: counts.pairs }, rude);
}
