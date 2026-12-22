import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders the Bridge Bitz shell with the engine workspace linked", () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Bridge Bitz" }),
    ).toBeDefined();
    expect(screen.getByText(/52-card deck/)).toBeDefined();
  });
});
