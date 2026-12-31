/* global __dirname, expect, it */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MODULES = join(__dirname, "../../modules");

function eventsOf(module) {
  const folder = join(MODULES, module, "ios");
  const files = existsSync(folder) ? readdirSync(folder, { recursive: true, encoding: "utf8" }) : [];
  return files
    .filter((file) => file.endsWith("Module.swift"))
    .flatMap((file) => {
      const declared = /\bEvents\(([^)]*)\)/.exec(readFileSync(join(folder, file), "utf8"));
      return [...(declared?.[1] ?? "").matchAll(/"(\w+)"/g)].map(([, name]) => name ?? "");
    });
}

it("gives each event of the native modules a name of its own, because iOS sends an event to every module with that name", () => {
  const names = readdirSync(MODULES).flatMap(eventsOf);
  expect(names).toContain("onCall");
  expect(names.filter((name, at) => names.indexOf(name) !== at)).toEqual([]);
});
