import { Card, MediaGrid, Stack, Text } from "../../src";
import type { StoryFile } from "../catalog";

const pic = (w: number, h: number, color: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${color}"/><circle cx="${w / 2}" cy="${h / 3}" r="${Math.min(w, h) / 6}" fill="#ffffff" opacity=".6"/></svg>`)}`;
const item = (w: number, h: number, color: string) => ({ src: pic(w, h, color), width: w, height: h });
const open = () => undefined;

export const meta: StoryFile["meta"] = { title: "MediaGrid", group: "Текст и медиа", components: ["MediaGrid"], doc: "MediaGrid" };

export const stories: StoryFile["stories"] = [
  { name: "Одна картинка: альбомная и портретная", render: () => (
    <Stack gap="4">
      <MediaGrid items={[{ ...item(900, 500, "#7a8fb9"), alt: "График", onClick: open }]} />
      <MediaGrid items={[{ ...item(600, 1200, "#8fb99a"), onClick: open }]} />
    </Stack>
  ) },
  { name: "Две, три, четыре и больше", render: () => (
    <Stack gap="4">
      {[2, 3, 4, 7].map((n) => <Card key={n} padding="sm"><Stack gap="2"><Text variant="caption" tone="muted">{n}</Text><MediaGrid items={Array.from({ length: n }, (_, i) => ({ ...item(600 + i, 400, ["#b9a88f", "#7a8fb9", "#8fb99a", "#b98f9f"][i % 4]!), onClick: open }))} /></Stack></Card>)}
    </Stack>
  ) },
  { name: "Видео", render: () => <MediaGrid items={[{ ...item(800, 450, "#1c1c1e"), kind: "video", duration: 113, href: "#/c/MediaGrid" }]} /> },
];
