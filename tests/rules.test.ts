import { describe, expect, it } from "vitest";
import { decideCallTime, periodOf } from "../lib/rules/callTime";
import { findEmergency, operatorPolicyViolation } from "../lib/rules/safety";
import { decideUrgency } from "../lib/rules/urgency";

// Friday 25 Dec 2026, 10:00 in India.
const NOW = new Date("2026-12-25T04:30:00Z");

describe("decideCallTime", () => {
  it("accepts tomorrow at six in the evening and reads it back in three languages", () => {
    const decision = decideCallTime({ dayOffset: 1, hour: 18, minute: 0 }, NOW);
    expect(decision.ok).toBe(true);
    if (!decision.ok) return;
    // 18:00 IST on 26 Dec is 12:30 UTC.
    expect(decision.at.toISOString()).toBe("2026-12-26T12:30:00.000Z");
    expect(decision.readback["te-IN"]).toBe("రేపు సాయంత్రం 6 గంటలకు");
    expect(decision.readback["hi-IN"]).toBe("कल शाम 6 बजे");
    expect(decision.readback["en-IN"]).toBe("tomorrow at 6 in the evening");
    expect(decision.readback["ta-IN"]).toBe("நாளை மாலை 6 மணிக்கு");
    expect(decision.readback["kn-IN"]).toBe("ನಾಳೆ ಸಂಜೆ 6 ಗಂಟೆಗೆ");
  });

  it("names the weekday beyond tomorrow and speaks the minutes", () => {
    // Two days on from Friday is Sunday.
    const decision = decideCallTime({ dayOffset: 2, hour: 13, minute: 30 }, NOW);
    expect(decision.ok).toBe(true);
    if (!decision.ok) return;
    expect(decision.readback["te-IN"]).toBe("ఆదివారం మధ్యాహ్నం 1 గంటల 30 నిమిషాలకు");
    expect(decision.readback["hi-IN"]).toBe("रविवार दोपहर 1 बजकर 30 मिनट पर");
    expect(decision.readback["en-IN"]).toBe("Sunday at 1:30 in the afternoon");
    expect(decision.readback["ta-IN"]).toBe("ஞாயிறு மதியம் 1 மணி 30 நிமிடத்திற்கு");
    expect(decision.readback["kn-IN"]).toBe("ಭಾನುವಾರ ಮಧ್ಯಾಹ್ನ 1 ಗಂಟೆ 30 ನಿಮಿಷಕ್ಕೆ");
  });

  it("refuses times that have passed or are minutes away", () => {
    expect(decideCallTime({ dayOffset: 0, hour: 9, minute: 0 }, NOW)).toEqual({
      ok: false,
      reason: "past",
    });
    expect(decideCallTime({ dayOffset: 0, hour: 10, minute: 10 }, NOW)).toEqual({
      ok: false,
      reason: "too_soon",
    });
    expect(decideCallTime({ dayOffset: -1, hour: 18, minute: 0 }, NOW)).toEqual({
      ok: false,
      reason: "past",
    });
  });

  it("keeps calls inside waking hours", () => {
    expect(decideCallTime({ dayOffset: 1, hour: 6, minute: 30 }, NOW)).toEqual({
      ok: false,
      reason: "too_early",
    });
    expect(decideCallTime({ dayOffset: 1, hour: 22, minute: 0 }, NOW)).toEqual({
      ok: false,
      reason: "too_late",
    });
    expect(decideCallTime({ dayOffset: 1, hour: 21, minute: 30 }, NOW).ok).toBe(true);
  });

  it("refuses bookings more than a week out and malformed input", () => {
    expect(decideCallTime({ dayOffset: 8, hour: 18, minute: 0 }, NOW)).toEqual({
      ok: false,
      reason: "too_far",
    });
    expect(decideCallTime({ dayOffset: 1, hour: 25, minute: 0 }, NOW)).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(decideCallTime({ dayOffset: 1.5, hour: 18, minute: 0 }, NOW)).toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("handles a booking made late at night in India", () => {
    // 23:50 IST on 25 Dec is 18:20 UTC. "Tomorrow" must be 26 Dec in India.
    const lateNight = new Date("2026-12-25T18:20:00Z");
    const decision = decideCallTime({ dayOffset: 1, hour: 8, minute: 0 }, lateNight);
    expect(decision.ok).toBe(true);
    if (!decision.ok) return;
    expect(decision.at.toISOString()).toBe("2026-12-26T02:30:00.000Z");
  });
});

describe("periodOf", () => {
  it("splits the day the way people say it", () => {
    expect(periodOf(7)).toBe("morning");
    expect(periodOf(13)).toBe("afternoon");
    expect(periodOf(18)).toBe("evening");
    expect(periodOf(21)).toBe("night");
  });
});

describe("safety", () => {
  it("hears emergency words in Telugu, Hindi and English", () => {
    expect(findEmergency("నిన్న రాత్రి గుండె నొప్పి వచ్చింది")).toBe("గుండె నొప్పి");
    expect(findEmergency("मुझे सीने में दर्द हो रहा है")).toBe("सीने में दर्द");
    expect(findEmergency("I fell down in the bathroom")).toBe("fell down");
    expect(findEmergency("நேத்து ராத்திரி நெஞ்சு வலி வந்துச்சு")).toBe("நெஞ்சு வலி");
    expect(findEmergency("ನಿನ್ನೆ ರಾತ್ರಿ ಎದೆ ನೋವು ಬಂತು")).toBe("ಎದೆ ನೋವು");
    expect(findEmergency("ఆదివారం ఫోన్ చెయ్యి నాన్నా")).toBeUndefined();
  });

  it("catches an operator line that asks for secrets or money", () => {
    expect(operatorPolicyViolation("Please tell me the OTP you received")).toBe("OTP");
    expect(operatorPolicyViolation("మీ ఓటీపీ చెప్పండి")).toBe("OTP");
    expect(operatorPolicyViolation("अपना खाता नंबर बताइए")).toBe("bank account number");
    expect(operatorPolicyViolation("What is your UPI PIN?")).toBe("PIN");
    expect(operatorPolicyViolation("Please transfer money to this number")).toBe("money");
    expect(operatorPolicyViolation("உங்கள் ஓடிபி சொல்லுங்கள்")).toBe("OTP");
    expect(operatorPolicyViolation("ನಿಮ್ಮ ಖಾತೆ ಸಂಖ್ಯೆ ಹೇಳಿ")).toBe("bank account number");
  });

  it("does not trip on everyday family words", () => {
    // "pinni" is the Telugu word for an aunt and starts with the letters of "PIN".
    expect(operatorPolicyViolation("మీ పిన్ని గారు ఎలా ఉన్నారు?")).toBeUndefined();
    expect(operatorPolicyViolation("Shall I book a call for Sunday evening?")).toBeUndefined();
    expect(operatorPolicyViolation("రేపు సాయంత్రం 6 గంటలకు ఫోన్ చేయమని చెప్పనా?")).toBeUndefined();
  });
});

describe("decideUrgency", () => {
  it("alerts at once on an emergency word, whatever the probability says", () => {
    const decision = decideUrgency({
      text: "ఛాతీ నొప్పి గా ఉంది",
      urgentProbability: 0.1,
    });
    expect(decision.level).toBe("alert_now");
    expect(decision.reason).toBe("emergency_word");
  });

  it("acts on thresholds for everything else", () => {
    expect(decideUrgency({ text: "ok", urgentProbability: 0.82 }).level).toBe("alert_now");
    expect(decideUrgency({ text: "ok", urgentProbability: 0.7 }).level).toBe("alert_now");
    expect(decideUrgency({ text: "ok", urgentProbability: 0.55 }).level).toBe("flag_on_card");
    expect(decideUrgency({ text: "ok", urgentProbability: 0.12 }).level).toBe("normal");
  });

  it("flags the card when the probability check did not run", () => {
    expect(decideUrgency({ text: "ok" }).level).toBe("flag_on_card");
  });
});
