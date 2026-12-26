/**
 * The line that goes with her link on WhatsApp, in her own language. Her
 * name is put in front of it and the link after it.
 *
 * Telugu and Hindi are the author's languages. The others are plain
 * sentences written with care but not yet read by a native speaker.
 */
import type { SpeechLang } from "./languages";

export const INVITE_LINE: Record<SpeechLang, string> = {
  en: "Open this link, press the red dial and speak. Your words will reach me.",
  hi: "यह लिंक खोलिए, लाल डायल दबाइए और बोलिए। आपकी बात मुझ तक पहुँच जाएगी।",
  te: "ఈ లింక్ తెరిచి, ఎర్ర డయల్ నొక్కి మాట్లాడండి. మీ మాట నాకు చేరుతుంది.",
  ta: "இந்த இணைப்பைத் திறந்து, சிவப்பு டயலை அழுத்திப் பேசுங்கள். உங்கள் வார்த்தை எனக்கு வந்து சேரும்.",
  kn: "ಈ ಲಿಂಕ್ ತೆರೆದು, ಕೆಂಪು ಡಯಲ್ ಒತ್ತಿ ಮಾತಾಡಿ. ನಿಮ್ಮ ಮಾತು ನನಗೆ ತಲುಪುತ್ತದೆ.",
  ml: "ഈ ലിങ്ക് തുറന്ന്, ചുവന്ന ഡയൽ അമർത്തി സംസാരിക്കൂ. നിങ്ങളുടെ വാക്കുകൾ എനിക്ക് കിട്ടും.",
  mr: "ही लिंक उघडा, लाल डायल दाबा आणि बोला. तुमचे बोलणे माझ्यापर्यंत पोहोचेल.",
  bn: "এই লিঙ্কটি খুলুন, লাল ডায়াল টিপে কথা বলুন। আপনার কথা আমার কাছে পৌঁছে যাবে।",
  gu: "આ લિંક ખોલો, લાલ ડાયલ દબાવો અને બોલો. તમારી વાત મારા સુધી પહોંચી જશે.",
  pa: "ਇਹ ਲਿੰਕ ਖੋਲ੍ਹੋ, ਲਾਲ ਡਾਇਲ ਦਬਾਓ ਅਤੇ ਬੋਲੋ। ਤੁਹਾਡੀ ਗੱਲ ਮੇਰੇ ਤੱਕ ਪਹੁੰਚ ਜਾਵੇਗੀ।",
  od: "ଏହି ଲିଙ୍କ ଖୋଲନ୍ତୁ, ନାଲି ଡାଏଲ ଦବାଇ କଥା କୁହନ୍ତୁ। ଆପଣଙ୍କ କଥା ମୋ ପାଖରେ ପହଞ୍ଚିବ।",
};

/** The whole message: her name, the line, then the link on a line of its own. */
export function inviteMessage(name: string, lang: SpeechLang, link: string): string {
  return `${name}, ${INVITE_LINE[lang]}\n${link}`;
}

/** What goes out with a link for someone who reads the family pages, in their reading language. */
export const JOIN_LINE: Record<"en" | "hi" | "te" | "ta" | "kn", string> = {
  en: "Open this link to join our family on Maa Calling. You will see word from home and can answer it.",
  hi: "हमारे परिवार से जुड़ने के लिए यह लिंक खोलिए। घर की बात यहाँ दिखेगी, और आप जवाब भेज सकते हैं।",
  te: "మన కుటుంబంలో చేరడానికి ఈ లింక్ తెరవండి. ఇంటి మాట ఇక్కడ కనిపిస్తుంది, మీరు జవాబు పంపవచ్చు.",
  ta: "நம் குடும்பத்தில் சேர இந்த இணைப்பைத் திறக்கவும். வீட்டுச் செய்தி இங்கே தெரியும், நீங்கள் பதில் அனுப்பலாம்.",
  kn: "ನಮ್ಮ ಕುಟುಂಬಕ್ಕೆ ಸೇರಲು ಈ ಲಿಂಕ್ ತೆರೆಯಿರಿ. ಮನೆಯ ಮಾತು ಇಲ್ಲಿ ಕಾಣುತ್ತದೆ, ನೀವು ಉತ್ತರ ಕಳುಹಿಸಬಹುದು.",
};

/** The message for a family member: their name, the line, then the link on its own line. */
export function joinMessage(name: string, lang: string, link: string): string {
  const line = JOIN_LINE[(lang in JOIN_LINE ? lang : "en") as keyof typeof JOIN_LINE];
  return `${name}: ${line}\n${link}`;
}

/** What goes out with the link for the family's group chat. */
export const GROUP_LINE: Record<"en" | "hi" | "te" | "ta" | "kn", string> = {
  en: "Our family is on Maa Calling. Open this link and ask to join; I will let you in.",
  hi: "हमारा परिवार Maa Calling पर है। यह लिंक खोलकर जुड़ने के लिए कहिए; मैं आपको जोड़ लूँगा।",
  te: "మన కుటుంబం Maa Calling లో ఉంది. ఈ లింక్ తెరిచి చేరతానని అడగండి; నేను చేర్చుకుంటాను.",
  ta: "நம் குடும்பம் Maa Calling-இல் உள்ளது. இந்த இணைப்பைத் திறந்து சேரக் கேளுங்கள்; நான் சேர்த்துக்கொள்கிறேன்.",
  kn: "ನಮ್ಮ ಕುಟುಂಬ Maa Calling ನಲ್ಲಿದೆ. ಈ ಲಿಂಕ್ ತೆರೆದು ಸೇರಲು ಕೇಳಿ; ನಾನು ಸೇರಿಸಿಕೊಳ್ಳುತ್ತೇನೆ.",
};

export function groupMessage(lang: string, link: string): string {
  return `${GROUP_LINE[(lang in GROUP_LINE ? lang : "en") as keyof typeof GROUP_LINE]}\n${link}`;
}
