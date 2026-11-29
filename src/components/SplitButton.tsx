import { useEffect, useRef, type ReactNode } from "react";
import { cx } from "../utils/cx";
import { Icon } from "./Icon";
import type { IconName } from "./icons";
import { Spinner } from "./Spinner";
import { useAction } from "../hooks/useAction";

export type SplitButtonProps = {
  children: ReactNode;
  onClick: () => unknown;
  onHold?: () => void;
  holdMs?: number;
  pressed?: boolean;
  icon?: IconName;
  indicator?: "lamp";
  size?: "md" | "sm";
  disabled?: boolean;
  more: { label: string; onClick: () => void; icon?: IconName };
  className?: string;
};

export function SplitButton({ children, onClick, onHold, holdMs = 500, pressed, icon, indicator, size = "md", disabled, more, className }: SplitButtonProps) {
  const action = useAction(onClick);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  const start = () => {
    held.current = false;
    if (onHold) timer.current = setTimeout(() => { held.current = true; onHold(); }, holdMs);
  };
  const click = () => {
    if (held.current) { held.current = false; return; }
    action.run();
  };
  return (
    <span className={cx("vs-split", indicator && `vs-split--${indicator}`, size === "sm" && "vs-split--sm", className)} data-pressed={pressed || undefined} data-failed={action.failed || undefined}>
      <button type="button" className={cx("vs-split__main", (icon || indicator) && "vs-split__main--lead")} aria-pressed={pressed} aria-busy={action.pending || undefined} disabled={disabled} onClick={click}
              onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
              onContextMenu={onHold ? (e) => e.preventDefault() : undefined}>
        {action.pending ? <Spinner size="sm" className="vs-split__spinner" /> : indicator === "lamp" && <Icon name="dot" size="md" tone={pressed ? "lamp" : undefined} className={cx("vs-split__lamp", !pressed && "vs-split__lamp--off")} />}
        {icon && !action.pending && <Icon name={icon} size="sm" />}
        {children}
      </button>
      <button type="button" className="vs-split__more" aria-label={more.label} title={more.label} aria-haspopup="dialog" disabled={disabled} onClick={more.onClick}>
        <Icon name={more.icon ?? "chevron-right"} size="md" />
      </button>
    </span>
  );
}
