import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import App from "./App";
import { setPacing, setSeedSource, useTable } from "./store";
import { bidToPlay } from "./test-helpers";

beforeEach(() => {
  setPacing(0);
  setSeedSource(() => "app-seed");
  localStorage.clear(); // the autosave persists across mounts (step ⑩)
});

describe("App", () => {
  it("mounts the Bridge Bitz shell and starts a rubber", async () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Bridge Bitz" }),
    ).toBeDefined();
    await bidToPlay();
    expect(useTable.getState().phase).toBe("play");
  });
});
