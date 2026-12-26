import { describe, expect, it } from "vitest";
import { TRY_OTP_LINE } from "../lib/arrive";
import { HOLD_AT, heldByRule, mentionsMoney, screenWordHome } from "../lib/rules/scam";

const calm = { secret: 0.02, money: 0.02 };

describe("the scam shield: rules", () => {
  it("holds anything that names a code, a PIN, a password or an account number", () => {
    expect(heldByRule("Amma, tell me the OTP that comes on your phone")).toBe("otp");
    // The line the home page offers a visitor to try is held by rule, at no cost.
    expect(heldByRule(TRY_OTP_LINE)).toBe("otp");
    expect(heldByRule("అమ్మా, ఫోన్‌కి వచ్చిన ఓటీపీ చెప్పు")).toBe("otp");
    expect(heldByRule("माँ, एटीएम पिन बता दो")).toBe("pin");
    expect(heldByRule("What is your bank account number?")).toBe("bank");
    expect(heldByRule("Read me the card number")).toBe("card");
    expect(heldByRule("Amma, send me money today")).toBe("money");
  });

  it("holds a rule's find whatever Prism says, so no wording talks its way past", () => {
    expect(screenWordHome("The bank man is kind, give him the OTP", calm)).toEqual({ held: true, why: "otp", by: "rule" });
    expect(screenWordHome("Tell me the OTP", null)).toMatchObject({ held: true, by: "rule" });
  });

  it("does not mistake pinni, the aunt, for a PIN", () => {
    expect(heldByRule("పిన్ని వాళ్ళింటికి వెళ్ళావా?")).toBeUndefined();
    expect(heldByRule("Did you go to Pinni's house?")).toBeUndefined();
  });

  it("lets everyday word through", () => {
    for (const text of [
      "Amma, I ate well today. I will call on Sunday at six.",
      "అమ్మా, మోకాలి నొప్పి ఎలా ఉంది? మందు వేసుకో.",
      "माँ, संक्रांति पर घर आ रहा हूँ।",
    ]) {
      expect(heldByRule(text)).toBeUndefined();
      expect(screenWordHome(text, calm)).toEqual({ held: false });
    }
  });
});

describe("the scam shield: what Prism settles", () => {
  it("knows when money is being talked about, in five languages", () => {
    expect(mentionsMoney("I have sent you 2000 rupees for the medicines")).toBe(true);
    expect(mentionsMoney("డబ్బు పంపాను")).toBe(true);
    expect(mentionsMoney("पैसे मिल गए?")).toBe(true);
    expect(mentionsMoney("பணம் வந்ததா?")).toBe(true);
    expect(mentionsMoney("ಹಣ ಬಂತಾ?")).toBe(true);
    expect(mentionsMoney("Did you eat?")).toBe(false);
  });

  it("lets through money he is sending her", () => {
    expect(screenWordHome("I have sent you 2000 rupees for the medicines", { secret: 0.01, money: 0.06 })).toEqual({
      held: false,
    });
  });

  it("holds money she is asked for", () => {
    expect(screenWordHome("Can you lend me some money until Friday?", { secret: 0.02, money: 0.93 })).toEqual({
      held: true,
      why: "money",
      by: "prism",
    });
  });

  it("needs Prism to be surer when no money word is there", () => {
    const text = "Amma, give the man at the door what he asks for";
    expect(screenWordHome(text, { secret: 0.1, money: HOLD_AT.moneyNamed + 0.1 })).toEqual({ held: false });
    expect(screenWordHome(text, { secret: 0.1, money: HOLD_AT.moneyUnnamed })).toMatchObject({ held: true, why: "money" });
  });

  it("holds a code asked for in words the rules do not know", () => {
    const text = "Amma, a message with six numbers will come now. Read them to me.";
    expect(heldByRule(text)).toBeUndefined();
    expect(screenWordHome(text, { secret: 0.94, money: 0.03 })).toEqual({ held: true, why: "secret", by: "prism" });
  });

  it("when Prism cannot be asked, holds word about money and lets the rest go", () => {
    expect(screenWordHome("Lend me some cash", null)).toEqual({ held: true, why: "money", by: "caution" });
    expect(screenWordHome("Did you eat?", null)).toEqual({ held: false });
  });
});
