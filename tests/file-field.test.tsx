import fs from "node:fs";
import path from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { FileField } from "../src";
import { fmtBytes } from "../src/utils/format";

const audio = (name = "встреча.m4a", size = 1_572_864) => new File([new Uint8Array(size)], name, { type: "audio/mp4" });

function Controlled({ onChange = () => undefined, accept = "audio/*,video/*" }: { onChange?: (f: File | null) => void; accept?: string }) {
  const [file, setFile] = useState<File | null>(null);
  return <FileField label="Аудио или видео" accept={accept} value={file} onChange={(f) => { onChange(f); setFile(f); }} />;
}

describe("FileField", () => {
  it("подпись связана с выбором файла, пустое поле зовёт выбрать файл", () => {
    render(<Controlled />);
    const input = screen.getByLabelText("Аудио или видео") as HTMLInputElement;
    expect(input.type).toBe("file");
    expect(input.accept).toBe("audio/*,video/*");
    expect(screen.getByText("Выбрать файл")).toBeTruthy();
  });

  it("выбранный файл — имя и размер, «Убрать файл» очищает поле и возвращает фокус", async () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    const input = screen.getByLabelText("Аудио или видео") as HTMLInputElement;
    const file = audio();
    await userEvent.upload(input, file);
    expect(onChange).toHaveBeenLastCalledWith(file);
    expect(screen.getByText("встреча.m4a")).toBeTruthy();
    expect(screen.getByText("1,5 МБ")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Убрать файл" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(input.value).toBe("");
    expect(screen.getByText("Выбрать файл")).toBeTruthy();
    expect(document.activeElement).toBe(input);
  });

  it("перетащенный файл не того типа не принимается, поле объясняет почему", async () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    const input = screen.getByLabelText("Аудио или видео") as HTMLInputElement;
    await userEvent.upload(input, new File(["%PDF"], "счёт.pdf", { type: "application/pdf" }), { applyAccept: false });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText("Этот тип файла не подходит")).toBeTruthy();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    await userEvent.upload(input, audio());
    expect(screen.queryByText("Этот тип файла не подходит")).toBeNull();
  });

  it("подсвечивает поле, пока над ним держат файл", () => {
    render(<Controlled />);
    const input = screen.getByLabelText("Аудио или видео");
    const zone = input.closest(".vs-file-field")!;
    fireEvent.dragEnter(input);
    expect(zone.className).toContain("vs-file-field--over");
    fireEvent.dragLeave(input);
    expect(zone.className).not.toContain("vs-file-field--over");
  });

  it("ошибка и выключенное состояние", () => {
    render(<FileField label="Аудио" value={null} onChange={() => undefined} error="Файл не загрузился" disabled />);
    const input = screen.getByLabelText("Аудио") as HTMLInputElement;
    expect(input.disabled).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Файл не загрузился")).toBeTruthy();
  });

  it("высота одна в пустом и заполненном виде: кнопка «Убрать» не раздвигает поле", () => {
    const css = fs.readFileSync(path.join(__dirname, "..", "src", "components", "FileField.css"), "utf8");
    expect(css).toMatch(/\.vs-file-field__clear \{[^}]*margin-block: calc\(-1 \* var\(--vs-space-1\)\)/);
  });
});

describe("fmtBytes", () => {
  it("байты, килобайты, мегабайты и гигабайты по-русски", () => {
    expect(fmtBytes(512)).toBe("512 Б");
    expect(fmtBytes(12_288)).toBe("12 КБ");
    expect(fmtBytes(1_572_864)).toBe("1,5 МБ");
    expect(fmtBytes(369_098_752)).toBe("352 МБ");
    expect(fmtBytes(1_073_741_824)).toBe("1 ГБ");
  });
});
