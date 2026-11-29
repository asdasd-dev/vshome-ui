import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Artwork, Link, MediaGrid } from "../src";

const items = (n: number) => Array.from({ length: n }, (_, i) => ({ src: `/${i}.jpg`, onClick: vi.fn() }));

describe("MediaGrid", () => {
  it("картинка с onClick — кнопка, видео с href — внешняя ссылка с длительностью", () => {
    const onClick = vi.fn();
    const { container } = render(<MediaGrid items={[{ src: "/a.jpg", alt: "график", onClick }, { src: "/v.jpg", kind: "video", duration: 113, href: "https://x.com/1", label: "Смотреть видео в X" }]} />);
    fireEvent.click(screen.getByRole("button", { name: "график" }));
    expect(onClick).toHaveBeenCalledOnce();
    const a = screen.getByRole("link", { name: "Смотреть видео в X" });
    expect([a.getAttribute("target"), a.getAttribute("rel"), a.textContent]).toEqual(["_blank", "noopener noreferrer", "1:53"]);
    expect(container.querySelectorAll("[data-icon=play], .vs-media-grid__play")).not.toHaveLength(0);
  });

  it("без действия элемент не нажимается, alt остаётся у картинки", () => {
    render(<MediaGrid items={[{ src: "/a.jpg", alt: "график" }]} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByAltText("график")).toBeDefined();
  });

  it("лишние сворачиваются в «+N», все показанные нажимаются", () => {
    const { container } = render(<MediaGrid items={items(7)} />);
    expect(screen.getAllByRole("button")).toHaveLength(4);
    expect(container.querySelector(".vs-media-grid__more")!.textContent).toBe("+3");
    expect(screen.getByRole("button", { name: "Открыть картинку 2 из 7" })).toBeDefined();
  });

  it("битая картинка уходит из сетки, без единой живой сетки нет", () => {
    const { container } = render(<MediaGrid items={items(2)} />);
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(container.querySelector(".vs-media-grid--1")).not.toBeNull();
    fireEvent.error(container.querySelector("img")!);
    expect(container.innerHTML).toBe("");
  });
});

describe("аватар и значок ссылки", () => {
  it("Artwork shape=circle и size=xs", () => {
    const { container } = render(<><Artwork shape="circle" size="xs" src="/a.jpg" /><Artwork src="/b.jpg" /></>);
    const [a, b] = [...container.querySelectorAll("img")];
    expect(a!.className).toBe("vs-artwork vs-artwork--xs vs-artwork--circle");
    expect(b!.className).toBe("vs-artwork vs-artwork--md");
  });

  it("Link iconAlign=start", () => {
    const { container } = render(<Link href="https://a.dev" external block iconAlign="start">x</Link>);
    expect(container.querySelector("a")!.classList.contains("vs-link--icon-start")).toBe(true);
  });
});
