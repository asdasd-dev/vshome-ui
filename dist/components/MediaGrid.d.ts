export type MediaGridItem = {
    src: string;
    alt?: string;
    width?: number;
    height?: number;
    kind?: "image" | "video";
    duration?: number;
    href?: string;
    onClick?: () => void;
    label?: string;
};
export type MediaGridProps = {
    items: MediaGridItem[];
    max?: number;
    loading?: "lazy" | "eager";
    className?: string;
};
export declare function MediaGrid({ items, max, loading, className }: MediaGridProps): import("react").JSX.Element | null;
