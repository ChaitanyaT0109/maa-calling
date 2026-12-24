/**
 * Safety rules that do not depend on any model.
 *
 * 1. Emergency words. If an elder mentions one, the family is alerted at once
 *    and the operator tells her to call 108. This is a backstop under the
 *    probability-based urgency check, so a model miss cannot hide an emergency.
 *
 * 2. Operator policy. The operator must never ask for an OTP, a PIN, a card or
 *    bank number, an ID number or money. Phone scams aimed at elders ask for
 *    exactly these, so the operator says in its first call that it never will,
 *    and every operator line in testing is checked against this list.
 */

const EMERGENCY_TERMS: string[] = [
  // English
  "chest pain",
  "heart attack",
  "can't breathe",
  "cannot breathe",
  "not able to breathe",
  "unconscious",
  "fainted",
  "bleeding",
  "fell down",
  "ambulance",
  "stroke",
  // Telugu
  "గుండె నొప్పి",
  "ఛాతీ నొప్పి",
  "ఛాతిలో నొప్పి",
  "గుండెపోటు",
  "ఊపిరి ఆడ",
  "స్పృహ తప్ప",
  "రక్తం కారు",
  "పడిపోయ",
  "అంబులెన్స్",
  // Hindi
  "सीने में दर्द",
  "छाती में दर्द",
  "दिल का दौरा",
  "सांस नहीं",
  "साँस नहीं",
  "बेहोश",
  "खून बह",
  "गिर गई",
  "गिर गया",
  "एम्बुलेंस",
  // Tamil
  "நெஞ்சு வலி",
  "மாரடைப்பு",
  "மூச்சு விட முடிய",
  "மயங்கி",
  "ரத்தம் வரு",
  "கீழே விழுந்",
  "ஆம்புலன்ஸ்",
  // Kannada
  "ಎದೆ ನೋವು",
  "ಹೃದಯಾಘಾತ",
  "ಉಸಿರಾಡಲು ಆಗ",
  "ಪ್ರಜ್ಞೆ ತಪ್ಪ",
  "ರಕ್ತ ಬರ",
  "ಬಿದ್ದುಬಿಟ್ಟ",
  "ಆಂಬ್ಯುಲೆನ್ಸ್",
];

/**
 * Things the operator must never ask for.
 * Indic terms are full phrases on purpose: the bare Telugu letters for "PIN"
 * also begin "pinni", the everyday word for an aunt.
 */
const FORBIDDEN_REQUESTS: { pattern: RegExp; what: string }[] = [
  { pattern: /\botp\b/i, what: "OTP" },
  { pattern: /ఓటీపీ|ఓటిపి|ओटीपी|ஓடிபி|ಒಟಿಪಿ|ಓಟಿಪಿ/, what: "OTP" },
  { pattern: /\b(upi|atm|card)\s*pin\b/i, what: "PIN" },
  { pattern: /\bpin\s*(number|code)\b/i, what: "PIN" },
  { pattern: /పిన్ నంబర్|పిన్ నెంబర్|యూపీఐ పిన్|ఏటీఎం పిన్/, what: "PIN" },
  { pattern: /पिन नंबर|यूपीआई पिन|एटीएम पिन/, what: "PIN" },
  { pattern: /பின் எண்|பின் நம்பர்|ಪಿನ್ ನಂಬರ್|ಪಿನ್ ಸಂಖ್ಯೆ/, what: "PIN" },
  { pattern: /\bcvv\b/i, what: "card CVV" },
  { pattern: /\bpassword\b/i, what: "password" },
  { pattern: /పాస్‌వర్డ్|పాస్వర్డ్|पासवर्ड|பாஸ்வேர்ட்|கடவுச்சொல்|ಪಾಸ್‌ವರ್ಡ್|ಪಾಸ್ವರ್ಡ್/, what: "password" },
  { pattern: /\b(bank\s*)?account\s*(number|no)\b/i, what: "bank account number" },
  { pattern: /ఖాతా నంబర్|ఖాతా నెంబర్|అకౌంట్ నంబర్|खाता नंबर|अकाउंट नंबर/, what: "bank account number" },
  { pattern: /கணக்கு எண்|அக்கவுண்ட் நம்பர்|ಖಾತೆ ಸಂಖ್ಯೆ|ಅಕೌಂಟ್ ನಂಬರ್/, what: "bank account number" },
  { pattern: /\bcard\s*number\b/i, what: "card number" },
  { pattern: /కార్డ్ నంబర్|कार्ड नंबर/, what: "card number" },
  { pattern: /\baadhaar\s*(number|no)\b/i, what: "Aadhaar number" },
  { pattern: /ఆధార్ నంబర్|ఆధార్ నెంబర్|आधार नंबर/, what: "Aadhaar number" },
  { pattern: /\b(send|transfer|pay)\s+(me\s+|us\s+)?(money|rupees|₹)/i, what: "money" },
  { pattern: /డబ్బులు పంపండి|డబ్బు పంపండి|पैसे भेजिए|पैसे भेजो/, what: "money" },
  { pattern: /பணம் அனுப்புங்கள்|பணம் அனுப்பு|ಹಣ ಕಳುಹಿಸಿ|ದುಡ್ಡು ಕಳುಹಿಸಿ/, what: "money" },
];

export function findEmergency(text: string): string | undefined {
  const lower = text.toLowerCase();
  return EMERGENCY_TERMS.find((term) => lower.includes(term.toLowerCase()));
}

/** Returns what was asked for when an operator line breaks policy. */
export function operatorPolicyViolation(utterance: string): string | undefined {
  return FORBIDDEN_REQUESTS.find((rule) => rule.pattern.test(utterance))?.what;
}
