import type { Strings } from "../index";
import type { Period } from "../../domain/when";

const HELLO: Record<Period, string> = {
  morning: "శుభోదయం",
  afternoon: "శుభ మధ్యాహ్నం",
  evening: "శుభ సాయంత్రం",
  night: "శుభ సాయంత్రం",
};

/** Interface text, Telugu. */
export const te: Strings = {
  nav: {
    family: "కుటుంబ పేజీ",
    familyShort: "కుటుంబం",
    elderPhone: (name) => `${name} ఫోన్`,
    radio: "రేడియో",
    language: "భాష",
  },
  languages: {
    en: "ఇంగ్లీష్",
    hi: "హిందీ",
    te: "తెలుగు",
    ta: "తమిళం",
    kn: "కన్నడ",
    ml: "మలయాళం",
    mr: "మరాఠీ",
    bn: "బెంగాలీ",
    gu: "గుజరాతీ",
    pa: "పంజాబీ",
    od: "ఒడియా",
  },
  common: {
    you: "మీరు",
    from: (when, place) => `${when}, ${place} నుంచి`,
    close: "మూసివేయండి",
    done: "సరే",
  },
  family: {
    eyebrow: "కుటుంబ పేజీ",
    greeting: (name, period) => `${HELLO[period]}, ${name}.`,
    leftWord: (name) => `${name} మీ కోసం మాట చెప్పారు.`,
    earlier: "ఇంతకుముందు ఇంటి నుంచి వచ్చిన మాటలు",
    heard: "విన్నారు",
    weekTitle: "ఈ వారం, మనవాళ్ల మధ్య",
    realCalls: "నిజమైన కాల్స్",
    minutesTogether: "నిమిషాలు కలిసి",
    streak: (weeks) => `వరుసగా ${weeks} వారాలు ఇంటికి ఫోన్ చేశారు.`,
    notCounted: "ఆపరేటర్‌తో మాట్లాడిన సమయాన్ని ఇక్కడ ఎప్పుడూ లెక్కించం.",
    ringTitle: "మీ కుటుంబం",
    spoke: (days) =>
      days === 0
        ? "ఈ రోజు మాట్లాడారు"
        : days === 1
          ? "నిన్న మాట్లాడారు"
          : `${days} రోజుల క్రితం మాట్లాడారు`,
    warmth: {
      close: "దగ్గరగా ఉన్నారు",
      due: "ఫోన్ చేసే సమయం",
      long: "చాలా రోజులైంది",
    },
    promisedTitle: "మీరు మాట ఇచ్చిన కాల్స్",
    arrived: (name) => `${name} ఇప్పుడే మాట పంపారు.`,
    callCounted: (name) => `లెక్కలో చేరింది. ${name}: మరో నిజమైన కాల్.`,
  },
  card: {
    eyebrow: "ఇంటి నుంచి మాట",
    askTitle: "ఫోన్ చేసినప్పుడు ఇవి అడగండి",
    remembered: "గుర్తుంచుకున్నది",
    freeAt: "ఖాళీగా ఉండే సమయం",
    call: (name) => `${name}కి ఫోన్ చేయండి`,
    reply: "మాట పంపండి",
    mood: "మనసు",
    urgent: "అత్యవసరం",
    urgentHelp:
      "కుటుంబం ఇప్పుడే స్పందించాల్సిన అవసరం ఎంత ఉందో Sarvam Prism ఇచ్చిన సంభావ్యత. 70% లేదా అంతకంటే ఎక్కువైతే నియమాలు వెంటనే మీకు తెలియజేస్తాయి.",
    credit: "Saaras విన్నది, 105B చదివింది",
    play: (name) => `${name} మాట వినండి`,
    pause: (name) => `${name} మాట ఆపండి`,
    justIn: "ఇప్పుడే వచ్చింది",
    spokenIn: (language) => `భాష: ${language}`,
  },
  connect: {
    eyebrow: "మీ కాల్ కలుపుతున్నాం",
    finding: (name, place) => `${place}లో ${name} లైన్ వెతుకుతున్నాం`,
    joining: (from, to) => `${from}ని ${to}తో కలుపుతున్నాం`,
    open: "లైన్ కలిసింది.",
    ringing: (name) => `${name}కి రింగ్ అవుతోంది`,
    wait: "ఒక్క క్షణం. ఆపరేటర్ మీ లైన్ కలుపుతోంది.",
    ask: "ఇవి అడగండి",
    ring: (name) => `ఇప్పుడే ${name}కి ఫోన్ చేయండి`,
    stepped: "ఆపరేటర్ లైన్ నుంచి తప్పుకుంది. ఈ కాల్ మీ ఇద్దరిదే.",
    markDone: "మాట్లాడాం. పూర్తయింది",
    howLong: "ఎంతసేపు మాట్లాడారు?",
    minutes: (n) => `${n} నిమిషాలు`,
  },
  reply: {
    eyebrow: "ఇంటికి మాట పంపండి",
    title: (name) => `${name}కి ఏం చెప్పాలి?`,
    hint: (language) =>
      `మీరు మాట్లాడే తీరులోనే రాయండి. తర్వాతి కాల్‌లో ఆపరేటర్ దీన్ని మామూలు ${language}లో చదివి వినిపిస్తుంది.`,
    label: (name) => `${name} కోసం మీ మాట`,
    placeholder: (name) =>
      `${name}, పరీక్షలు బాగా జరిగాయి. ఆదివారం సాయంత్రం ఫోన్ చేస్తాను.`,
    send: "ఇంటికి పంపండి",
    carrying: (place) => `మీ మాట ${place}కి వెళ్తోంది`,
    sent: "మీ మాట దారిలో ఉంది.",
    willHear: (name, language) =>
      `${name} తర్వాతి కాల్‌లో దీన్ని ${language}లో వింటారు.`,
    heardAs: (language) => `${language}లో, ఆపరేటర్ చెప్పే తీరులో`,
    failed: "మాట చేరలేదు. మళ్లీ ప్రయత్నించండి.",
    speak: "మాట్లాడి రాయండి",
    stopSpeaking: "ఆపండి",
    tidying: "మీ మాటను సరిచేస్తున్నాం…",
    dictated: "Sarvam Dictate సరిచేసింది. కావాలంటే మార్చుకోండి.",
    micBlocked: "ఈ పేజీకి మైక్ ఆఫ్‌లో ఉంది.",
    notHeard: "ఏమీ వినిపించలేదు. మరోసారి ప్రయత్నించండి.",
  },
  radio: {
    eyebrow: "ప్రతి ఆదివారం",
    title: "ఇంటి రేడియో",
    cardEyebrow: "ఆదివారం ఇంటి రేడియో",
    intro:
      "వారం అంతా ఇంట్లో జరిగిన విశేషాలు, తొంభై సెకన్లలో. అందరూ చెప్పిన మాటల నుంచి రాసి, భావంతో చదివినవి. ఆదివారం ఆపరేటర్ పెద్దవాళ్లకు వినిపిస్తుంది; మిగతావాళ్లు ఇక్కడ వినవచ్చు.",
    tagsNote:
      "\"happy\", \"whisper\" లాంటి చిన్న ట్యాగ్‌లు గొంతుకు ఇచ్చే సూచనలు. వాటిని పలకరు, అభినయిస్తారు.",
    play: "బులెటిన్ వినండి",
    pause: "బులెటిన్ ఆపండి",
    listenIn: "ఈ భాషలో వినండి",
  },
  elder: {
    greeting: (name) => `నమస్కారం, ${name}`,
    press: "ఆపరేటర్‌తో మాట్లాడండి",
    pressHint: "ఒక్కసారి నొక్కండి. మీ మాట మీ పిల్లలకు మీ గొంతులోనే చేరుతుంది.",
    dialling: "కలుపుతున్నాను…",
    listening: "చెప్పండి, వింటున్నాను",
    listeningHint: "మాట్లాడటం అయ్యాక మళ్ళీ ఒకసారి నొక్కండి.",
    hangUp: "కాల్ ముగించండి",
    safety: "ఆపరేటర్ ఎప్పుడూ OTP, పిన్ నంబర్, డబ్బులు అడగదు.",
    sending: "మీ మాట పంపుతున్నాం…",
    sent: (name) => `మీ మాట బయలుదేరింది. ${name} వింటారు.`,
    micBlocked: "మైక్ ఆపి ఉంది. ఎవరినైనా అడిగి ఆన్ చేయించండి.",
    notHeard: "మీ మాట వినిపించలేదు. మళ్లీ నొక్కి చెప్పండి.",
    failed: "మాట చేరలేదు. ఇంకోసారి ప్రయత్నించండి.",
    replyTitle: "మీ వాళ్ల నుంచి మాట వచ్చింది",
    replyListen: "వినండి",
    replyHeard: "మీరు విన్నారు",
  },
};
