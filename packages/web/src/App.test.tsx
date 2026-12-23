import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import App from "./App";
import { setPacing, setSeedSource, useTable } from "./store";

beforeEach(() => {
  setPacing(0);
  setSeedSource(() => "app-seed");
});

describe("App", () => {
  it("mounts the Bridge Bitz shell and starts a rubber", async () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Bridge Bitz" }),
    ).toBeDefined();
    await waitFor(() => {
      expect(useTable.getState().phase).not.toBe("auction");
    });
  });
});
