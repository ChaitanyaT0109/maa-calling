/**
 * A made-up family used to design and demo the screens.
 * Nobody here is real. The live app replaces this with the call pipeline.
 */
import type { FamilySnapshot, Member } from "../domain/types";

const you: Member = {
  id: "karthik",
  name: "Karthik",
  nativeName: "కార్తీక్",
  initial: "కా",
  relation: "You",
  role: "family",
  lang: "en-IN",
  place: "Hyderabad",
  tone: "ink",
};

const amma: Member = {
  id: "amma",
  name: "Amma",
  nativeName: "అమ్మ",
  initial: "అ",
  relation: "Mother",
  role: "elder",
  lang: "te-IN",
  place: "Guntur",
  tone: "kumkum",
};

const nanna: Member = {
  id: "nanna",
  name: "Nanna",
  nativeName: "నాన్న",
  initial: "నా",
  relation: "Father",
  role: "elder",
  lang: "te-IN",
  place: "Guntur",
  tone: "leaf",
};

const ammamma: Member = {
  id: "ammamma",
  name: "Ammamma",
  nativeName: "అమ్మమ్మ",
  initial: "మ్మ",
  relation: "Grandmother",
  role: "elder",
  lang: "te-IN",
  place: "Tenali",
  tone: "marigold",
};

export const family: FamilySnapshot = {
  you,
  members: [amma, nanna, ammamma],
  words: [
    {
      id: "w-amma-1",
      fromId: "amma",
      toId: "karthik",
      receivedLabel: "Today, 9:40 AM",
      postmark: { place: "GUNTUR", date: "25 DEC 2026" },
      durationSec: 42,
      original:
        "నాన్నా, బాగున్నావా? పరీక్షలు అయిపోయాయా? సంక్రాంతికి ఇంటికి వస్తున్నావా లేదా చెప్పు. నీకు ఇష్టమైన అరిసెలు చేస్తాను. ఆదివారం సాయంత్రం ఖాళీగా ఉంటే ఒకసారి ఫోన్ చెయ్యి.",
      translation:
        "Nanna, are you keeping well? Are your exams over? Tell me whether you are coming home for Sankranti. I will make the ariselu you like. If you are free on Sunday evening, call me once.",
      askAbout: [
        { text: "Whether you are coming home for Sankranti", from: "this message" },
        { text: "The ariselu she is planning to make", from: "this message" },
        { text: "Her knee, which was hurting two weeks ago", from: "earlier call" },
      ],
      bestTime: {
        label: "Sunday evening, 6:00",
        native: "ఆదివారం సాయంత్రం 6 గంటలకు",
      },
      urgency: { level: "normal", probability: 0.04 },
      mood: "Warm, a little wistful",
      heard: false,
      waveSeed: 7,
    },
    {
      id: "w-ammamma-1",
      fromId: "ammamma",
      toId: "karthik",
      receivedLabel: "Tuesday, 6:15 PM",
      postmark: { place: "TENALI", date: "22 DEC 2026" },
      durationSec: 31,
      original:
        "చిన్నా, నిన్ను చూసి చాలా రోజులైంది. మొన్న గుడికి వెళ్లినప్పుడు నీ పేరు మీద అర్చన చేయించాను. ఎప్పుడు వస్తావు?",
      translation:
        "Chinna, it has been many days since I saw you. When I went to the temple the other day, I had an archana done in your name. When will you come?",
      askAbout: [
        { text: "The archana she had done in your name", from: "this message" },
        { text: "When she would like you to visit", from: "this message" },
        { text: "The new neighbours she mentioned last month", from: "earlier call" },
      ],
      urgency: { level: "normal", probability: 0.06 },
      mood: "Missing you",
      heard: true,
      waveSeed: 19,
    },
    {
      id: "w-nanna-1",
      fromId: "nanna",
      toId: "karthik",
      receivedLabel: "Monday, 8:05 AM",
      postmark: { place: "GUNTUR", date: "21 DEC 2026" },
      durationSec: 14,
      original: "రేపు బ్యాంకు పని మీద హైదరాబాద్ వస్తున్నా. వీలైతే కలుద్దాం.",
      translation:
        "I am coming to Hyderabad tomorrow for some bank work. Let us meet if you can.",
      askAbout: [
        { text: "How the bank work went", from: "this message" },
        { text: "Whether he got home all right", from: "this message" },
        { text: "His plans after retiring in March", from: "earlier call" },
      ],
      urgency: { level: "normal", probability: 0.03 },
      mood: "Brief, practical",
      heard: true,
      waveSeed: 31,
    },
  ],
  bonds: [
    { memberId: "amma", lastSpokeLabel: "2 days ago", daysSince: 2, callsThisMonth: 6 },
    { memberId: "nanna", lastSpokeLabel: "4 days ago", daysSince: 4, callsThisMonth: 4 },
    { memberId: "ammamma", lastSpokeLabel: "19 days ago", daysSince: 19, callsThisMonth: 1 },
  ],
  booked: [
    {
      id: "b-1",
      withId: "amma",
      whenLabel: "Sunday, 6:00 PM",
      native: "ఆదివారం సాయంత్రం 6 గంటలకు",
      plan: "After Sunday tea, I call Amma.",
      status: "upcoming",
    },
    {
      id: "b-2",
      withId: "ammamma",
      whenLabel: "Saturday, 11:00 AM",
      native: "శనివారం ఉదయం 11 గంటలకు",
      plan: "After Saturday breakfast, I call Ammamma.",
      status: "upcoming",
    },
  ],
  bulletin: {
    id: "radio-52",
    weekLabel: "Week of 21 December",
    title: "This week at home",
    nativeTitle: "ఈ వారం ఇంటి వార్తలు",
    durationSec: 88,
    languages: ["te-IN", "en-IN"],
    lines: [
      {
        feeling: "happy",
        text: "నమస్కారం! ఇది మన ఇంటి రేడియో. ఈ వారం వార్తలు వినండి.",
        translation: "Namaskaram! This is our family radio. Here is the news of the week.",
      },
      {
        feeling: "happy",
        text: "కార్తీక్ పరీక్షలు బాగా రాశాడు. అమ్మ చాలా సంతోషంగా ఉంది.",
        translation: "Karthik wrote his exams well. Amma is very happy.",
      },
      {
        text: "నాన్న బ్యాంకు పని మీద హైదరాబాద్ వెళ్లి వచ్చారు.",
        translation: "Nanna went to Hyderabad for bank work and came back.",
      },
      {
        feeling: "whisper",
        text: "అమ్మమ్మ గుడిలో కార్తీక్ పేరు మీద అర్చన చేయించింది. అతనికి ఇంకా తెలియదు.",
        translation:
          "Ammamma had an archana done at the temple in Karthik's name. He does not know yet.",
      },
      {
        feeling: "happy",
        text: "సంక్రాంతికి అందరూ ఇంట్లోనే. అరిసెలు సిద్ధం!",
        translation: "Everyone will be home for Sankranti. The ariselu are ready!",
      },
    ],
  },
  week: { realCalls: 3, minutesTogether: 47, streakWeeks: 5 },
};

export function memberById(id: string): Member {
  if (id === family.you.id) return family.you;
  const member = family.members.find((m) => m.id === id);
  if (!member) throw new Error(`No family member with id "${id}"`);
  return member;
}

export const elders = family.members.filter((m) => m.role === "elder");
