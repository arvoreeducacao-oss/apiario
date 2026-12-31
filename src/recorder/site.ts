import { openZumZumSession, SignedOut } from "@/account/zumzum";
import { TOOLS } from "@/tools/tools";

import type { Answer, TranscriptionGrant } from "./delivery";

type Method = "GET" | "POST" | "PUT";

const REQUEST_LIMIT_MS = 45_000;
const TRANSCRIPTION_LIMIT_MS = 15 * 60 * 1000;
const EXTENSIONS: Record<string, string> = { "audio/ogg": "ogg", "audio/mp4": "m4a" };

let site = TOOLS.zumzum.url ?? "";

async function send(method: Method, path: string, body: unknown): Promise<Answer> {
  const binary = body instanceof Uint8Array;
  const response = await fetch(`${site}${path}`, {
    method,
    credentials: "include",
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_LIMIT_MS),
    ...(body === undefined
      ? {}
      : {
          headers: { "content-type": binary ? "application/octet-stream" : "application/json" },
          body: binary ? (body as Uint8Array<ArrayBuffer>) : JSON.stringify(body),
        }),
  });
  const text = await response.text();
  try {
    return { status: response.status, body: JSON.parse(text) };
  } catch {
    return { status: response.status, body: null };
  }
}

export async function request(method: Method, path: string, body?: unknown): Promise<Answer> {
  const answer = await send(method, path, body);
  if (answer.status !== 401) {
    return answer;
  }
  site = await openZumZumSession();
  const again = await send(method, path, body);
  if (again.status === 401) {
    throw new SignedOut();
  }
  return again;
}

export async function transcribe(
  audio: { mime: string; bytes: () => Promise<Uint8Array> },
  grant: TranscriptionGrant,
): Promise<unknown> {
  const form = new FormData();
  form.append("model_id", grant.model);
  form.append("language_code", grant.language);
  form.append("tag_audio_events", "false");
  form.append("diarize", "true");
  form.append("timestamps_granularity", "word");
  for (const term of grant.keyterms ?? []) {
    form.append("keyterms", term);
  }
  const file = {
    bytes: audio.bytes,
    type: audio.mime,
    name: `audio.${EXTENSIONS[audio.mime] ?? "ogg"}`,
  };
  form.append("file", file as unknown as Blob);
  const endpoint = new URL(grant.url);
  endpoint.searchParams.set("token", grant.token);
  const response = await fetch(endpoint.toString(), {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(TRANSCRIPTION_LIMIT_MS),
  });
  if (!response.ok) {
    throw new Error(`the transcriber answered ${response.status}`);
  }
  return ((await response.json()) as { words?: unknown }).words;
}
