import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button, Chip, SplitButton, Tag } from "../src";

const read = (f: string) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");
const rule = (f: string, sel: string) => [...read(f).matchAll(/(?:^|\n)([^\n{}]+) \{([^}]*)\}/g)].filter((m) => m[1] === sel).map((m) => m[2]).join(";");
const cls = (ui: React.ReactElement, sel: string) => render(ui).container.querySelector(sel)!.classList;
const more = { label: "Настройки", onClick: () => undefined };
const noop = () => undefined;

describe("оптика капсул: правило", () => {
  it("поправка края текста — площадь, которую срезает скругление", () => {
    expect(read("styles/tokens.css")).toMatch(/--vs-pill-edge: calc\(1 - pi \/ 4\)/);
  });
  it("Button: к отступу текста добавляется поправка, но только у капсулы", () => {
    expect(rule("components/Button.css", ".vs-button")).toMatch(/--vs-button-edge: calc\([^;]*var\(--vs-button-pill, 0\) \* var\(--vs-button-box\) \/ 2 \* var\(--vs-pill-edge\)\)/);
    expect(rule("components/Button.css", ".vs-button--pill")).toContain("--vs-button-pill: 1");
    expect(rule("components/Button.css", ".vs-kiosk")).toContain("--vs-button-pill: 1");
  });
  it("Button, SplitButton, Chip, Tag: иконка у края стоит на равном отступе со всех сторон", () => {
    expect(rule("components/Button.css", ".vs-button")).toContain("(var(--vs-button-box) - var(--vs-button-lead)) / 2");
    expect(rule("components/SplitButton.css", ".vs-split__main--lead")).toContain("- var(--vs-split-lead)) / 2");
    expect(rule("components/Chip.css", ".vs-chip--count")).toContain("(var(--vs-chip-inner) - var(--vs-badge-size)) / 2");
    expect(rule("components/Chip.css", ".vs-chip--external")).toContain("(var(--vs-chip-inner) - var(--vs-chip-icon-height)) / 2");
    expect(rule("components/Tag.css", ".vs-tag--icon")).toContain("(var(--vs-tag-inner) - var(--vs-tag-icon-height)) / 2");
  });
  it("SplitButton: стрелка по центру своей половины, без ручного сдвига", () => {
    expect(rule("components/SplitButton.css", ".vs-split__more")).toMatch(/padding: 0;/);
    expect(read("components/SplitButton.css")).not.toContain("--vs-split-more-p");
  });
});

describe("оптика капсул: когда применяется", () => {
  it("Button: иконка или лампа перед подписью", () => {
    expect(cls(<Button icon="plus">Добавить</Button>, "button").contains("vs-button--lead")).toBe(true);
    expect(cls(<Button indicator="lamp">Баня</Button>, "button").contains("vs-button--lead")).toBe(true);
  });
  it("Button: без иконки, без подписи и на всю ширину отступы симметричны", () => {
    expect(cls(<Button>Добавить</Button>, "button").contains("vs-button--lead")).toBe(false);
    expect(cls(<Button icon="plus" aria-label="Добавить" />, "button").contains("vs-button--lead")).toBe(false);
    expect(cls(<Button icon="plus" block>Добавить</Button>, "button").contains("vs-button--lead")).toBe(false);
  });
  it("SplitButton: иконка или лампа; без них — отступ текста", () => {
    expect(cls(<SplitButton icon="clock" onClick={noop} more={more}>Встречи</SplitButton>, ".vs-split__main").contains("vs-split__main--lead")).toBe(true);
    expect(cls(<SplitButton indicator="lamp" onClick={noop} more={more}>Сон</SplitButton>, ".vs-split__main").contains("vs-split__main--lead")).toBe(true);
    expect(cls(<SplitButton onClick={noop} more={more}>Двор</SplitButton>, ".vs-split__main").contains("vs-split__main--lead")).toBe(false);
  });
  it("Chip: счётчик или стрелка последними; стрелка важнее", () => {
    expect(cls(<Chip count={0}>Архив</Chip>, ".vs-chip").contains("vs-chip--count")).toBe(true);
    const both = cls(<Chip href="#" external count={12}>Ритм</Chip>, ".vs-chip");
    expect(both.contains("vs-chip--external")).toBe(true);
    expect(both.contains("vs-chip--count")).toBe(false);
    const plain = cls(<Chip>Дом</Chip>, ".vs-chip");
    expect(plain.contains("vs-chip--count") || plain.contains("vs-chip--external")).toBe(false);
    expect(cls(<Chip external onClick={noop}>Не ссылка</Chip>, ".vs-chip").contains("vs-chip--external")).toBe(false);
  });
  it("Tag: только с иконкой", () => {
    expect(cls(<Tag icon="check">VPN</Tag>, ".vs-tag").contains("vs-tag--icon")).toBe(true);
    expect(cls(<Tag>VPN</Tag>, ".vs-tag").contains("vs-tag--icon")).toBe(false);
  });
});
