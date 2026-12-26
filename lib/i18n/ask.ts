/**
 * The page someone from the family's group chat sees when they open the
 * group link. It is written in the five reading languages, since it is the
 * first thing a relative meets.
 */
import type { UiLang } from "./languages";

export interface AskStrings {
  title: (name: string) => string;
  body: (name: string) => string;
  yourName: string;
  reads: string;
  ask: string;
  asking: string;
  waitingTitle: (name: string) => string;
  waitingBody: string;
  declined: (name: string) => string;
  already: string;
  failed: string;
  full: string;
}

export const ASK: Record<UiLang, AskStrings> = {
  en: {
    title: (name) => `${name}'s family is on Maa Calling.`,
    body: (name) => `Ask to join and ${name} will let you in. Nobody here asks for a password, an OTP or money.`,
    yourName: "Your first name",
    reads: "You read in",
    ask: "Ask to join",
    asking: "Asking",
    waitingTitle: (name) => `Asked. Waiting for ${name}.`,
    waitingBody: "Keep this page. It opens your family by itself when the answer is yes.",
    declined: (name) => `${name} did not let this request in. You can ask them about it.`,
    already: "This device is already in a family on Maa Calling.",
    failed: "That did not go through. Please try again.",
    full: "Many people are waiting already. Please ask them to answer the earlier requests first.",
  },
  hi: {
    title: (name) => `${name} का परिवार Maa Calling पर है।`,
    body: (name) => `जुड़ने के लिए कहिए, ${name} आपको जोड़ लेंगे। यहाँ कोई पासवर्ड, OTP या पैसे नहीं माँगता।`,
    yourName: "आपका पहला नाम",
    reads: "आप किस भाषा में पढ़ते हैं",
    ask: "जुड़ने के लिए कहें",
    asking: "भेजा जा रहा है",
    waitingTitle: (name) => `कह दिया गया है। ${name} के जवाब का इंतज़ार है।`,
    waitingBody: "यह पन्ना खुला रखिए। हाँ होते ही आपका परिवार अपने आप खुल जाएगा।",
    declined: (name) => `${name} ने यह अनुरोध स्वीकार नहीं किया। आप उनसे बात कर सकते हैं।`,
    already: "यह फ़ोन पहले से Maa Calling पर एक परिवार में है।",
    failed: "यह नहीं हो पाया। फिर कोशिश कीजिए।",
    full: "पहले से कई लोग इंतज़ार में हैं। उनसे पहले के अनुरोधों का जवाब देने को कहिए।",
  },
  te: {
    title: (name) => `${name} కుటుంబం Maa Calling లో ఉంది.`,
    body: (name) => `చేరతానని అడగండి, ${name} మిమ్మల్ని చేర్చుకుంటారు. ఇక్కడ ఎవరూ పాస్‌వర్డ్, OTP లేదా డబ్బు అడగరు.`,
    yourName: "మీ పేరు",
    reads: "మీరు చదివే భాష",
    ask: "చేరతానని అడగండి",
    asking: "అడుగుతున్నాము",
    waitingTitle: (name) => `అడిగాము. ${name} జవాబు కోసం ఎదురుచూస్తున్నాము.`,
    waitingBody: "ఈ పేజీని అలాగే ఉంచండి. సరే అనగానే మీ కుటుంబం దానంతట అదే తెరుచుకుంటుంది.",
    declined: (name) => `${name} ఈ అభ్యర్థనను అంగీకరించలేదు. వారితో మాట్లాడి చూడండి.`,
    already: "ఈ ఫోన్ ఇప్పటికే Maa Calling లో ఒక కుటుంబంలో ఉంది.",
    failed: "అది కుదరలేదు. మళ్ళీ ప్రయత్నించండి.",
    full: "ఇప్పటికే చాలా మంది ఎదురుచూస్తున్నారు. ముందు వచ్చిన అభ్యర్థనలకు జవాబు ఇవ్వమని వారిని అడగండి.",
  },
  ta: {
    title: (name) => `${name} குடும்பம் Maa Calling-இல் உள்ளது.`,
    body: (name) => `சேரக் கேளுங்கள், ${name} உங்களைச் சேர்த்துக்கொள்வார். இங்கே யாரும் கடவுச்சொல், OTP அல்லது பணம் கேட்பதில்லை.`,
    yourName: "உங்கள் பெயர்",
    reads: "நீங்கள் படிக்கும் மொழி",
    ask: "சேரக் கேள்",
    asking: "கேட்கப்படுகிறது",
    waitingTitle: (name) => `கேட்கப்பட்டது. ${name} பதிலுக்காகக் காத்திருக்கிறோம்.`,
    waitingBody: "இந்தப் பக்கத்தை அப்படியே வைத்திருங்கள். சரி என்றதும் உங்கள் குடும்பம் தானாகத் திறக்கும்.",
    declined: (name) => `${name} இந்தக் கோரிக்கையை ஏற்கவில்லை. அவரிடம் பேசிப் பாருங்கள்.`,
    already: "இந்த போன் ஏற்கனவே Maa Calling-இல் ஒரு குடும்பத்தில் உள்ளது.",
    failed: "அது நடக்கவில்லை. மீண்டும் முயலவும்.",
    full: "ஏற்கனவே பலர் காத்திருக்கிறார்கள். முந்தைய கோரிக்கைகளுக்குப் பதில் சொல்லச் சொல்லுங்கள்.",
  },
  kn: {
    title: (name) => `${name} ಅವರ ಕುಟುಂಬ Maa Calling ನಲ್ಲಿದೆ.`,
    body: (name) => `ಸೇರಲು ಕೇಳಿ, ${name} ನಿಮ್ಮನ್ನು ಸೇರಿಸಿಕೊಳ್ಳುತ್ತಾರೆ. ಇಲ್ಲಿ ಯಾರೂ ಪಾಸ್‌ವರ್ಡ್, OTP ಅಥವಾ ಹಣ ಕೇಳುವುದಿಲ್ಲ.`,
    yourName: "ನಿಮ್ಮ ಹೆಸರು",
    reads: "ನೀವು ಓದುವ ಭಾಷೆ",
    ask: "ಸೇರಲು ಕೇಳಿ",
    asking: "ಕೇಳಲಾಗುತ್ತಿದೆ",
    waitingTitle: (name) => `ಕೇಳಲಾಗಿದೆ. ${name} ಅವರ ಉತ್ತರಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದ್ದೇವೆ.`,
    waitingBody: "ಈ ಪುಟವನ್ನು ಹಾಗೆಯೇ ಇಡಿ. ಸರಿ ಎಂದ ಕೂಡಲೇ ನಿಮ್ಮ ಕುಟುಂಬ ತಾನಾಗಿಯೇ ತೆರೆಯುತ್ತದೆ.",
    declined: (name) => `${name} ಈ ವಿನಂತಿಯನ್ನು ಒಪ್ಪಲಿಲ್ಲ. ಅವರೊಂದಿಗೆ ಮಾತನಾಡಿ ನೋಡಿ.`,
    already: "ಈ ಫೋನ್ ಈಗಾಗಲೇ Maa Calling ನಲ್ಲಿ ಒಂದು ಕುಟುಂಬದಲ್ಲಿದೆ.",
    failed: "ಅದು ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    full: "ಈಗಾಗಲೇ ಹಲವರು ಕಾಯುತ್ತಿದ್ದಾರೆ. ಮೊದಲಿನ ವಿನಂತಿಗಳಿಗೆ ಉತ್ತರಿಸಲು ಅವರಿಗೆ ಹೇಳಿ.",
  },
};
