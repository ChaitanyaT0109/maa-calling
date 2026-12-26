/**
 * The elder's screen, in every language she can speak to the operator in.
 *
 * Her screen has one dial and about a dozen short lines, so it is written in
 * all eleven languages. The five reading languages take their lines from
 * lib/i18n/strings. The other six are written here.
 *
 * The six here were written by hand and have not yet been read by a native
 * speaker. tests/languages.test.ts checks that each stays in its own script.
 */
import { getStrings } from "./index";
import { isUiLang, type SpeechLang, type UiLang } from "./languages";

export interface ElderStrings {
  /** Name of the language menu. */
  language: string;
  /** The greeting. The name is used where the language has it in its script. */
  greeting: (name?: string) => string;
  press: string;
  pressHint: string;
  dialling: string;
  listening: string;
  listeningHint: string;
  hangUp: string;
  safety: string;
  sending: string;
  sent: (name?: string) => string;
  micBlocked: string;
  notHeard: string;
  failed: string;
  /** Above a reply her family has sent. */
  replyTitle: string;
  /** The button that plays the reply. */
  replyListen: string;
  replyHeard: string;
  /** A line under the dial, only where the page has something more to say. */
  note?: string;
  /** Show a paper. Written in the five reading languages. */
  paper?: {
    show: string;
    hint: string;
    reading: string;
    readForYou: string;
    listen: string;
    shown: (name: string) => string;
    waitTitle: string;
    toldAtOnce: (name: string) => string;
    unreadable: string;
    enough: string;
    close: string;
    sampleBill: string;
    sampleNotice: string;
  };
  /** The second way in, a talk with the operator. Only in the languages she speaks. */
  operator?: {
    or: string;
    hint: string;
    connecting: string;
    speaking: string;
    listening: string;
    end: string;
    ai: string;
    resting: string;
    restingHint: string;
    hadOne: string;
    unreachable: string;
    you: string;
    her: string;
  };
}

type OtherLang = Exclude<SpeechLang, UiLang>;

const OTHERS: Record<OtherLang, ElderStrings> = {
  ml: {
    language: "ഭാഷ",
    greeting: (name) => (name ? `നമസ്കാരം, ${name}` : "നമസ്കാരം"),
    press: "ഓപ്പറേറ്ററോട് സംസാരിക്കൂ",
    pressHint: "ഒരിക്കൽ അമർത്തൂ. നിങ്ങളുടെ വാക്കുകൾ നിങ്ങളുടെ ശബ്ദത്തിൽ തന്നെ മക്കളിലേക്ക് എത്തും.",
    dialling: "ബന്ധിപ്പിക്കുന്നു…",
    listening: "പറയൂ, ഞാൻ കേൾക്കുന്നുണ്ട്",
    listeningHint: "പറഞ്ഞു കഴിഞ്ഞാൽ ഒന്നുകൂടി അമർത്തൂ.",
    hangUp: "കോൾ അവസാനിപ്പിക്കുക",
    safety: "ഓപ്പറേറ്റർ ഒരിക്കലും OTP, പിൻ നമ്പർ, പണം എന്നിവ ചോദിക്കില്ല.",
    sending: "നിങ്ങളുടെ വാക്ക് അയയ്ക്കുന്നു…",
    sent: () => "നിങ്ങളുടെ വാക്ക് പുറപ്പെട്ടു. വീട്ടുകാർ അത് കേൾക്കും.",
    micBlocked: "മൈക്ക് ഓഫാണ്. അത് അനുവദിക്കാൻ ആരോടെങ്കിലും പറയൂ.",
    notHeard: "എനിക്ക് കേൾക്കാൻ കഴിഞ്ഞില്ല. ദയവായി അമർത്തി വീണ്ടും പറയൂ.",
    failed: "അത് പോയില്ല. ദയവായി ഒന്നുകൂടി ശ്രമിക്കൂ.",
    replyTitle: "വീട്ടുകാരുടെ മറുപടി വന്നിട്ടുണ്ട്",
    replyListen: "കേൾക്കൂ",
    replyHeard: "നിങ്ങൾ കേട്ടു",
  },
  mr: {
    language: "भाषा",
    greeting: (name) => (name ? `नमस्कार, ${name}` : "नमस्कार"),
    press: "ऑपरेटरशी बोला",
    pressHint: "एकदा दाबा. तुमचे शब्द तुमच्याच आवाजात मुलांपर्यंत पोहोचतील.",
    dialling: "जोडत आहे…",
    listening: "बोला, मी ऐकत आहे",
    listeningHint: "बोलून झाल्यावर पुन्हा एकदा दाबा.",
    hangUp: "कॉल संपवा",
    safety: "ऑपरेटर कधीही OTP, पिन किंवा पैसे मागत नाही.",
    sending: "तुमचा निरोप पाठवत आहे…",
    sent: () => "तुमचा निरोप निघाला आहे. घरचे तो ऐकतील.",
    micBlocked: "माइक बंद आहे. कृपया कोणाला तरी तो चालू करायला सांगा.",
    notHeard: "मला ऐकू आले नाही. कृपया दाबून पुन्हा बोला.",
    failed: "ते पोहोचले नाही. कृपया पुन्हा एकदा प्रयत्न करा.",
    replyTitle: "घरच्यांचा निरोप आला आहे",
    replyListen: "ऐका",
    replyHeard: "तुम्ही ऐकले",
  },
  bn: {
    language: "ভাষা",
    greeting: (name) => (name ? `নমস্কার, ${name}` : "নমস্কার"),
    press: "অপারেটরের সঙ্গে কথা বলুন",
    pressHint: "একবার টিপুন। আপনার কথা আপনার নিজের গলায় ছেলেমেয়েদের কাছে পৌঁছবে।",
    dialling: "সংযোগ হচ্ছে…",
    listening: "বলুন, আমি শুনছি",
    listeningHint: "বলা শেষ হলে আর একবার টিপুন।",
    hangUp: "কল শেষ করুন",
    safety: "অপারেটর কখনও OTP, পিন বা টাকা চায় না।",
    sending: "আপনার কথা পাঠানো হচ্ছে…",
    sent: () => "আপনার কথা রওনা দিয়েছে। বাড়ির লোকেরা শুনবে।",
    micBlocked: "মাইক বন্ধ আছে। দয়া করে কাউকে সেটা চালু করতে বলুন।",
    notHeard: "আমি শুনতে পাইনি। দয়া করে টিপে আবার বলুন।",
    failed: "ওটা যায়নি। দয়া করে আর একবার চেষ্টা করুন।",
    replyTitle: "বাড়ি থেকে উত্তর এসেছে",
    replyListen: "শুনুন",
    replyHeard: "আপনি শুনেছেন",
  },
  gu: {
    language: "ભાષા",
    greeting: (name) => (name ? `નમસ્તે, ${name}` : "નમસ્તે"),
    press: "ઓપરેટર સાથે વાત કરો",
    pressHint: "એક વાર દબાવો. તમારા શબ્દો તમારા પોતાના અવાજમાં બાળકો સુધી પહોંચશે.",
    dialling: "જોડાઈ રહ્યું છે…",
    listening: "બોલો, હું સાંભળું છું",
    listeningHint: "બોલી લો પછી ફરી એક વાર દબાવો.",
    hangUp: "કૉલ પૂરો કરો",
    safety: "ઓપરેટર ક્યારેય OTP, પિન કે પૈસા માગતા નથી.",
    sending: "તમારો સંદેશો મોકલાઈ રહ્યો છે…",
    sent: () => "તમારો સંદેશો નીકળી ગયો છે. ઘરના લોકો તે સાંભળશે.",
    micBlocked: "માઇક બંધ છે. કૃપા કરીને કોઈને તે ચાલુ કરવા કહો.",
    notHeard: "મને સંભળાયું નહીં. કૃપા કરીને દબાવીને ફરી બોલો.",
    failed: "તે પહોંચ્યું નહીં. કૃપા કરીને ફરી એક વાર પ્રયત્ન કરો.",
    replyTitle: "ઘરેથી જવાબ આવ્યો છે",
    replyListen: "સાંભળો",
    replyHeard: "તમે સાંભળ્યું",
  },
  pa: {
    language: "ਭਾਸ਼ਾ",
    greeting: (name) => (name ? `ਨਮਸਕਾਰ ਜੀ, ${name}` : "ਨਮਸਕਾਰ ਜੀ"),
    press: "ਆਪਰੇਟਰ ਨਾਲ ਗੱਲ ਕਰੋ",
    pressHint: "ਇੱਕ ਵਾਰ ਦਬਾਓ। ਤੁਹਾਡੇ ਬੋਲ ਤੁਹਾਡੀ ਆਪਣੀ ਆਵਾਜ਼ ਵਿੱਚ ਬੱਚਿਆਂ ਤੱਕ ਪਹੁੰਚਣਗੇ।",
    dialling: "ਜੋੜਿਆ ਜਾ ਰਿਹਾ ਹੈ…",
    listening: "ਬੋਲੋ ਜੀ, ਮੈਂ ਸੁਣ ਰਹੀ ਹਾਂ",
    listeningHint: "ਗੱਲ ਪੂਰੀ ਹੋਣ ਤੇ ਇੱਕ ਵਾਰ ਫਿਰ ਦਬਾਓ।",
    hangUp: "ਕਾਲ ਖ਼ਤਮ ਕਰੋ",
    safety: "ਆਪਰੇਟਰ ਕਦੇ ਵੀ OTP, ਪਿੰਨ ਜਾਂ ਪੈਸੇ ਨਹੀਂ ਮੰਗਦੀ।",
    sending: "ਤੁਹਾਡਾ ਸੁਨੇਹਾ ਭੇਜਿਆ ਜਾ ਰਿਹਾ ਹੈ…",
    sent: () => "ਤੁਹਾਡਾ ਸੁਨੇਹਾ ਚੱਲ ਪਿਆ ਹੈ। ਘਰ ਵਾਲੇ ਇਸਨੂੰ ਸੁਣਨਗੇ।",
    micBlocked: "ਮਾਈਕ ਬੰਦ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਕਿਸੇ ਨੂੰ ਇਸਨੂੰ ਚਾਲੂ ਕਰਨ ਲਈ ਕਹੋ।",
    notHeard: "ਮੈਨੂੰ ਸੁਣਾਈ ਨਹੀਂ ਦਿੱਤਾ। ਕਿਰਪਾ ਕਰਕੇ ਦਬਾ ਕੇ ਦੁਬਾਰਾ ਬੋਲੋ।",
    failed: "ਉਹ ਨਹੀਂ ਪਹੁੰਚਿਆ। ਕਿਰਪਾ ਕਰਕੇ ਇੱਕ ਵਾਰ ਫਿਰ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
    replyTitle: "ਘਰੋਂ ਜਵਾਬ ਆਇਆ ਹੈ",
    replyListen: "ਸੁਣੋ",
    replyHeard: "ਤੁਸੀਂ ਸੁਣ ਲਿਆ",
  },
  od: {
    language: "ଭାଷା",
    greeting: (name) => (name ? `ନମସ୍କାର, ${name}` : "ନମସ୍କାର"),
    press: "ଅପରେଟରଙ୍କ ସହ କଥା ହୁଅନ୍ତୁ",
    pressHint: "ଥରେ ଦବାନ୍ତୁ। ଆପଣଙ୍କ କଥା ଆପଣଙ୍କ ନିଜ ସ୍ୱରରେ ପିଲାମାନଙ୍କ ପାଖରେ ପହଞ୍ଚିବ।",
    dialling: "ସଂଯୋଗ ହେଉଛି…",
    listening: "କୁହନ୍ତୁ, ମୁଁ ଶୁଣୁଛି",
    listeningHint: "କହି ସାରିଲେ ଆଉ ଥରେ ଦବାନ୍ତୁ।",
    hangUp: "କଲ୍ ଶେଷ କରନ୍ତୁ",
    safety: "ଅପରେଟର କେବେ ବି OTP, ପିନ୍ କିମ୍ବା ଟଙ୍କା ମାଗନ୍ତି ନାହିଁ।",
    sending: "ଆପଣଙ୍କ କଥା ପଠାଯାଉଛି…",
    sent: () => "ଆପଣଙ୍କ କଥା ବାହାରିଗଲା। ଘର ଲୋକେ ଏହାକୁ ଶୁଣିବେ।",
    micBlocked: "ମାଇକ୍ ବନ୍ଦ ଅଛି। ଦୟାକରି କାହାକୁ ଏହାକୁ ଚାଲୁ କରିବାକୁ କୁହନ୍ତୁ।",
    notHeard: "ମୁଁ ଶୁଣିପାରିଲି ନାହିଁ। ଦୟାକରି ଦବାଇ ପୁଣି କୁହନ୍ତୁ।",
    failed: "ତାହା ପହଞ୍ଚିଲା ନାହିଁ। ଦୟାକରି ଆଉ ଥରେ ଚେଷ୍ଟା କରନ୍ତୁ।",
    replyTitle: "ଘରୁ ଉତ୍ତର ଆସିଛି",
    replyListen: "ଶୁଣନ୍ତୁ",
    replyHeard: "ଆପଣ ଶୁଣିଲେ",
  },
};

/** Her screen's lines in the language she speaks. */
export function elderStrings(lang: SpeechLang): ElderStrings {
  if (!isUiLang(lang)) return OTHERS[lang];
  const t = getStrings(lang);
  return {
    ...t.elder,
    language: t.nav.language,
    // A reading language always has the names in its own script.
    greeting: (name = "") => t.elder.greeting(name),
    sent: (name = "") => t.elder.sent(name),
    // English is the page everyone starts on, and it listens for any language.
    note:
      lang === "en"
        ? "Speak in English or in any of ten Indian languages. To read this page in yours, use the menu above."
        : undefined,
  };
}
