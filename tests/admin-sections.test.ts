import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/shared/api/supabase/env", () => ({ hasSupabase: false }));
const files = vi.hoisted(() => new Map<string, unknown>());
vi.mock("@/server/demo-file", () => ({
  readDemo: (file: string) => structuredClone(files.get(file) ?? null),
  writeDemo: (file: string, data: unknown) => files.set(file, structuredClone(data)),
}));

import { SECTION_KEYS } from "@/entities/site-content";
import { seedContent } from "@/entities/site-content";
import { demoRepo, getDemoAdminStore, type DemoStore } from "@/server/admin/repo-demo";
import { setDemoDataMode } from "@/server/demo-workspace";

const memory = globalThis as typeof globalThis & { __biDemo?: DemoStore; __biDemoEmpty?: DemoStore; __biDemoWorkspace?: unknown };
afterEach(() => {
  delete memory.__biDemo;
  delete memory.__biDemoEmpty;
  delete memory.__biDemoWorkspace;
  files.clear();
});

describe("demo storefront settings", () => {
  it("restores the saved storefront setting without enabling another workspace", async () => {
    const repo = demoRepo();
    const settings = await repo.settings();
    expect(settings.store?.storefrontEnabled).toBe(false);
    await repo.saveSettings({ ...settings, store: { ...settings.store!, storefrontEnabled: true } });
    delete memory.__biDemo;

    expect((await demoRepo().settings()).store?.storefrontEnabled).toBe(true);
    setDemoDataMode("empty");
    expect((await demoRepo().settings()).store?.storefrontEnabled).toBe(false);
  });
});

describe("home section management", () => {
  it("changes order without publishing drafts or resetting order on later edits", async () => {
    const repo = demoRepo();
    const initial = await repo.sections();
    const hero = initial.find((row) => row.key === "hero")!;
    await repo.saveSection("hero", { ...hero.draft, title: "Rascunho ainda não publicado" }, false);
    const order = [...SECTION_KEYS].reverse();
    await repo.reorderSections(order);
    await repo.setSectionVisible("contato", false);
    await repo.saveSection("quem", initial.find((row) => row.key === "quem")!.draft, true);
    delete memory.__biDemo;
    const rows = await demoRepo().sections();
    expect(rows.map((row) => row.key)).toEqual(order);
    const saved = rows.find((row) => row.key === "hero")!;
    expect(saved.draft.title).toBe("Rascunho ainda não publicado");
    expect(saved.published.title).toBe(hero.published.title);
    expect(saved.status).toBe("rascunho");
    expect(rows.find((row) => row.key === "contato")!.published.visible).toBe(false);
    expect(seedContent.sections.contato.visible).toBe(true);
  });

  it("restores published sections and keeps the empty workspace separate after a restart", async () => {
    const repo = demoRepo();
    const hero = (await repo.sections()).find((row) => row.key === "hero")!;
    await repo.saveSection("hero", { ...hero.draft, title: "Publicação preservada" }, true);
    setDemoDataMode("empty");
    await demoRepo().saveSection("hero", { ...hero.draft, title: "Outro workspace" }, false);
    delete memory.__biDemo;
    delete memory.__biDemoEmpty;

    const emptyHero = getDemoAdminStore("empty").sections.find((row) => row.key === "hero");
    expect(emptyHero?.draft.title).toBe("Outro workspace");
    expect(emptyHero?.published.visible).toBe(false);
    expect(getDemoAdminStore("examples").sections.find((row) => row.key === "hero")?.published.title).toBe("Publicação preservada");
  });

  it("adds newly editable blocks to legacy data without losing existing changes", async () => {
    const repo = demoRepo();
    const hero = (await repo.sections()).find((row) => row.key === "hero")!;
    await repo.saveSection("hero", { ...hero.draft, title: "Texto preservado" }, false);
    memory.__biDemo!.sections = memory.__biDemo!.sections.filter((row) => !["faixa", "cobogos", "portfolio"].includes(row.key));
    const rows = await demoRepo().sections();
    expect(rows.map((row) => row.key)).toEqual(SECTION_KEYS);
    expect(rows.find((row) => row.key === "hero")!.draft.title).toBe("Texto preservado");
    expect(rows.find((row) => row.key === "hero")!.published.title).toBe(hero.published.title);
  });
});
