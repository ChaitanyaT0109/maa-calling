/**
 * A made-up family used to design and demo the screens.
 * Nobody here is real. The live app replaces this with the call pipeline.
 *
 * The elders speak Telugu. What they said is kept once, in Telugu; everything
 * a family member reads is given in each reading language. In the live app
 * those translations come from Mayura. The Tamil and Kannada lines here are
 * hand-written samples that a native speaker has not yet checked.
 */
import type { FamilySnapshot, Member } from "../domain/types";
import { bulletinVoice } from "./bulletinVoice";

const you: Member = {
  id: "karthik",
  name: {
    en: "Karthik",
    hi: "कार्तिक",
    te: "కార్తీక్",
    ta: "கார்த்திக்",
    kn: "ಕಾರ್ತಿಕ್",
  },
  initial: "కా",
  role: "family",
  gender: "male",
  lang: "en-IN",
  place: {
    en: "Hyderabad",
    hi: "हैदराबाद",
    te: "హైదరాబాద్",
    ta: "ஹைதராபாத்",
    kn: "ಹೈದರಾಬಾದ್",
  },
  tone: "ink",
};

const guntur = {
  en: "Guntur",
  hi: "गुंटूर",
  te: "గుంటూరు",
  ta: "குண்டூர்",
  kn: "ಗುಂಟೂರು",
};

const amma: Member = {
  id: "amma",
  name: { en: "Amma", hi: "अम्मा", te: "అమ్మ", ta: "அம்மா", kn: "ಅಮ್ಮ" },
  initial: "అ",
  role: "elder",
  lang: "te-IN",
  place: guntur,
  tone: "deep",
  kin: "mother",
};

const nanna: Member = {
  id: "nanna",
  name: { en: "Nanna", hi: "नान्ना", te: "నాన్న", ta: "நான்னா", kn: "ನಾನ್ನ" },
  initial: "నా",
  role: "elder",
  lang: "te-IN",
  place: guntur,
  tone: "leaf",
  kin: "father",
};

const ammamma: Member = {
  id: "ammamma",
  name: {
    en: "Ammamma",
    hi: "अम्मम्मा",
    te: "అమ్మమ్మ",
    ta: "அம்மம்மா",
    kn: "ಅಮ್ಮಮ್ಮ",
  },
  initial: "మ్మ",
  role: "elder",
  lang: "te-IN",
  place: {
    en: "Tenali",
    hi: "तेनाली",
    te: "తెనాలి",
    ta: "தெனாலி",
    kn: "ತೆನಾಲಿ",
  },
  tone: "marigold",
  kin: "grandmother",
};

const ammaSaid =
  "నాన్నా, బాగున్నావా? పరీక్షలు అయిపోయాయా? సంక్రాంతికి ఇంటికి వస్తున్నావా లేదా చెప్పు. నీకు ఇష్టమైన అరిసెలు చేస్తాను. ఆదివారం సాయంత్రం ఖాళీగా ఉంటే ఒకసారి ఫోన్ చెయ్యి.";

const ammammaSaid =
  "చిన్నా, నిన్ను చూసి చాలా రోజులైంది. మొన్న గుడికి వెళ్లినప్పుడు నీ పేరు మీద అర్చన చేయించాను. ఎప్పుడు వస్తావు?";

const nannaSaid = "రేపు బ్యాంకు పని మీద హైదరాబాద్ వస్తున్నా. వీలైతే కలుద్దాం.";

export const family: FamilySnapshot = {
  you,
  members: [amma, nanna, ammamma],
  words: [
    {
      id: "w-amma-1",
      fromId: "amma",
      toId: "karthik",
      received: {
        en: "Today, 9:40 AM",
        hi: "आज, सुबह 9:40",
        te: "ఈ రోజు, ఉదయం 9:40",
        ta: "இன்று, காலை 9:40",
        kn: "ಇಂದು, ಬೆಳಿಗ್ಗೆ 9:40",
      },
      postmark: { place: "GUNTUR", date: "25 DEC 2026" },
      durationSec: 42,
      original: ammaSaid,
      translation: {
        en: "Nanna, are you keeping well? Are your exams over? Tell me whether you are coming home for Sankranti. I will make the ariselu you like. If you are free on Sunday evening, call me once.",
        hi: "बेटा, ठीक हो? परीक्षाएँ ख़त्म हो गईं? संक्रांति पर घर आ रहे हो या नहीं, बताना। तुम्हारी पसंद के अरिसेलु बनाऊँगी। रविवार शाम को खाली हो तो एक बार फ़ोन करना।",
        te: ammaSaid,
        ta: "கண்ணா, நல்லா இருக்கியா? பரீட்சை முடிஞ்சுதா? சங்கராந்திக்கு வீட்டுக்கு வர்றியா இல்லையான்னு சொல்லு. உனக்குப் பிடிச்ச அரிசெலு செய்யறேன். ஞாயிற்றுக்கிழமை சாயங்காலம் நேரம் இருந்தா ஒரு தடவை ஃபோன் பண்ணு.",
        kn: "ಕಂದಾ, ಚೆನ್ನಾಗಿದ್ದೀಯಾ? ಪರೀಕ್ಷೆ ಮುಗೀತಾ? ಸಂಕ್ರಾಂತಿಗೆ ಮನೆಗೆ ಬರ್ತೀಯಾ ಇಲ್ವಾ ಹೇಳು. ನಿನಗೆ ಇಷ್ಟವಾದ ಅರಿಸೆಲು ಮಾಡ್ತೀನಿ. ಭಾನುವಾರ ಸಂಜೆ ಬಿಡುವಿದ್ರೆ ಒಂದ್ಸಲ ಫೋನ್ ಮಾಡು.",
      },
      askAbout: [
        {
          text: {
            en: "Whether you are coming home for Sankranti",
            hi: "संक्रांति पर घर आने की बात",
            te: "సంక్రాంతికి ఇంటికి వచ్చే విషయం",
            ta: "சங்கராந்திக்கு வீட்டுக்கு வரும் விஷயம்",
            kn: "ಸಂಕ್ರಾಂತಿಗೆ ಮನೆಗೆ ಬರುವ ವಿಷಯ",
          },
          from: "this message",
        },
        {
          text: {
            en: "The ariselu she is planning to make",
            hi: "आपके लिए बनने वाले अरिसेलु",
            te: "మీ కోసం చేయబోయే అరిసెలు",
            ta: "உங்களுக்காகச் செய்யப்போகும் அரிசெலு",
            kn: "ನಿಮಗಾಗಿ ಮಾಡಲಿರುವ ಅರಿಸೆಲು",
          },
          from: "this message",
        },
        {
          text: {
            en: "Her knee, which was hurting two weeks ago",
            hi: "दो हफ़्ते पहले का घुटने का दर्द",
            te: "రెండు వారాల క్రితం మోకాలి నొప్పి",
            ta: "இரண்டு வாரம் முன்பு இருந்த முழங்கால் வலி",
            kn: "ಎರಡು ವಾರದ ಹಿಂದಿನ ಮೊಣಕಾಲು ನೋವು",
          },
          from: "earlier call",
        },
      ],
      bestTime: {
        en: "Sunday evening, 6:00",
        hi: "रविवार शाम 6 बजे",
        te: "ఆదివారం సాయంత్రం 6 గంటలకు",
        ta: "ஞாயிறு மாலை 6 மணிக்கு",
        kn: "ಭಾನುವಾರ ಸಂಜೆ 6 ಗಂಟೆಗೆ",
      },
      urgency: { level: "normal", probability: 0.04 },
      mood: {
        en: "Warm, a little wistful",
        hi: "स्नेह भरा, थोड़ी याद लिए",
        te: "ఆప్యాయంగా, కాస్త బెంగగా",
        ta: "பாசமாக, கொஞ்சம் ஏக்கத்துடன்",
        kn: "ಪ್ರೀತಿಯಿಂದ, ಸ್ವಲ್ಪ ನೆನಪಿನಿಂದ",
      },
      heard: false,
      waveSeed: 7,
    },
    {
      id: "w-ammamma-1",
      fromId: "ammamma",
      toId: "karthik",
      received: {
        en: "Tuesday, 6:15 PM",
        hi: "मंगलवार, शाम 6:15",
        te: "మంగళవారం, సాయంత్రం 6:15",
        ta: "செவ்வாய், மாலை 6:15",
        kn: "ಮಂಗಳವಾರ, ಸಂಜೆ 6:15",
      },
      postmark: { place: "TENALI", date: "22 DEC 2026" },
      durationSec: 31,
      original: ammammaSaid,
      translation: {
        en: "Chinna, it has been many days since I saw you. When I went to the temple the other day, I had an archana done in your name. When will you come?",
        hi: "चिन्ना, तुम्हें देखे बहुत दिन हो गए। परसों मंदिर गई थी तो तुम्हारे नाम से अर्चना करवाई। कब आओगे?",
        te: ammammaSaid,
        ta: "சின்னா, உன்னைப் பார்த்து ரொம்ப நாளாச்சு. முந்தாநாள் கோயிலுக்குப் போனப்போ உன் பேர்ல அர்ச்சனை பண்ணினேன். எப்போ வருவே?",
        kn: "ಚಿನ್ನಾ, ನಿನ್ನ ನೋಡಿ ತುಂಬಾ ದಿನ ಆಯ್ತು. ಮೊನ್ನೆ ದೇವಸ್ಥಾನಕ್ಕೆ ಹೋದಾಗ ನಿನ್ನ ಹೆಸರಲ್ಲಿ ಅರ್ಚನೆ ಮಾಡಿಸಿದೆ. ಯಾವಾಗ ಬರ್ತೀಯಾ?",
      },
      askAbout: [
        {
          text: {
            en: "The archana she had done in your name",
            hi: "आपके नाम से करवाई गई अर्चना",
            te: "మీ పేరు మీద చేయించిన అర్చన",
            ta: "உங்கள் பெயரில் செய்த அர்ச்சனை",
            kn: "ನಿಮ್ಮ ಹೆಸರಲ್ಲಿ ಮಾಡಿಸಿದ ಅರ್ಚನೆ",
          },
          from: "this message",
        },
        {
          text: {
            en: "When she would like you to visit",
            hi: "आप कब मिलने आएँ",
            te: "మీరు ఎప్పుడు రావాలని కోరుకుంటున్నారో",
            ta: "நீங்கள் எப்போது வர வேண்டும் என்பது",
            kn: "ನೀವು ಯಾವಾಗ ಬರಬೇಕೆಂಬುದು",
          },
          from: "this message",
        },
        {
          text: {
            en: "The new neighbours she mentioned last month",
            hi: "पिछले महीने बताए गए नए पड़ोसी",
            te: "గత నెల చెప్పిన కొత్త పొరుగువారు",
            ta: "போன மாதம் சொன்ன புதிய அக்கம்பக்கத்தார்",
            kn: "ಹೋದ ತಿಂಗಳು ಹೇಳಿದ ಹೊಸ ನೆರೆಯವರು",
          },
          from: "earlier call",
        },
      ],
      urgency: { level: "normal", probability: 0.06 },
      mood: {
        en: "Missing you",
        hi: "आपको याद कर रही हैं",
        te: "మిమ్మల్ని తలచుకుంటున్నారు",
        ta: "உங்களை நினைத்துக்கொண்டிருக்கிறார்",
        kn: "ನಿಮ್ಮನ್ನು ನೆನೆಯುತ್ತಿದ್ದಾರೆ",
      },
      heard: true,
      waveSeed: 19,
    },
    {
      id: "w-nanna-1",
      fromId: "nanna",
      toId: "karthik",
      received: {
        en: "Monday, 8:05 AM",
        hi: "सोमवार, सुबह 8:05",
        te: "సోమవారం, ఉదయం 8:05",
        ta: "திங்கள், காலை 8:05",
        kn: "ಸೋಮವಾರ, ಬೆಳಿಗ್ಗೆ 8:05",
      },
      postmark: { place: "GUNTUR", date: "21 DEC 2026" },
      durationSec: 14,
      original: nannaSaid,
      translation: {
        en: "I am coming to Hyderabad tomorrow for some bank work. Let us meet if you can.",
        hi: "कल बैंक के काम से हैदराबाद आ रहा हूँ। हो सके तो मिलते हैं।",
        te: nannaSaid,
        ta: "நாளைக்கு பேங்க் வேலையா ஹைதராபாத் வர்றேன். முடிஞ்சா பார்க்கலாம்.",
        kn: "ನಾಳೆ ಬ್ಯಾಂಕ್ ಕೆಲಸಕ್ಕೆ ಹೈದರಾಬಾದ್‌ಗೆ ಬರ್ತಿದ್ದೀನಿ. ಆದ್ರೆ ಸಿಗೋಣ.",
      },
      askAbout: [
        {
          text: {
            en: "How the bank work went",
            hi: "बैंक का काम कैसा रहा",
            te: "బ్యాంకు పని ఎలా జరిగింది",
            ta: "பேங்க் வேலை எப்படி முடிந்தது",
            kn: "ಬ್ಯಾಂಕ್ ಕೆಲಸ ಹೇಗಾಯಿತು",
          },
          from: "this message",
        },
        {
          text: {
            en: "Whether he got home all right",
            hi: "घर ठीक से पहुँचे या नहीं",
            te: "ఇంటికి క్షేమంగా చేరారా",
            ta: "வீட்டுக்கு நல்லபடியாகப் போய்ச் சேர்ந்தாரா",
            kn: "ಮನೆಗೆ ಕ್ಷೇಮವಾಗಿ ತಲುಪಿದರಾ",
          },
          from: "this message",
        },
        {
          text: {
            en: "His plans after retiring in March",
            hi: "मार्च में रिटायर होने के बाद की योजना",
            te: "మార్చిలో రిటైర్ అయ్యాక ఏం చేయాలనుకుంటున్నారు",
            ta: "மார்ச்சில் ஓய்வு பெற்ற பிறகான திட்டம்",
            kn: "ಮಾರ್ಚ್‌ನಲ್ಲಿ ನಿವೃತ್ತಿಯಾದ ಮೇಲಿನ ಯೋಜನೆ",
          },
          from: "earlier call",
        },
      ],
      urgency: { level: "normal", probability: 0.03 },
      mood: {
        en: "Brief, practical",
        hi: "छोटा, काम की बात",
        te: "క్లుప్తంగా, పని మాట",
        ta: "சுருக்கமாக, வேலை விஷயம்",
        kn: "ಚಿಕ್ಕದಾಗಿ, ಕೆಲಸದ ಮಾತು",
      },
      heard: true,
      waveSeed: 31,
    },
  ],
  bonds: [
    { memberId: "amma", daysSince: 2, callsThisMonth: 6 },
    { memberId: "nanna", daysSince: 4, callsThisMonth: 4 },
    { memberId: "ammamma", daysSince: 19, callsThisMonth: 1 },
  ],
  booked: [
    {
      id: "b-1",
      withId: "amma",
      when: {
        en: "Sunday, 6:00 PM",
        hi: "रविवार, शाम 6 बजे",
        te: "ఆదివారం, సాయంత్రం 6 గంటలకు",
        ta: "ஞாயிறு, மாலை 6 மணிக்கு",
        kn: "ಭಾನುವಾರ, ಸಂಜೆ 6 ಗಂಟೆಗೆ",
      },
      plan: {
        en: "After Sunday tea, I call Amma.",
        hi: "रविवार की चाय के बाद, अम्मा को कॉल करूँगा।",
        te: "ఆదివారం టీ తాగాక, అమ్మకి ఫోన్ చేస్తాను.",
        ta: "ஞாயிறு டீ குடித்ததும், அம்மாவுக்கு ஃபோன் செய்வேன்.",
        kn: "ಭಾನುವಾರ ಟೀ ಆದ ಮೇಲೆ, ಅಮ್ಮನಿಗೆ ಕರೆ ಮಾಡುತ್ತೇನೆ.",
      },
      status: "upcoming",
    },
    {
      id: "b-2",
      withId: "ammamma",
      when: {
        en: "Saturday, 11:00 AM",
        hi: "शनिवार, सुबह 11 बजे",
        te: "శనివారం, ఉదయం 11 గంటలకు",
        ta: "சனி, காலை 11 மணிக்கு",
        kn: "ಶನಿವಾರ, ಬೆಳಿಗ್ಗೆ 11 ಗಂಟೆಗೆ",
      },
      plan: {
        en: "After Saturday breakfast, I call Ammamma.",
        hi: "शनिवार के नाश्ते के बाद, अम्मम्मा को कॉल करूँगा।",
        te: "శనివారం టిఫిన్ అయ్యాక, అమ్మమ్మకి ఫోన్ చేస్తాను.",
        ta: "சனிக்கிழமை காலை உணவுக்குப் பிறகு, அம்மம்மாவுக்கு ஃபோன் செய்வேன்.",
        kn: "ಶನಿವಾರ ತಿಂಡಿ ಆದ ಮೇಲೆ, ಅಮ್ಮಮ್ಮನಿಗೆ ಕರೆ ಮಾಡುತ್ತೇನೆ.",
      },
      status: "upcoming",
    },
  ],
  bulletin: {
    id: "radio-52",
    voice: bulletinVoice,
    week: {
      en: "Week of 21 December",
      hi: "21 दिसंबर का हफ़्ता",
      te: "డిసెంబర్ 21 వారం",
      ta: "டிசம்பர் 21 வாரம்",
      kn: "ಡಿಸೆಂಬರ್ 21ರ ವಾರ",
    },
    title: {
      en: "This week at home",
      hi: "इस हफ़्ते घर की ख़बरें",
      te: "ఈ వారం ఇంటి వార్తలు",
      ta: "இந்த வாரம் வீட்டுச் செய்திகள்",
      kn: "ಈ ವಾರದ ಮನೆ ಸುದ್ದಿ",
    },
    durationSec: 88,
    lines: [
      {
        feeling: "happy",
        text: {
          en: "Namaskaram! This is our family radio. Here is the news of the week.",
          hi: "नमस्ते! यह है हमारे घर का रेडियो। सुनिए इस हफ़्ते की ख़बरें।",
          te: "నమస్కారం! ఇది మన ఇంటి రేడియో. ఈ వారం వార్తలు వినండి.",
          ta: "வணக்கம்! இது நம் வீட்டு ரேடியோ. இந்த வாரச் செய்திகளைக் கேளுங்கள்.",
          kn: "ನಮಸ್ಕಾರ! ಇದು ನಮ್ಮ ಮನೆಯ ರೇಡಿಯೋ. ಈ ವಾರದ ಸುದ್ದಿ ಕೇಳಿ.",
        },
      },
      {
        feeling: "happy",
        text: {
          en: "Karthik wrote his exams well. Amma is very happy.",
          hi: "कार्तिक की परीक्षाएँ अच्छी गईं। अम्मा बहुत ख़ुश हैं।",
          te: "కార్తీక్ పరీక్షలు బాగా రాశాడు. అమ్మ చాలా సంతోషంగా ఉంది.",
          ta: "கார்த்திக் தேர்வுகளை நன்றாக எழுதினான். அம்மா ரொம்ப சந்தோஷமாக இருக்கிறார்.",
          kn: "ಕಾರ್ತಿಕ್ ಪರೀಕ್ಷೆ ಚೆನ್ನಾಗಿ ಬರೆದ. ಅಮ್ಮ ತುಂಬಾ ಖುಷಿಯಾಗಿದ್ದಾರೆ.",
        },
      },
      {
        text: {
          en: "Nanna went to Hyderabad for bank work and came back.",
          hi: "नान्ना बैंक के काम से हैदराबाद जाकर लौट आए।",
          te: "నాన్న బ్యాంకు పని మీద హైదరాబాద్ వెళ్లి వచ్చారు.",
          ta: "நான்னா பேங்க் வேலையாக ஹைதராபாத் போய் வந்தார்.",
          kn: "ನಾನ್ನ ಬ್ಯಾಂಕ್ ಕೆಲಸಕ್ಕೆ ಹೈದರಾಬಾದ್‌ಗೆ ಹೋಗಿ ಬಂದರು.",
        },
      },
      {
        feeling: "whisper",
        text: {
          en: "Ammamma had an archana done at the temple in Karthik's name. He does not know yet.",
          hi: "अम्मम्मा ने मंदिर में कार्तिक के नाम से अर्चना करवाई। उसे अभी पता नहीं है।",
          te: "అమ్మమ్మ గుడిలో కార్తీక్ పేరు మీద అర్చన చేయించింది. అతనికి ఇంకా తెలియదు.",
          ta: "அம்மம்மா கோயிலில் கார்த்திக் பெயரில் அர்ச்சனை செய்தார். அவனுக்கு இன்னும் தெரியாது.",
          kn: "ಅಮ್ಮಮ್ಮ ದೇವಸ್ಥಾನದಲ್ಲಿ ಕಾರ್ತಿಕ್ ಹೆಸರಲ್ಲಿ ಅರ್ಚನೆ ಮಾಡಿಸಿದರು. ಅವನಿಗೆ ಇನ್ನೂ ಗೊತ್ತಿಲ್ಲ.",
        },
      },
      {
        feeling: "happy",
        text: {
          en: "Everyone will be home for Sankranti. The ariselu are ready!",
          hi: "संक्रांति पर सब घर पर होंगे। अरिसेलु तैयार हैं!",
          te: "సంక్రాంతికి అందరూ ఇంట్లోనే. అరిసెలు సిద్ధం!",
          ta: "சங்கராந்திக்கு எல்லோரும் வீட்டில்தான். அரிசெலு தயார்!",
          kn: "ಸಂಕ್ರಾಂತಿಗೆ ಎಲ್ಲರೂ ಮನೆಯಲ್ಲೇ. ಅರಿಸೆಲು ಸಿದ್ಧ!",
        },
      },
    ],
  },
  week: { realCalls: 3, minutesTogether: 47, streakWeeks: 5 },
  calls: [],
  replies: [],
  // These agree with the week above (three calls, 47 minutes) and with each bond's "days since".
  pastCalls: [
    { id: "c-sample-1", withId: "amma", minutes: 15, daysAgo: 2, time: "20:10" },
    { id: "c-sample-2", withId: "nanna", minutes: 20, daysAgo: 4, time: "21:02" },
    { id: "c-sample-3", withId: "amma", minutes: 12, daysAgo: 6, time: "19:45" },
    { id: "c-sample-4", withId: "ammamma", minutes: 25, daysAgo: 19, time: "11:30" },
  ],
  slips: [],
  keptInARow: 0,
  // One still to come, three that the calls above kept, and one that was missed.
  // The one to come is to Nanna, so that Amma's card still offers a visitor the promise.
  pastPromises: [
    { id: "p-sample-1", byId: "karthik", toId: "nanna", daysFromNow: 1, time: "20:30" },
    { id: "p-sample-2", byId: "karthik", toId: "amma", daysFromNow: -2, time: "20:00" },
    { id: "p-sample-3", byId: "karthik", toId: "nanna", daysFromNow: -4, time: "21:00" },
    { id: "p-sample-4", byId: "karthik", toId: "amma", daysFromNow: -6, time: "19:30" },
    { id: "p-sample-5", byId: "karthik", toId: "ammamma", daysFromNow: -9, time: "11:00" },
  ],
  needs: [],
  // What the sample family's elders said in earlier weeks. A visitor's new
  // word is read with these beside it, so its card can remember one.
  pastFacts: [
    { fromId: "amma", text: "Her knee was hurting", daysAgo: 14 },
    { fromId: "nanna", text: "He retires from work in March", daysAgo: 9 },
    { fromId: "ammamma", text: "New neighbours moved in next door", daysAgo: 26 },
  ],
  // Two things the sample family's elders have mentioned, for a visitor to tick.
  pastNeeds: [
    {
      id: "n-sample-1",
      fromId: "amma",
      daysAgo: 1,
      text: {
        en: "Knee ointment",
        hi: "घुटने का मरहम",
        te: "మోకాలి నొప్పికి మందు",
        ta: "முழங்கால் வலிக்கு மருந்து",
        kn: "ಮೊಣಕಾಲು ನೋವಿಗೆ ಮುಲಾಮು",
      },
    },
    {
      id: "n-sample-2",
      fromId: "ammamma",
      daysAgo: 3,
      text: {
        en: "New reading glasses",
        hi: "पढ़ने का नया चश्मा",
        te: "చదవడానికి కొత్త కళ్ళద్దాలు",
        ta: "படிப்பதற்குப் புதிய கண்ணாடி",
        kn: "ಓದಲು ಹೊಸ ಕನ್ನಡಕ",
      },
    },
  ],
};

export function memberById(id: string): Member {
  if (id === family.you.id) return family.you;
  const member = family.members.find((m) => m.id === id);
  if (!member) throw new Error(`No family member with id "${id}"`);
  return member;
}

export const elders = family.members.filter((m) => m.role === "elder");
