import { useState } from "react";
import { cx } from "../utils/cx";
import { Icon } from "./Icon";
import { formatDuration } from "./Seek";

export type MediaGridItem = {
  src: string; alt?: string; width?: number; height?: number; kind?: "image" | "video"; duration?: number; href?: string; onClick?: () => void; label?: string;
};
export type MediaGridProps = { items: MediaGridItem[]; max?: number; loading?: "lazy" | "eager"; className?: string };

export function MediaGrid({ items, max = 4, loading = "lazy", className }: MediaGridProps) {
  const [broken, setBroken] = useState<readonly string[]>([]);
  const alive = items.filter((m) => !broken.includes(m.src));
  const shown = alive.slice(0, max), more = alive.length - shown.length;
  if (!shown.length) return null;
  return (
    <div className={cx("vs-media-grid", `vs-media-grid--${Math.min(shown.length, 3)}`, shown.length % 2 === 0 && "vs-media-grid--pairs", className)}>
      {shown.map((m, i) => {
        const last = more > 0 && i === shown.length - 1;
        const video = m.kind === "video";
        const name = m.label ?? (m.alt || (video ? "Смотреть видео" : `Открыть картинку ${i + 1} из ${alive.length}`));
        const inner = (
          <>
            <img src={m.src} alt={m.href != null || m.onClick ? "" : (m.alt ?? "")} width={m.width} height={m.height} loading={loading} onError={() => setBroken((b) => [...b, m.src])} />
            {last ? <span className="vs-media-grid__more">+{more}</span> : video && <span className="vs-media-grid__play"><Icon name="play" size="md" /></span>}
            {video && m.duration != null && <span className="vs-media-grid__time">{formatDuration(m.duration)}</span>}
          </>
        );
        if (m.href != null) return <a key={m.src} className="vs-media-grid__item" href={m.href} target="_blank" rel="noopener noreferrer" aria-label={name} onClick={m.onClick}>{inner}</a>;
        if (m.onClick) return <button key={m.src} type="button" className="vs-media-grid__item" aria-label={name} onClick={m.onClick}>{inner}</button>;
        return <span key={m.src} className="vs-media-grid__item">{inner}</span>;
      })}
    </div>
  );
}
