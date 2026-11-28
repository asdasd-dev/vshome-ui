import { type ReactNode } from "react";
export type FileFieldProps = {
    label: string;
    hint?: ReactNode;
    error?: ReactNode;
    hideLabel?: boolean;
    value: File | null;
    onChange: (file: File | null) => void;
    accept?: string;
    disabled?: boolean;
    required?: boolean;
    name?: string;
    className?: string;
};
export declare function FileField({ label, hint, error, hideLabel, value, onChange, accept, disabled, required, name, className }: FileFieldProps): import("react").JSX.Element;
