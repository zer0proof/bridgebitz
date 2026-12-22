import { describe, expect, it } from "vitest";
import { DECK_SIZE, ENGINE_NAME } from "./index";

describe("engine skeleton", () => {
  it("exposes the 52-card bridge deck size", () => {
    expect(DECK_SIZE).toBe(52);
  });

  it("names itself", () => {
    expect(ENGINE_NAME).toBe("bridgebitz-engine");
  });
});
