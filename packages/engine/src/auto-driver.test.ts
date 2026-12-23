import { describe, expect, it } from "vitest";
import { bid, type Call, PASS } from "./auction";
import { createAutoDriver } from "./auto-driver";
import { createBrain } from "./brain";
import type { Seat } from "./cards";
import { createRubber, type Rubber } from "./rubber";

const basicBrain = () => createBrain({ name: "test-basic", level: "basic" });

describe("AutoDriver basics", () => {
  it("throws when a seat has no brain registered", () => {
    const rubber = createRubber("driver-missing-brain");
    expect(() =>
      createAutoDriver({
        rubber,
        human: "S",
        brains: { N: basicBrain(), E: basicBrain(), S: basicBrain() },
      }),
    ).toThrow(/no brain registered for W/);
  });

  it("drives one AI action per tick", () => {
    const rubber = createRubber("driver-tick");
    const driver = createAutoDriver({
      rubber,
      human: null,
      brains: basicBrain(),
    });
    const before = rubber.log().length;
    const status = driver.tick();
    expect(rubber.log().length).toBe(before + 1);
    expect(status.actor).not.toBeNull();
  });

  it("stops for the human's turn and resumes after they act", () => {
    const rubber = createRubber("driver-human-turn");
    const driver = createAutoDriver({
      rubber,
      human: "S",
      brains: basicBrain(),
    });
    const status = driver.run();
    expect(status.actor).toBe("S");
    expect(status.phase).toBe("auction");

    // The human passes; the driver takes it from there and stops again
    // only when South is next asked to act.
    rubber.step({ type: "call", call: PASS });
    const next = driver.run();
    expect(next.phase === "complete" || next.actor === "S").toBe(true);
  });
});

describe("dummy routing (the declarer plays both hands)", () => {
  it("stops when the human declarer's dummy is to play", () => {
    // Script the auction by hand: South declares 3NT, so North is the
    // dummy and the human plays North's cards from the UI.
    const rubber = createRubber("driver-human-declarer");
    scriptAuction(rubber, "S", bid(3, "NT"));

    const driver = createAutoDriver({
      rubber,
      human: "S",
      brains: basicBrain(),
    });
    // West leads (an AI seat): one card comes in.
    expect(rubber.status().actor).toBe("W");
    const before = rubber.log().length;
    driver.tick();
    expect(rubber.log().length).toBe(before + 1);

    // The next actor is dummy North — controlled by the human South.
    const status = driver.tick();
    expect(status.actor).toBe("N");
    expect(status.contract?.declarer).toBe("S");
    expect(rubber.log().length).toBe(before + 1); // nothing was played
  });

  it("drives the human's dummy cards when an AI declares", () => {
    // North declares 3NT: South is the dummy, and the AI declarer
    // plays South's cards — the driver must not stop for the human.
    const rubber = createRubber("driver-ai-declarer");
    scriptAuction(rubber, "N", bid(3, "NT"));

    const driver = createAutoDriver({
      rubber,
      human: "S",
      brains: basicBrain(),
    });
    const status = driver.run();
    // The whole deal was played out by the AI — South's dummy cards
    // included — and the driver stopped only when the human could act
    // again (or the rubber ran out).
    expect(status.phase === "auction" || status.phase === "complete").toBe(
      true,
    );
    if (status.phase === "auction") {
      expect(status.actor).toBe("S");
    }
    const southPlays = rubber
      .log()
      .filter((action) => action.kind === "play" && action.seat === "S");
    expect(southPlays.length).toBeGreaterThan(0);
    // Every dummy play carries the AI declarer's explanation.
    for (const action of southPlays) {
      expect((action.explanation ?? "").length).toBeGreaterThan(0);
    }
  });
});

describe("all-AI exhibitions", () => {
  it("drives a full rubber deterministically to completion", () => {
    const first = createRubber("driver-exhibition");
    const driverA = createAutoDriver({
      rubber: first,
      human: null,
      brains: basicBrain(),
    });
    const status = driverA.run();
    expect(status.phase).toBe("complete");
    expect(first.scoresheet().rubberWinner).not.toBeNull();

    const second = createRubber("driver-exhibition");
    const driverB = createAutoDriver({
      rubber: second,
      human: null,
      brains: basicBrain(),
    });
    driverB.run();
    expect(second.serialize().log).toEqual(first.serialize().log);
    expect(second.scoresheet()).toEqual(first.scoresheet());
  });

  it("records a non-empty explanation on every AI call and play", () => {
    const rubber = createRubber("driver-explanations");
    const driver = createAutoDriver({
      rubber,
      human: null,
      brains: basicBrain(),
    });
    driver.run();
    for (const action of rubber.log()) {
      expect((action.explanation ?? "").length).toBeGreaterThan(0);
    }
  });

  it("never doubles or redoubles", () => {
    const rubber = createRubber("driver-no-doubles");
    const driver = createAutoDriver({
      rubber,
      human: null,
      brains: basicBrain(),
    });
    driver.run();
    const calls = rubber
      .log()
      .filter((action) => action.kind === "call")
      .map((action) => (action.kind === "call" ? action.call : null));
    expect(
      calls.every(
        (call) =>
          call !== null && (call.type === "pass" || call.type === "bid"),
      ),
    ).toBe(true);
  });
});

/**
 * Script an auction where `declarer` opens `opening` and everyone else
 * passes: the seats before the declarer pass, the declarer opens, and
 * the auction is passed out. Steps the engine directly — a test
 * harness may act for any seat, exactly like the UI does for South.
 */
function scriptAuction(rubber: Rubber, declarer: Seat, opening: Call): void {
  let opened = false;
  for (;;) {
    const status = rubber.status();
    if (status.phase !== "auction" || status.actor === null) {
      return;
    }
    if (status.actor === declarer && !opened) {
      rubber.step({ type: "call", call: opening });
      opened = true;
    } else {
      rubber.step({ type: "call", call: PASS });
    }
  }
}
