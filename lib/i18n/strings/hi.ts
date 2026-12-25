import type { Strings } from "../index";
import type { Period } from "../../domain/when";

const HELLO: Record<Period, string> = {
  morning: "सुप्रभात",
  afternoon: "नमस्ते",
  evening: "शुभ संध्या",
  night: "शुभ संध्या",
};

/** Interface text, Hindi. */
export const hi: Strings = {
  nav: {
    family: "परिवार का पन्ना",
    familyShort: "परिवार",
    elderPhone: (name) => `${name} का फ़ोन`,
    radio: "रेडियो",
    language: "भाषा",
  },
  languages: {
    en: "अंग्रेज़ी",
    hi: "हिंदी",
    te: "तेलुगु",
    ta: "तमिल",
    kn: "कन्नड़",
    ml: "मलयालम",
    mr: "मराठी",
    bn: "बांग्ला",
    gu: "गुजराती",
    pa: "पंजाबी",
    od: "ओड़िया",
  },
  common: {
    you: "आप",
    from: (when, place) => `${when}, ${place} से`,
    close: "बंद करें",
    done: "ठीक है",
  },
  family: {
    eyebrow: "परिवार का पन्ना",
    greeting: (name, period) => `${HELLO[period]}, ${name}।`,
    leftWord: (name) => `${name} ने आपके लिए संदेश छोड़ा है।`,
    earlier: "घर से पहले आए संदेश",
    noWordTitle: "घर से अभी कोई संदेश नहीं आया।",
    noWordBody: (name) => `जब ${name} डायल दबाकर बोलेंगे, उनका संदेश यहाँ आएगा।`,
    people: "लिंक और परिवार के लोग",
    sampleNote: "आप नमूना परिवार देख रहे हैं।",
    setUpOwn: "अपना परिवार जोड़ें",
    neverSpoke: "अभी कोई कॉल गिनी नहीं गई",
    heard: "सुन लिया",
    weekTitle: "इस हफ़्ते, अपनों के बीच",
    realCalls: "असली कॉल",
    minutesTogether: "मिनट साथ में",
    streak: (weeks) => `लगातार ${weeks} हफ़्ते घर पर बात हुई।`,
    notCounted: "ऑपरेटर से हुई बातचीत का समय यहाँ कभी नहीं गिना जाता।",
    ringTitle: "आपका परिवार",
    spoke: (days) =>
      days === 0
        ? "आज बात हुई"
        : days === 1
          ? "कल बात हुई"
          : `${days} दिन पहले बात हुई`,
    warmth: {
      close: "क़रीब",
      due: "कॉल का समय हो गया",
      long: "बहुत दिन हो गए",
    },
    promisedTitle: "जो कॉल आपने तय की हैं",
    arrived: (name) => `${name} का संदेश अभी आया है।`,
    callCounted: (name) => `गिन लिया: ${name} से एक और असली बातचीत।`,
  },
  card: {
    eyebrow: "घर से संदेश",
    askTitle: "कॉल करें तो ये पूछिए",
    remembered: "पिछली बात से",
    freeAt: "खाली समय",
    call: (name) => `${name} को कॉल करें`,
    reply: "जवाब भेजें",
    mood: "मन",
    urgent: "ज़रूरी",
    urgentHelp:
      "Sarvam Prism के अनुसार इस बात की संभावना कि परिवार को अभी कुछ करना चाहिए। 70% या उससे ऊपर होने पर नियम आपको तुरंत बताते हैं।",
    credit: "Saaras ने सुना, 105B ने पढ़ा",
    play: (name) => `${name} का संदेश सुनें`,
    pause: (name) => `${name} का संदेश रोकें`,
    justIn: "अभी आया",
    spokenIn: (language) => `भाषा: ${language}`,
  },
  connect: {
    eyebrow: "आपकी कॉल जोड़ी जा रही है",
    finding: (name, place) => `${place} में ${name} की लाइन ढूँढ रहे हैं`,
    joining: (from, to) => `${from} को ${to} से जोड़ रहे हैं`,
    open: "लाइन जुड़ गई।",
    ringing: (name) => `${name} को घंटी जा रही है`,
    wait: "एक पल। ऑपरेटर आपकी लाइन जोड़ रही है।",
    ask: "ये पूछिए",
    ring: (name) => `अभी ${name} को कॉल करें`,
    stepped: "ऑपरेटर लाइन से हट गई है। यह बातचीत सिर्फ़ आप दोनों की है।",
    sample:
      "नमूना परिवार: यहाँ से कोई नंबर नहीं मिलाया जाता। अपने फ़ोन से कॉल कीजिए, फिर बताइए कितनी देर बात हुई।",
    ownPhone:
      "अपने फ़ोन से कॉल कीजिए, फिर यहाँ बताइए कितनी देर बात हुई।",
    markDone: "बात हो गई। पूरा करें",
    howLong: "कितनी देर बात हुई?",
    minutes: (n) => `${n} मिनट`,
  },
  reply: {
    eyebrow: "घर संदेश भेजें",
    title: (name) => `${name} को क्या सुनाना है?`,
    hint: (language) =>
      `जैसे बोलते हैं वैसे ही लिखिए। ऑपरेटर इसे रोज़मर्रा की ${language} में पढ़कर सुनाएगी।`,
    label: (name) => `${name} के लिए आपका संदेश`,
    placeholder: (name) => `${name}, परीक्षा अच्छी गई। रविवार शाम को कॉल करूँगा।`,
    send: "घर भेजें",
    carrying: (place) => `आपका संदेश ${place} जा रहा है`,
    sent: "आपका संदेश रास्ते में है।",
    willHear: (name, language) =>
      `${name} इसे अपनी स्क्रीन पर ${language} में सुनेंगे।`,
    heardAs: (language) => `${language} में, जैसा ऑपरेटर बोलेगी`,
    failed: "बात नहीं पहुँच पाई। फिर से कोशिश कीजिए।",
    speak: "बोलकर लिखिए",
    stopSpeaking: "रोकिए",
    tidying: "आपकी बात सँवारी जा रही है…",
    dictated: "Sarvam Dictate ने सँवारा है। जो चाहें बदल लीजिए।",
    micBlocked: "इस पेज के लिए माइक बंद है।",
    notHeard: "कुछ सुनाई नहीं दिया। एक बार फिर कोशिश कीजिए।",
  },
  radio: {
    eyebrow: "हर रविवार",
    title: "घर का रेडियो",
    cardEyebrow: "रविवार का पारिवारिक रेडियो",
    intro:
      "हफ़्ते भर की घर की ख़बरें, नब्बे सेकंड में। सबकी बताई बातों से लिखी गईं और भाव के साथ पढ़ी गईं। रविवार को ऑपरेटर इसे बड़ों को सुनाती है; बाक़ी सब यहाँ सुन सकते हैं।",
    sampleNote:
      "यह बुलेटिन इन पन्नों के काल्पनिक परिवार के लिए एक नमूना है, जिसे Sarvam के सबसे नए टेक्स्ट-टू-स्पीच मॉडल ने पढ़ा है।",
    tagsNote:
      "\"happy\" या \"whisper\" जैसे छोटे टैग आवाज़ के लिए निर्देश हैं। वे निभाए जाते हैं, पढ़े नहीं जाते।",
    play: "बुलेटिन चलाएँ",
    pause: "बुलेटिन रोकें",
    listenIn: "इस भाषा में सुनें",
  },
  elder: {
    greeting: (name) => `नमस्ते, ${name}`,
    press: "ऑपरेटर से बात कीजिए",
    pressHint: "एक बार दबाइए। आपकी बात आपके बच्चों तक आपकी ही आवाज़ में पहुँचेगी।",
    dialling: "जोड़ रही हूँ…",
    listening: "बोलिए, मैं सुन रही हूँ",
    listeningHint: "बात पूरी होने पर एक बार फिर दबाइए।",
    hangUp: "कॉल समाप्त कीजिए",
    safety: "ऑपरेटर कभी OTP, पिन नंबर या पैसे नहीं माँगती।",
    sending: "आपकी बात भेजी जा रही है…",
    sent: (name) => `आपकी बात रवाना हो गई। ${name} तक पहुँच जाएगी।`,
    micBlocked: "माइक बंद है। किसी से कहकर चालू करवा लीजिए।",
    notHeard: "आपकी आवाज़ सुनाई नहीं दी। दबाकर फिर से बोलिए।",
    failed: "बात नहीं पहुँच पाई। एक बार फिर कोशिश कीजिए।",
    replyTitle: "घर से जवाब आया है",
    replyListen: "सुनिए",
    replyHeard: "आपने सुन लिया",
  },
};
