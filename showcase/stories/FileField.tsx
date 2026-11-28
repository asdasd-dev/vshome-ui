import { useState } from "react";
import { FileField, Stack } from "../../src";
import type { StoryFile } from "../catalog";

const sample = (name: string, size: number, type: string) => Object.defineProperty(new File([], name, { type }), "size", { value: size });

function Recording({ initial = null, hint }: { initial?: File | null; hint?: string }) {
  const [file, setFile] = useState<File | null>(initial);
  return <FileField label="Аудио или видео" hint={hint} accept="audio/*,video/*" value={file} onChange={setFile} />;
}

export const meta: StoryFile["meta"] = { title: "FileField", group: "Выбор и ввод", components: ["FileField"], doc: "FileField" };

export const stories: StoryFile["stories"] = [
  { name: "Пустое", render: () => <Recording hint="До 1 ГБ. Можно перетащить файл на поле" /> },
  { name: "Файл выбран", render: () => <Recording initial={sample("Планёрка 28 ноября.m4a", 48_234_496, "audio/mp4")} /> },
  { name: "Длинное имя", render: () => <Recording initial={sample("Запись созвона с подрядчиком по ремонту кухни — финальная версия (2).mp4", 912_261_120, "video/mp4")} /> },
  { name: "Ошибка и выключенное", render: () => (
    <Stack gap="3">
      <FileField label="Аудио или видео" value={null} onChange={() => undefined} error="Файл больше 1 ГБ" />
      <FileField label="Аудио или видео" value={sample("встреча.m4a", 1_572_864, "audio/mp4")} onChange={() => undefined} disabled hint="Загрузка идёт, файл не поменять" />
    </Stack>
  ) },
];
