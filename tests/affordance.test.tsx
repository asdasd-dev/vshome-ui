import { render } from "@testing-library/react";
import { allCss } from "./css";
import { Link, List, ListRow } from "../src";

const rules = (css: string) => [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1]!.trim(), body: m[2]! }));
const PRESSABLE = /\.vs-(button|icon-button|split)(--[\w-]+)?(?=[\s.:\[,]|$)/;

describe("нажимаемое видно в покое, без наведения", () => {
  it("у кнопок нет прозрачной подложки ни в одном варианте", () => {
    const bad = rules(allCss()).filter((r) => PRESSABLE.test(r.sel) && !/\s+button\b/.test(r.sel)
      && /(^|;)\s*(background|--vs-button-bg)\s*:\s*(transparent|none)\s*(;|$)/.test(r.body));
    expect(bad.map((r) => r.sel)).toEqual([]);
  });

  it("на плитке с обложкой подложка ghost-кнопок плотнее, чтобы читалась поверх картинки", () => {
    expect(rules(allCss()).find((r) => r.sel === ".vs-tile--backdrop" && r.body.includes("--vs-ghost-bg"))!.body).toMatch(/--vs-ghost-bg: color-mix\(in srgb, var\(--vs-surface-1\) \d+%, transparent\)/);
  });

  it("переключатель soft — дорожка на поверхности кнопок, выбранный — как нажатая кнопка", () => {
    const soft = rules(allCss()).filter((r) => r.sel.startsWith(".vs-segment--soft"));
    expect(soft.find((r) => r.sel === ".vs-segment--soft")!.body).toContain("var(--vs-surface-2)");
    expect(soft.find((r) => r.sel.includes("[aria-pressed=\"true\"]"))!.body).toContain("var(--vs-accent-soft)");
  });

  it("строка списка, которая открывается, — с шевроном; обычная — без", () => {
    const { container } = render(<List><ListRow title="Окулист" onClick={() => {}} /><ListRow title="Lenta" href="#/x" /><ListRow title="Daily" /></List>);
    const rows = [...container.querySelectorAll(".vs-list-row")];
    expect(rows.map((r) => !!r.querySelector(".vs-list-row__go"))).toEqual([true, true, false]);
  });

  it("строка выбора без шеврона: тап выбирает, а не открывает подробности", () => {
    const { container } = render(<List><ListRow title="Молочное" onClick={() => {}} chevron={false} /></List>);
    expect(container.querySelector(".vs-list-row__go")).toBeNull();
    expect(container.querySelector("button.vs-list-row__inner")).not.toBeNull();
  });

  it("нейтральная метка на приглушённой карточке получает светлую подложку, а не цвет самой карточки", () => {
    const sheet = rules(allCss());
    expect(sheet.find((r) => r.sel === ".vs-card--muted")!.body).toMatch(/--vs-chip-neutral: var\(--vs-panel\)/);
    expect(sheet.find((r) => r.sel === ".vs-tag")!.body).toMatch(/--vs-tag-soft: var\(--vs-chip-neutral, var\(--vs-surface-2\)\)/);
    expect(sheet.find((r) => r.sel === ".vs-badge--muted")!.body).toMatch(/--vs-badge-bg: var\(--vs-chip-neutral, var\(--vs-surface-2\)\)/);
  });

  it("на сенсорном экране маленький чип и ссылка дают зону нажатия не меньше 32 px, не сдвигая текст", () => {
    const css = allCss();
    expect(css).toMatch(/@media \(pointer: coarse\) \{ \.vs-chip--sm \{ min-height: calc\(32px/);
    expect(css).toMatch(/@media \(pointer: coarse\) \{ \.vs-link \{ padding-block: var\(--vs-space-1_5\); margin-block: calc\(-1 \* var\(--vs-space-1_5\)\); \} \}/);
  });

  it("вложенная карточка по умолчанию своего цвета, а не цвета родителя с тоном", () => {
    expect(rules(allCss()).find((r) => r.sel === ".vs-card--default")!.body).toMatch(/--vs-card-bg: var\(--vs-surface-1\)/);
  });

  it("скрытая подпись поля не выпадает за край экрана: поле — опора для неё", () => {
    expect(rules(allCss()).find((r) => r.sel === ".vs-field")!.body).toMatch(/position: relative/);
  });

  it("кнопки в подвале листа переносятся на новую строку, а не обрезаются", () => {
    const sheet = rules(allCss());
    expect(sheet.find((r) => r.sel === ".vs-sheet__foot")!.body).toMatch(/flex-wrap: wrap/);
    expect(sheet.find((r) => r.sel === ".vs-sheet__foot > .vs-button")!.body).toMatch(/flex: 1 1 0; min-width: fit-content/);
  });

  it("на сенсорном экране флажок и радиокнопка с подписью дают зону нажатия не меньше 32 px", () => {
    expect(allCss()).toMatch(/@media \(pointer: coarse\) \{ \.vs-checkbox, \.vs-radio \{ padding-block: var\(--vs-space-1_5\); \} \}/);
  });

  it("длинный заголовок шапки переносится на вторую строку, а не обрезается сразу", () => {
    const body = rules(allCss()).find((r) => r.sel === ".vs-page-header__title")!.body;
    expect(body).toMatch(/-webkit-line-clamp: 2/);
    expect(body).not.toMatch(/white-space: nowrap/);
  });

  it("текст в поле выбора с тем же отступом слева, что в текстовом поле", () => {
    const sheet = rules(allCss());
    expect(sheet.find((r) => r.sel === ".vs-select__trigger")!.body).toMatch(/padding: var\(--vs-space-2\) var\(--vs-space-3\)/);
    expect(sheet.find((r) => r.sel === ".vs-text-field")!.body).toMatch(/padding: var\(--vs-space-2\) var\(--vs-space-3\)/);
  });

  it("код набран моноширинным шрифтом системы, а не запасным Courier", () => {
    const styles = (f: string) => require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "src", "styles", f), "utf8");
    expect(styles("tokens.css")).toMatch(/--vs-font-mono: ui-monospace/);
    expect(rules(styles("base.css")).find((r) => r.sel === "code, kbd, samp, pre")!.body).toMatch(/font-family: var\(--vs-font-mono\)/);
    expect(rules(allCss()).find((r) => r.sel === ".vs-prose code")!.body).toMatch(/font-family: var\(--vs-font-mono\)/);
  });

  it("заголовок строки можно показать в три строки", () => {
    const { container } = render(<List><ListRow title="Чай черный DOLCE ALBERO с бергамотом" titleLines={3} sub="Лента" /></List>);
    expect(container.querySelector(".vs-list-row__name--3")).not.toBeNull();
    expect(rules(allCss()).find((r) => r.sel === ".vs-list-row__name--3, .vs-list-row__title--3")!.body).toMatch(/-webkit-line-clamp: 3/);
  });

  it("ссылка на касании подчёркнута, приглушённая — всегда", () => {
    const css = allCss();
    expect(css).toMatch(/@media \(hover: none\) \{ \.vs-link \{[^}]*text-decoration: underline/);
    expect(rules(css).find((r) => r.sel === ".vs-link--muted")!.body).toMatch(/text-decoration: underline/);
  });

  it("ссылка-блок без подчёркивания в покое, подчёркивается только при наведении", () => {
    const { container } = render(<Link href="#/x" block tone="muted"><span>Заголовок</span><span>Подпись</span></Link>);
    expect(container.querySelector("a")!.className).toContain("vs-link--block");
    const css = allCss();
    const at = (sel: string) => css.indexOf(sel);
    expect(rules(css).find((r) => r.sel === ".vs-link.vs-link--block")!.body).toMatch(/text-decoration: none/);
    expect(at(".vs-link.vs-link--block")).toBeGreaterThan(at("@media (hover: none) { .vs-link {"));
    expect(at(".vs-link.vs-link--block")).toBeLessThan(at(".vs-link--underline-hover:hover"));
  });
});
