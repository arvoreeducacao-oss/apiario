import { type TranscriptLine, transcriptPart } from "./seal";

export type ScribeWord = {
  text: string;
  type?: string;
  start?: number | null;
  end?: number | null;
  speaker_id?: string | null;
};

const PAUSE_SECONDS = 1.5;
const LONG_LINE = 500;
const MAX_PART_BYTES = 2 * 1024 * 1024 - 1024;

type OpenLine = { speaker: number; text: string; start: number; end: number };

function isWord(value: unknown): value is ScribeWord {
  return typeof value === "object" && value !== null && "text" in value && typeof value.text === "string";
}

function closeLine({ speaker, text, start, end }: OpenLine): TranscriptLine[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!/[\p{L}\p{N}]/u.test(clean)) {
    return [];
  }
  return [
    { speaker, text: clean, startMs: Math.round(start * 1000), endMs: Math.round(end * 1000) },
  ];
}

export function linesFrom(words: unknown): TranscriptLine[] {
  const speakers: string[] = [];
  const lines: TranscriptLine[] = [];
  let open: OpenLine | null = null;
  for (const word of Array.isArray(words) ? words.filter(isWord) : []) {
    if (word.type === "audio_event") {
      continue;
    }
    if (word.type === "spacing") {
      if (open) {
        open.text += word.text;
      }
      continue;
    }
    const id = word.speaker_id ?? "";
    if (!speakers.includes(id)) {
      speakers.push(id);
    }
    const speaker = speakers.indexOf(id) + 1;
    const start = word.start ?? 0;
    const end = word.end ?? start;
    const breaks: boolean =
      open !== null &&
      (open.speaker !== speaker ||
        start - open.end > PAUSE_SECONDS ||
        (open.text.length > LONG_LINE && /[.?!]\s*$/.test(open.text)));
    if (open && !breaks) {
      open.text += word.text;
      open.end = end;
    } else {
      if (open) {
        lines.push(...closeLine(open));
      }
      open = { speaker, text: word.text, start, end };
    }
  }
  return open ? [...lines, ...closeLine(open)] : lines;
}

export function splitLines(lines: TranscriptLine[]): TranscriptLine[][] {
  if (lines.length <= 1 || transcriptPart(0, lines).byteLength <= MAX_PART_BYTES) {
    return lines.length > 0 ? [lines] : [];
  }
  const middle = Math.ceil(lines.length / 2);
  return [...splitLines(lines.slice(0, middle)), ...splitLines(lines.slice(middle))];
}
