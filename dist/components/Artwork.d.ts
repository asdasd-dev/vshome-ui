import { type ReactNode } from "react";
import type { Tone } from "./tone";
export type ArtworkProps = {
    src?: string;
    alt?: string;
    fallback?: ReactNode;
    size?: "xs" | "sm" | "md" | "lg" | "fill";
    shape?: "square" | "circle";
    fit?: "cover" | "contain";
    backdrop?: Tone;
    loading?: "lazy" | "eager";
    className?: string;
};
export declare function Artwork({ src, alt, fallback, size, shape, fit, backdrop, loading, className }: ArtworkProps): import("react").JSX.Element;
