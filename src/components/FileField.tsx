import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "../utils/cx";
import { fmtBytes } from "../utils/format";
import { Field } from "./Field";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";

export type FileFieldProps = {
  label: string; hint?: ReactNode; error?: ReactNode; hideLabel?: boolean;
  value: File | null; onChange: (file: File | null) => void;
  accept?: string; disabled?: boolean; required?: boolean; name?: string; className?: string;
};

function acceptsFile(file: File, accept: string | undefined): boolean {
  const rules = (accept ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (!rules.length) return true;
  const type = file.type.toLowerCase(), name = file.name.toLowerCase();
  return rules.some((r) => (r.startsWith(".") ? name.endsWith(r) : r.endsWith("/*") ? type.startsWith(r.slice(0, -1)) : type === r));
}

export function FileField({ label, hint, error, hideLabel, value, onChange, accept, disabled, required, name, className }: FileFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const [wrong, setWrong] = useState(false);
  const [over, setOver] = useState(false);
  useEffect(() => { if (!value && input.current) input.current.value = ""; }, [value]);
  const pick = (file: File | null) => {
    setOver(false);
    if (file && !acceptsFile(file, accept)) {
      setWrong(true);
      if (input.current) input.current.value = "";
      return;
    }
    setWrong(false);
    onChange(file);
  };
  const clear = () => { setWrong(false); onChange(null); input.current?.focus(); };
  return (
    <Field label={label} hint={hint} error={error ?? (wrong ? "Этот тип файла не подходит" : undefined)} hideLabel={hideLabel} className={className}>
      {(p) => (
        <div className={cx("vs-file-field", value && "vs-file-field--filled", over && "vs-file-field--over", p["aria-invalid"] && "vs-file-field--invalid", disabled && "vs-file-field--disabled")}>
          <input ref={input} id={p.id} aria-describedby={p["aria-describedby"]} aria-invalid={p["aria-invalid"]} type="file" name={name} accept={accept}
                 disabled={disabled} required={required && !value} className="vs-file-field__input"
                 onChange={(e) => pick(e.target.files?.[0] ?? null)}
                 onDragEnter={() => setOver(true)} onDragLeave={() => setOver(false)} onDrop={() => setOver(false)} />
          <Icon name={value ? "file" : "upload"} size="sm" className="vs-file-field__icon" />
          {value ? (
            <>
              <span className="vs-file-field__name" title={value.name}>{value.name}</span>
              <span className="vs-file-field__size">{fmtBytes(value.size)}</span>
              {!disabled && <IconButton icon="close" size="sm" variant="ghost" label="Убрать файл" className="vs-file-field__clear" onClick={clear} />}
            </>
          ) : (
            <>
              <span className="vs-file-field__cta">Выбрать файл</span>
              <span className="vs-file-field__drop">или перетащите сюда</span>
            </>
          )}
        </div>
      )}
    </Field>
  );
}
