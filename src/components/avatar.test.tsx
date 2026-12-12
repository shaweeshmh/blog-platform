import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Avatar } from "./avatar";

function renderAvatar(name: string) {
  const { container } = render(<Avatar name={name} />);
  return container.firstElementChild as HTMLElement;
}

describe("Avatar", () => {
  it("shows the first letter of the name, in capitals", () => {
    expect(renderAvatar("mohammed")).toHaveTextContent("M");
  });

  it("gives the same name the same color every time", () => {
    expect(renderAvatar("Alice").className).toBe(
      renderAvatar("Alice").className,
    );
  });

  it("works for names in other scripts", () => {
    expect(renderAvatar("سارة")).toHaveTextContent("س");
  });

  it("shows a question mark when there is no name", () => {
    expect(renderAvatar("   ")).toHaveTextContent("?");
  });

  it("is hidden from screen readers, which read the name next to it", () => {
    expect(renderAvatar("Alice")).toHaveAttribute("aria-hidden", "true");
  });
});
