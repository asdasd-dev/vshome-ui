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
    expect(css).toMatch(/@media \(pointer: coarse\) \{ \.vs-link \{ padding-block: var\(--vs-space-2\); margin-block: calc\(-1 \* var\(--vs-space-2\)\); \} \}/);
  });

  it("поле даты и времени той же высоты, что текстовое: у внутренней строки Chrome нет своих полей", () => {
    expect(allCss()).toMatch(/\.vs-text-field::-webkit-datetime-edit, \.vs-text-field::-webkit-datetime-edit-fields-wrapper \{ padding-block: 0; \}/);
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

  it("строка с действием справа без шеврона: он вставал между текстом и флажком", () => {
    const { container } = render(<List><ListRow title="Купить хлеб" onClick={() => {}} action={<button type="button">✓</button>} /></List>);
    expect(container.querySelector(".vs-list-row__go")).toBeNull();
  });

  it("тон строки окрашивает и её заголовок, а не только мету", () => {
    const sheet = rules(allCss());
    expect(sheet.some((r) => r.sel.startsWith(".vs-list-row--danger :is(.vs-list-row__name") && /color: var\(--vs-danger\)/.test(r.body))).toBe(true);
    expect(sheet.some((r) => r.sel.startsWith(".vs-list-row--warn :is(.vs-list-row__name") && /color: var\(--vs-warn\)/.test(r.body))).toBe(true);
  });

  it("плитка: подпись в шапке сжимается с многоточием, серый текст на цветной плитке читается", () => {
    const sheet = rules(allCss());
    expect(sheet.find((r) => r.sel === ".vs-tile__aside")!.body).toMatch(/min-width: 0; overflow: hidden; text-overflow: ellipsis/);
    expect(sheet.find((r) => r.sel === ".vs-tile--warn, .vs-tile--danger")!.body).toMatch(/--vs-muted: var\(--vs-muted-on-tint\)/);
  });

  it("на сенсорном экране маленький сегмент не ниже 32 px", () => {
    expect(allCss()).toMatch(/@media \(pointer: coarse\) \{ \.vs-segment--sm button, \.vs-segment--sm \.vs-segment__thumb > span \{ padding-block: var\(--vs-space-1_5\); \} \}/);
  });

  it("подвал листа в киоске с теми же полями, что тело", () => {
    const sheet = rules(allCss());
    expect(sheet.find((r) => r.sel === ".vs-sheet__foot")!.body).toMatch(/padding: var\(--vs-sheet-foot-pad,/);
    expect(sheet.some((r) => r.sel === ".vs-kiosk" && /--vs-sheet-foot-pad: var\(--vs-space-3\) var\(--vs-space-6\) var\(--vs-space-5\)/.test(r.body))).toBe(true);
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

  it("ссылка-блок — как нажимаемая строка: без подчёркивания, подложка при наведении и нажатии, текст не у края подложки", () => {
    const { container } = render(<Link href="#/x" block tone="muted"><span>Заголовок</span><span>Подпись</span></Link>);
    expect(container.querySelector("a")!.className).toContain("vs-link--block");
    const css = allCss();
    const at = (sel: string) => css.indexOf(sel);
    const block = rules(css).find((r) => r.sel === ".vs-link.vs-link--block")!.body;
    expect(block).toMatch(/text-decoration: none/);
    expect(block).toMatch(/padding: var\(--vs-space-1_5\) var\(--vs-space-2\)/);
    expect(block).toMatch(/margin: calc\(-1 \* var\(--vs-space-1_5\)\) calc\(-1 \* var\(--vs-space-2\)\)/);
    expect(at(".vs-link.vs-link--block")).toBeGreaterThan(at("@media (hover: none) { .vs-link {"));
    const hover = rules(css).find((r) => r.sel === ".vs-link.vs-link--block:hover")!.body;
    expect(hover).toMatch(/text-decoration: none/);
    expect(hover).toMatch(/box-shadow: inset 0 0 0 100vmax var\(--vs-hover\)/);
    expect(at(".vs-link.vs-link--block:hover")).toBeGreaterThan(at(".vs-link--underline-hover:hover"));
    expect(css).toMatch(/@media \(hover: hover\) \{ \.vs-link\.vs-link--block:hover \{/);
    expect(rules(css).find((r) => r.sel === ".vs-link.vs-link--block:active")!.body).toMatch(/box-shadow: inset 0 0 0 100vmax var\(--vs-press\)/);
  });
});
