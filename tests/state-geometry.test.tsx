import { render } from "@testing-library/react";
import { allCss } from "./css";
import { Button } from "../src";

const STATE = /:hover|:active|:focus|:checked|\[aria-(pressed|selected|current|checked|expanded|busy)|\[data-(pressed|selected|checked|highlighted|active|popup-open)/;
const PHASE = /data-(starting|ending)-style|data-swip/;
const GEOMETRY = /(?<![-\w])(font-weight|font-size|letter-spacing|padding(-[a-z-]+)?|margin(-[a-z-]+)?|border(-(top|right|bottom|left))?-width|width|height|min-width|min-height|max-width|max-height|gap|line-height)\s*:|transform\s*:[^;]*\bscale\(|(?<![-\w])border(-(top|right|bottom|left))?\s*:\s*\d/;

const stateRules = () => [...allCss().replace(/@media[^{]*\{/g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map((m) => ({ sel: m[1]!.trim(), body: m[2]! }))
  .filter((r) => STATE.test(r.sel) && !PHASE.test(r.sel));

describe("элементы управления не меняют внешнюю геометрию в состояниях", () => {
  it("правила для hover, active, focus, нажатого и выбранного не трогают размер, отступы, начертание и масштаб", () => {
    const bad = stateRules()
      .filter((r) => GEOMETRY.test(r.body))
      .filter((r) => !/::before|::after/.test(r.sel) || /\bscale\(/.test(r.body))
      .map((r) => `${r.sel} { ${r.body.trim().slice(0, 120)} }`);
    expect(bad).toEqual([]);
  });

  it("кнопка в загрузке без значка не добавляет крутилку в строку, а кладёт её поверх", () => {
    const { container, rerender } = render(<Button>Подтянуть покупки</Button>);
    const idle = container.querySelector("button")!.innerHTML;
    rerender(<Button loading>Подтянуть покупки</Button>);
    const button = container.querySelector("button")!;
    expect(button.className).toContain("vs-button--busy");
    expect(button.querySelector(".vs-button__busy")).not.toBeNull();
    expect(button.textContent).toBe("Подтянуть покупки");
    expect(idle).not.toContain("vs-spinner");
  });
});
