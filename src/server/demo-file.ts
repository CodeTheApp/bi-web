import "server-only";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { publishAdminEvent } from "@/server/admin-events/event-bus";
import { demoFileEvent } from "@/server/admin-events/demo-file-event";

/**
 * Modo demonstração: guarda o estado em data/*.json para sobreviver a reinícios do servidor local.
 * A pasta data/ fica fora do git. Apagar o arquivo volta ao estado inicial.
 */
const dir = () => join(/* turbopackIgnore: true */ process.cwd(), "data");

export function readDemo<T>(name: string): T | null {
  const file = join(dir(), name);
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch (e) {
    console.error(`[demo] ${name} ilegível, começando do zero:`, e instanceof Error ? e.message : e);
    return null;
  }
}

const timers = new Map<string, ReturnType<typeof setTimeout>>();

/** Substitui o arquivo de estado inteiro de uma vez. */
export function writeDemo(name: string, data: unknown) {
  mkdirSync(dir(), { recursive: true });
  const file = join(dir(), name);
  const temporary = `${file}.${process.pid}.tmp`;
  writeFileSync(temporary, JSON.stringify(data));
  renameSync(temporary, file);
}

/** Grava logo depois da última mudança (agrupa várias mudanças seguidas numa escrita só). */
export function writeDemoSoon(name: string, data: () => unknown) {
  const event = demoFileEvent(name);
  if (event) publishAdminEvent(event.topics, event.workspace);
  clearTimeout(timers.get(name));
  timers.set(
    name,
    setTimeout(() => {
      try {
        writeDemo(name, data());
      } catch (e) {
        console.error(`[demo] não consegui gravar ${name}:`, e instanceof Error ? e.message : e);
      }
    }, 250),
  );
}
