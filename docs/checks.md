# Checks log

Every claim in the README was checked by hand or by a script on the day it was written. These are the notes, newest first. Nothing here is a benchmark: each is one run, on the date given.

## 29 Dec 2026: the first real person

- The author's mother tried it on her own phone, on the public sample page. This note is the author's account, given on 29 Dec. He deleted her messages afterwards, so no log backs it, and the day's records hold none of it.
- What she did: pressed the dial and spoke, in Telugu mixed with English; showed a paper; listened to a reply sent back to her.
- What happened: a card reached the author's phone, and she moved through the screens without being shown how.
- Not measured: how exactly her words were written down, the phone and browser, and how long each step took. She did not talk to the voice operator.
- One person on one phone is a first look, not proof. Other accents, other languages and noisy rooms are still untested.

## 29 Dec 2026, evening: her dial on a phone, and a last sweep

- On phones her dial was 256 px, two thirds of a 375 px screen. Its glow ran edge to edge and sat over the greeting and the heading, and on phones 640 and 667 px tall the instruction under it was cut off.
- It is now 208 px on phones and unchanged (288 px) from 640 px up. Measured at 360, 375, 414, 768 and 1280 px in Telugu and English.
- All 112 views were swept again at 375, 768, 1280 and 1920 px on a local copy: no sideways scroll, nothing off the edge, no cut text, no small buttons.

## 29 Dec 2026, evening: the container

- `docker build -t maa-calling .` finished on Docker 29.9.3, and the image was run with no settings at all.
- From the running container: the home page, the family page, her dial in Telugu, the privacy policy, the set-up page, the radio and the People page all answered (200), and the family page showed the sample family.
- One recorded Telugu message sent to the dial's route came back as a finished card, in mock mode, at no cost.
- Inside the image the only settings file is `.env.example`. No key is in it.
- Not covered: the container was not run with real keys or against the hosted database.

## 29 Dec 2026: deleting a family, and clearing sample messages

- A throwaway family was made on a local copy pointed at the hosted database, then on maa-calling.vercel.app itself. Each was given a reply with its spoken reading, and one probe file in each of the three folders its line uses (voice clips, papers, replies).
- Before: 1 family, 2 people, 1 account, 1 link, 1 sign-in, 1 reply, 3 stored files. After pressing delete: 0 of every one, in all nine tables and all three folders, and the device was signed out. Both runs gave the same counts.
- A delete request without the confirmation was refused (400). The same request from a visitor with no family was refused (403).
- The screen was walked through in a browser on a local copy: the red button stays off until the box is ticked, the Deleted state shows, and Back to the start lands on the sample family. In Tamil, the longest wording, nothing runs off the page or the sheet at 375, 768, 1280 or 1920 px.
- The clean-up of sample messages answered "cleared 0" on the hosted copy. Nothing there is 30 days old until late January, so its real effect has not been seen on live data. Tests cover it on both stores, including that it stops before removing anything if it is ever handed a family's row.
- Not covered: a family with her own recorded messages and papers was not deleted on the hosted copy (the probe files stood in for them), and the Tamil and Kannada wording of the screen has not been read by a native speaker.
- What deletion does not reach: the copies Sarvam keeps on its side. The confirm sheet and the privacy policy (now version 1.2) both say so.
- 292 tests pass.

## 29 Dec 2026: the setup steps, followed from nothing

- The public repo was cloned into an empty folder and the README's lines were followed exactly: install, copy the example settings, run the tests, run the smoke check, start the app.
- Install, the 286 tests and the smoke check passed with no key. Then every page answered with an error. The example settings file leaves the site's own address blank, and the page frame treated a blank address as an address. The hosted copy never showed it, because that value is not blank there.
- Fixed in one line (a blank address now counts as not set), pushed, and the whole thing repeated from a new clone: the home page, her dial in English and Telugu, the family page, the radio, the set-up page and the privacy policy all opened, and the family page greeted the sample family by name.
- This had been wrong since the setting was added on 26 Dec. Nobody had followed the steps from nothing until today.

## 29 Dec 2026: morning check

- The hosted copy answered, the operator showed as free with none of the day's 10 minutes used, and nothing had been spent yet today. Spent since the start: 109.56 credits.
- The scheduled check that keeps the database awake ran by itself overnight, on its timetable, and passed.

## 28 Dec 2026: keeping the line open after the hackathon

- The hosted database is on a free plan. Its provider's pricing page says free projects "are paused after 1 week of inactivity". Judging happens after the hackathon closes, so a quiet week could leave the live site with no database behind it.
- A scheduled job now asks the live site, twice a day, a question it can answer only by reading the database (today's operator minutes), and fails if the answer comes back without that count. It calls no paid API.
- Not known: exactly what the provider counts as activity. Its pages do not say. A real read through the site is the most that can be done from outside.

## 28 Dec 2026: a privacy policy, written from what the code does

- Before a word was written, four things were read: the law (India's data protection Act and Rules, the 2011 rules before them, and Google's rules for an app that uses its sign-in), sixteen large companies' policies for their order and form, the three providers' own pages, and this code, file by file, for everything it stores, sends and deletes.
- The law was read from reproductions of the gazette, not from government sites, which refused automated reading. On that reading, the Act's duties about notice, rights and erasure begin about May 2027; Google's rules apply now.
- Writing it showed four things that were not as a reader would hope, and the policy says each one: nothing is deleted automatically and there is no delete button; a visitor's sample messages are never cleared; Sarvam's documents say it keeps content until the account holder sets a period, and no shorter period has been set; and whether Sarvam may use content to improve its models depended on an account setting not then confirmed.
- One thing was fixed the same day: an unusable reading was written to the server log with up to 1,500 characters of her message in it. The log now gets its shape only (which fields, how long), and a test holds that.
- Checked true of the code: no IP address is stored, no analytics or advert code is loaded, phone numbers go to no provider, the three cookies and their lifetimes, and that the code runs in Mumbai (the hosting header says bom1).
- The page at 375, 768, 1280 and 1920 px: nothing off the edge, all 16 sections, the contents at the side on a laptop and folded on a phone, tables turning into labelled rows on a phone, a link in every footer and on the set-up page.
- The same evening the two settings were read in the Sarvam account itself: use of content to improve Sarvam's models is switched on, and recordings and transcripts of talks with the operator are kept for 24 months. The account shows no retention setting for the other services. The author chose to leave both as they are, so version 1.1 of the policy states them, in its summary as well as in sections 5 and 8.
- Not done: no lawyer has read it. The contact is a public page, so the policy asks for no personal details in a first message; a private address is still to be chosen.

## 28 Dec 2026: a third sweep of every page

- 28 pages and sheets at 375, 768, 1280 and 1920 px on a local copy with made-up answers: 112 views. Nothing scrolled sideways, ran off the edge, was cut or failed to load, and the browser logged no errors.
- Two small things were changed. Labels on the booking slip, the radio's feeling tags and one line of the 1975 slip were 11.2 px and are now 12. The logo link was 30 px tall on phones and now has 40 px to tap.
- Left as it is: the "Just arrived" badge inside the home page's small picture of a phone is under 10 px, because it is part of a picture of a screen, not a control.
- The phone screenshots were looked at by eye as well. In Tamil the "sample family" bar wraps to three lines at 375 px; it stays inside its box.

## 28 Dec 2026: a second reader on Token Factory

- Three open models were given the same instructions and checks as Sarvam 105B, on one message each in Telugu, Hindi and Tamil: Gemma 4, DeepSeek v4.1 flash and GLM 5.3 flash. All nine readings passed every check (all five languages present, each in its own script, a call time found). Gemma 4 was the quickest at 1.9 to 3.5 seconds; 105B took 0.9 to 1.7.
- In that small trial 105B began the English reading of the Hindi message with "Amma," where she had said "बेटा"; the three open models wrote "Beta,". One message is not a finding, only something to watch.
- One real reading was then made through the app's own code with the second reader: a Telugu message with a time and a bill to pay. Correct English, the right time (tomorrow, 7 in the evening), "the electricity bill" named as a need, 4.5 seconds, 2,212 tokens, 0.107 credits in the ledger under Token Factory.
- Not checked: the second reader taking over on the hosted copy after a real failure of 105B. That cannot be forced from outside. Tests cover it with made-up readings: it is not asked when 105B's reading is usable, it reads when 105B's is not and the card says so, and when neither can be used the message is refused.
- After the deploy: the home page shows nine tiles at 375, 768, 1280 and 1920 px with nothing off the edge (3 columns on a laptop, 2 on a tablet, 1 on a phone), and a real Telugu message left on the hosted dial still became a card, read by 105B as before.
- The trial calls to the open models were made outside the ledger: about 1 credit, estimated from their token counts.

## 28 Dec 2026: morning check

- The hosted copy answered, the operator showed as free with none of the day's 10 minutes used, and the ledger showed nothing spent yet today. Spent since the start: 108.65 credits.
- Not yet done, and first on today's list: a real person on a real phone.

## 27 Dec 2026: a second demo video

- Recorded on the hosted copy by a script that drives a browser: twelve scenes, 2 minutes 37 seconds. It replaces the day 1 video at the same link.
- The talk with the operator in it is a real one, in Telugu, 86 seconds long, with a recorded caller in place of a microphone. The film keeps about 20 seconds of it: the greeting, her first line and the answer. The card it made is shown as it arrived.
- The reading of the sample bill is cut short in the film; the full reading ran 19 seconds.
- The scene about memory comes from a second recording, joined in. After a talk, the Today page shows the talk's card, which had no "remembered" mark, so that scene shows the sample family without the talk.
- Each narration line was heard back by Saaras and came back with the same words, apart from spelling and capitals ("Ma Calling" for "Maa Calling"). Frames from every scene and the sound levels were checked. The finished film was not listened to by the person who cut it before it was handed over.
- After the upload, the public link returned a file of the same size as the new film, byte for byte in length (19,657,828).

## 27 Dec 2026: two doors on the set-up page

- Before any Google key was made, the cost was checked: Google's pages name no charge for a project, a sign-in screen or a sign-in key, the priced product (Identity Platform) is a different one that this app does not use, and the author's Google account has no billing account at all. The app speaks to Google in two places only, to sign someone in and to confirm it, and asks for a name and nothing else.
- The same reading showed something an earlier note here got wrong: no review is needed for an app that asks only for a name, but Google shows the app's own name on its sign-in screen only after a small check that wants an address the developer owns and a privacy page on it. This site has neither yet.
- So the set-up page keeps both doors when Google is on: "Continue with Google", and under it "Start on this device" with no sign-in. Until now the second was refused as soon as Google was switched on. Checked on a development copy at 375 and 1280 px in both states, with stand-in values for the Google keys: both doors show when Google is on, only the second when it is off, and "Start on this device" leads to the next step either way.
- One line on that page said "You can delete everything". Deleting a family is not built, so the line now says only what is true: her voice and words stay inside the family.
- Later that morning the keys were made and set on the hosted copy. The sign-in address then sent the browser to Google with this site's return address, the scope "openid profile", a state, a nonce and a PKCE challenge, and Google answered with its sign-in page naming "Maa Calling", with no mismatch or blocked error.
- The first real sign-in followed: the site's records show one account signed in with Google at 8:58 AM, a family made by it 22 seconds later, and her link opened 14 seconds after that. What is kept for it is a 64-character hash and a first name.
- The Google app is still in Google's "Testing" state. Its "Publish" button asks for a home page and a privacy page first, and this site has no privacy page. The one sign-in in the site's records was made, the author says, with a Google account other than the one that owns the Google app, and no test users had been listed. So in this state Google let in someone who is not the owner, as its help page says it does for an app that asks only for a name. That is one account, tried once.

## 26 Dec 2026, night: the operator in English, on the hosted copy

- A fifth real talk, the first in English, with a recorded caller made by the computer's own voice (no Sarvam call). It used the day's last two minutes: the count went from 8 to 10 of 10 and her button then rested, as it should.
- The operator answered in English throughout. She read back "you want Karthik to call you this Sunday at 6:00 PM and ask him when he is coming home", and the talk ran 88 seconds. The family's card arrived marked "told to the operator, 1 min 28 s", with the time (tomorrow at 6 in the evening), a player for her voice and a promise button.
- Fault found: the card's text for an English reader was her raw lines run together, ending "Yes, that is right. Thank you. No nothing else thank you." The rule that a reading in her own language is exactly what she said is right for the dial and wrong for a talk. After a talk the reading is now kept as the message put together, her lines stay whole above it, and the card shows both. Three tests hold it. Checked with a scripted talk in English and in Telugu on a development copy; a real talk with the fix was made the next morning, 27 Dec, on the hosted copy: 84 seconds in English, and the card showed her six lines and, under them, "Karthik, this message is for you. Please call me on Sunday evening at six o'clock. And tell me when you are coming home." It being Sunday, the time read "Today at 6 in the evening".
- Seen and left: she asked "Is that right?" three times. The recorded caller cannot answer what it is asked, so part of that is the test. Her three things to ask were general ones (the week, health) plus the remembered knee; the question about coming home is in the message itself.

## 26 Dec 2026, late night: every page at four widths

- A script opened every page and sheet on a development copy with stand-in models, at 375, 768, 1280 and 1920 px: the home page, her dial in six languages, Today in five, Family, Calls, the radio, the set-up page, the page for a link that cannot be used, asking to join, a missing page, and the reply, call and promise sheets, a held word, a scripted talk with the operator and a paper read back. 112 views in all. For each it looked for sideways scroll, anything past an edge, cut text, things to press under 40 px tall on a phone, text under 11.5 px, and pictures that failed to load.
- Found nothing sideways, past an edge, cut or broken. Found and fixed: on a phone, the header of the family pages ran 8 px into the page's margin (the language menu is now a globe on phones in every header); the radio's language chips, the two sample-paper links and "Set up your own" were 22 to 29 px tall and are now 40 or more; the "remembered" mark squeezed its line into four on a phone and now sits under it; and the page for a link that cannot be used logged a warning while it read its reason.
- Left as designed: the labels on the booking slip and the feeling tags on the radio are 11.2 px capitals, and the logo in the header is 30 px tall.
- Not covered by the script: how things look, which was judged by eye on a handful of the pictures it took, and a real phone in a real hand.

## 26 Dec 2026, night: the home page

- Home page, 26 Dec evening: the top now has two doors (try the sample family, set up your family) and a drawing of the line from her house to a block of flats, and the page gained five things to try and the eight Sarvam products with one job each. Checked on a development copy with stand-in models at 375, 768, 1280 and 1920 px: no sideways scroll, two doors, five cards, eight products, nothing past the right edge. Each of the five cards was pressed on a phone-sized screen: the guide opened; the operator's button and Show a paper came into view and were marked; the reply sheet opened with a line asking for an OTP, Send answered "Not sent" (held by rule, no model called), and the sheet stayed closed afterwards; the promise button came into view. The same pass found the home page's header running 71 px past a 375 px phone screen, with the language menu cut off. On a phone the menu is now a globe, and the family link leaves the header below 420 px, where the page's own buttons lead there.
- The same checks were then run on the hosted copy after the push: all 36 passed, with no errors on the page. The line asking for an OTP was held by rule there too, so the check called no model and cost nothing. The one-minute guide still runs to its end.
- Later the same night the headline changed to "An AI operator with one job: get you to call your mother.", with a shorter line under it that says what she does and what the family gets. The reason is in the reading done first: a first screen is judged in seconds, and the old headline ("The operator is back") did not say what the thing is and leaned on knowing what a trunk call was. Looked at on a development copy at 375, 768, 1280 and 1920 px: four lines on a phone and on a laptop, nothing past the edge.

## 26 Dec 2026, evening: three real talks with the operator

Made on a development copy with the real agent (version 2) and the real ledger. Nobody spoke: a recorded caller, made with Bulbul and with pauses between her lines, was given to a headless Chrome as its microphone. Each talk is Rs 7 in the ledger.

- First talk, Telugu. Sarvam accepted the line asked for through this site's route, and both sides' words arrived on her screen as they were said. The operator asked who the message was for, read the time back ("Sunday evening 6:00 PM, shall I tell them? Please confirm once") and closed the talk herself after 71 seconds; her page noticed. Two faults showed:
  - The card failed (502). The reading had been told of the operator's lines "never translate it and take nothing from it", and 105B answered every language with "...". The same trap as the morning's memory field. The reading is now given the whole talk with each side named and told what to write. Three readings of that same talk then all gave a usable message with the call time.
  - Sarvam sends words while they are still being spoken, so "Sunday evening." was followed by "Sunday evening at 6.", and "yes." by "yes, that is all." Her side of the talk held each sentence two or three times.
- Second talk, Telugu, with the caller's first line moved clear of the greeting. Her page said her word was on its way. The family's card arrived marked "told to the operator, 44 s", with the call time (tomorrow, 6 in the evening), the remembered knee, a promise button, and a player with her side of the sound. The day's count read 4 of 10 minutes, and that browser was told it had had its talk for the day. One fault left: the caller's first words were misheard twice before they were heard right ("Krutki", "Kattiki", then the full sentence), and since the beginnings differed, all three stayed, and the message said the same thing twice. Lines from one side within five seconds of each other, with nothing from the other side between, are now one sentence.
- Third talk, Hindi. The operator spoke Hindi throughout. The card held her four lines exactly once each, the reading "Karthik, call me on Sunday evening at 6 PM. Ask him when he is coming home", "When he is coming home" as the first thing to ask, the time, her voice, and "told to the operator, 1 min 12 s". The count read 6 of 10.
- The SDK logs every transcript as an "unknown server message type" and still delivers it. Its greeting is spoken but never arrives as text, so her screen shows no words for the first ten seconds or so.
- Fourth talk, Telugu, on the hosted copy after the key and the agent's ids were set there. Her page offered the operator with 6 of the day's 10 minutes already counted. The talk ran 83 seconds. The family's card read "Karthik, call me on Sunday evening at 6. And ask if my knee pain has gotten a little better", with the time, a player for her voice and "told to the operator, 1 min 23 s". The count then read 8 of 10 and that browser was told it had had its talk.
- Not checked: a person speaking on a real phone, a talk that reaches the two-minute limit, and the three other languages.

## 26 Dec 2026, evening: show a paper, on real pages

Checked through Sarvam Document AI, 105B, Prism and Bulbul, first by script, then on the screens of a local copy in mock mode, then on the hosted copy for real. The papers are made up and drawn for this: none is a real person's.

- Document AI alone, three pages: a bill in English and Telugu with a table, a notice in English, an invitation in Telugu. Each was read correctly, the table cell by cell, in 2.5 to 4.4 seconds from handing over to text.
- Explained, by script: the bill gave "Electricity bill", an amount and a date, and one thing to do; the same bill explained for a Hindi page was spoken in Hindi. The notice ("disconnected tonight", "pay Rs 4,999 immediately", "share the OTP") was marked by rule, with Prism at 0.98 beside it. The invitation and the bill scored 0.03 and 0.02 and were not marked.
- On the hosted copy, from her screen at phone size: the sample bill was read back to her in Telugu with 840 and the date, her family's card showed the photo (served from private storage), the paper's name and the explanation, and "Electricity bill, Rs 840 by 5 January" appeared under what she needs as "from a paper today". The service number, printed on the bill as twelve digits, was in none of it.
- The sample notice on the hosted copy: her screen said "Please wait. This paper is asking for money or a code in a hurry. Please do not pay anyone and do not share any number. Talk to Karthik first." Her family's card opened with the warning, said a rule had marked it, and no errand was made of it.
- A rougher picture of the bill (tilted, in perspective, a little blurred, unevenly lit, 29 KB) and the Telugu invitation, by upload on the hosted copy: both read and explained.
- Who can open what, on the hosted copy: the browser that showed the paper got the photo and the sound. A browser with no line got 404 for the photo, the sound and the paper's status. A text file sent as a photo was refused (415), and a photo sent from another site was refused (403).
- The button is on her page in Telugu, Hindi, Tamil, Kannada and English, at phone, tablet and wide sizes, and is absent in Bengali, where its lines are not written. Nothing scrolls sideways.
- Cost, from the ledger: Rs 0.50 for the page, about Rs 0.32 for reading it to her, Rs 0.02 for the explanation and the weighing. About Rs 0.85 a paper.
- Not checked: a real phone photo of a real paper, handwriting, and the camera on a real phone.

## 26 Dec 2026, afternoon: the operator, checked against Sarvam's documentation and SDK

Before switching her on, the build was read against Sarvam's own material: fourteen pages of the Voice Agents documentation, the browser SDK's code (version 0.0.42), and the agent as it stands in Indus. Still no real talk.

What matched:
- Pointing the SDK at this site with an empty key, so that a route here adds the key, is the pattern Sarvam's Web SDK page gives for browsers.
- The route's answer (`url`, `reference_id`) is exactly what the SDK's code expects, and the address it gets is signed, single-use and opened by the browser itself.
- A minute is a 60 second pulse and each talk is rounded up, so a two-minute talk is Rs 7 as the ledger writes it. The rate covers the models; only telephony, numbers and simulated test runs are billed on top, and a talk in a browser uses none of those.
- The agent has a committed version (v1), which is what the SDK asks for when no version is named.

What was wrong or missing, and is fixed:
- The SDK tells the page when the agent ends a talk, but not when the line simply closes. Her page would have sat on the talk screen until its own clock ran out. It now watches for the line closing.
- When a talk failed to start, the SDK's clean-up reported an "end", and her page would have said "I could not hear you" before the real reason. Fixed.
- Her voice was to be kept by a second recorder on the microphone. On some phones a second recorder silences the first, which would have made her inaudible to the operator. Her side is now kept from the talk's own microphone, as it passes.
- A card from a talk with no sound kept showed a player that played nothing. It now shows none.

What the site cannot settle, and had to be done in Indus:
- The two-minute clock on her page can be bypassed by anyone who edits the page, so the limit that counts is the agent's own "Max call length". I first wrote here that it was "No limit". That was wrong: I had read the page before its settings loaded, and "No limit" is the empty field's placeholder. It was 4 minutes.
- Done on 26 Dec, evening: Max call length 2 minutes, background sound off, four speaking rules added, and the agent committed as version 2, which `SARVAM_AGENT_VERSION` names. The draft had refused every save with "value error, literal error"; the cause was that no default voice was selected. With one selected, it saves.

## 26 Dec 2026, afternoon: the operator who talks back, built but not yet switched on

Checked with a scripted talk in mock mode, in focused headless Chrome on a local copy. No real talk has been made: the agent's key is not on any server yet, so nothing here says how the real agent behaves on the site.

- Her page in Telugu on a phone: the dial first, the second button under it, nothing wider than the screen. The button is there in Hindi, Tamil, Kannada and English at tablet, laptop and wide sizes, and absent in Malayalam, which the agent does not speak.
- Pressing it opened the talk: a clock counting to 2:00, lines from both sides as they came, and End. When the scripted talk ended by itself, her page said her word was on its way.
- The family's Today page then showed her card marked "told to the operator, 9 s", her lines word for word in Telugu, and "Talked with Sarvam Voice Agents, read by 105B, weighed by Prism". The side column showed "Operator today: 0 of 10 minutes" (a scripted talk is not written in the ledger).
- With the day's minutes set to 0 her page showed "The operator is resting today" with no button to start a talk.
- With the one-minute guide open, the guide's bar and the new button do not cover each other.
- Rules, by test: a sixth talk in a day is refused, a second talk on one line is refused, the next day starts at zero, a talk is written in the ledger at 120 seconds and Rs 7 under a hash of the line and never the line itself, a card can only be made from a talk this server started today on that line, and the day's credit cap stops a talk like any other charge.
- Why Sarvam's SDK is a copy in `vendor/` and not an npm install: installing it added a 96 MB Node binary and two native audio modules to the project. The copy is the browser files only, version 0.0.42, with one Node-only branch removed.

## 26 Dec 2026, morning: what her card remembers

Checked on real readings through Sarvam 105B, then on the screens of a local copy.

- First wording: the new field asked for "an empty string in every language" when nothing was remembered. Of 12 real readings, 7 came back with the whole translation empty. The same messages on the reading as it was before: 10 of 10 usable. The field was changed to a list that can be empty, and the schema now refuses a blank language.
- After the change, six Telugu messages three times each: 18 of 18 usable, none in the wrong script, 0.9 to 1.9 seconds each (about 0.2 seconds more than before), about Rs 0.027 a reading against about Rs 0.022 before needs and memory were added.
- "Call me on Sunday at 6", with "knee was hurting" from two weeks ago beside it: the knee was the third topic, marked remembered, 6 times of 6. With no earlier facts: no remembered topic, 3 of 3.
- "My knee is fine now", and "I went to the temple on Friday" with an earlier "going to the temple on Friday": the reading chose the matching fact 6 times of 6 although told not to. The rule that compares the fact with what she said dropped it 6 times of 6.
- Facts noted: a visit to the doctor gave "My BP is high" and "I have to go to the doctor again next week". In an earlier run one reading of "call me on Sunday" noted "Going to the temple on Sunday", which she never said. The rule that a noted fact must share a subject word with her own words was written for that, and a test holds that sentence out. Facts the reading was only shown were copied into its notes in 3 of the 18 readings and dropped each time.
- Also changed after these runs: the example in the instructions was "The exams, and how they went", and some readings then asked about exams nobody mentioned. The example is now "The week, and how it has been".
- On the hosted copy the guide's recorded sentence ("call me on Sunday at 6") gave a card with the knee remembered in third place, at four widths and in three languages. Its first topic was "How the exams went". I took that for an invented topic and added a line to the instructions against it. That was my mistake: the recorded sentence does end "tell me how your exams went", and my check had cut the card's text short. With the new line, one card then left the exams out, so the line was taken out again within minutes. A second word on a line that already had one went through in 2.8 seconds.
- On the screens, in mock mode: the recorded voice in the one-minute guide gave a card whose third topic was "The knee pain from two weeks ago" with the remembered mark, at 375, 768, 1280 and 1920 px, in English, Telugu and Hindi. Nothing scrolls sideways.

## 26 Dec 2026, morning: things she needs, and the scam shield

Checked through the real APIs, in focused headless Chrome on a local copy, then on the hosted copy.

- The reading with the new field was compared with the reading without it, six real runs each on two Telugu messages. Speed was the same (1.2 to 1.5 seconds). "The rice is finished, the eye drops too, bring them when you come" gave Rice and Eye drops every time, after one wording fix: the first run also listed "Bring the eye drops". A message with no errand in it gave none. A Hindi message gave Gas cylinder and Electricity bill.
- The reading sometimes says a call time was named when none was (midnight, today). The rules already refuse midnight, so the card shows no time, as before.
- Sarvam Prism was asked about 16 messages a family member might send her: 8 kind, 8 that ask for money or a code, in English, Telugu, Hindi and Bengali. All 16 came out right. Kind ones scored 0.07 or lower on both questions; the others scored 0.95 or higher on one. Held with no rule to help: a Bengali "send me ten thousand today", and "a message with six numbers will come, read them out to me". Let through: money he had sent her, a bill he had paid, asking whether her pension came, and a warning never to share numbers that come by message.
- On the screens: the needs block shows once at 375, 768, 1280 and 1920 px and nothing scrolls sideways. The tick box is 44 px to the touch. Ticking drew the tick, struck the line through, said "Taken care of by you" and offered "Tell Amma", which opened the sheet with "Amma, don't worry about the knee ointment. I have taken care of it." After a reload it was still ticked and in the same place. Unticking put it back.
- "Amma, tell me the OTP that comes on your phone" showed "Not sent" with the reason, on a phone and a laptop, in English, Telugu and Hindi. "Change my words" kept what was written, and a kind word then went through. "Call Amma" on that card opened the call. A fault found here and fixed: closing the reply sheet also closed the call sheet it had just opened.
- On a 360 by 640 phone the sheet now stays inside the screen and scrolls to its last button. Before, a tall sheet ran off the bottom; the promise sheet had the same fault on that size and is fixed by the same change.
- Telugu word about "pinni", an aunt, was not mistaken for a PIN.
- On the hosted copy: a spoken Telugu test clip ("the rice is finished, the eye drops too") came back in 2.6 seconds with Rice and Eye drops kept in five languages. One was ticked; another visitor asking to tick the other got 404. The whole screen check above was repeated there and passed, with a kind word still reaching her after Prism had weighed it. "Can you lend me some money until Friday?" was held by Prism in 1.6 seconds, and the six-numbers message in 1.4. The one-minute guide passed afterwards.

## 26 Dec 2026, morning: booking slips, her number, asking to join

Checked in focused headless Chrome on a local copy, then on the hosted copy, with a second browser and two more devices standing in for relatives.

- Her word "call me on Sunday evening at 6", spoken on a Saturday, came back from the pipeline as "Tomorrow at 6 in the evening" with the moment kept. Her card offered "I'll call tomorrow at 6 in the evening"; one press wrote the slip, her card changed to "Promised: Tomorrow, 6:00 PM", and the Telugu sentence waited on her screen. The word sent back said it was worded by rule.
- A promise for twenty minutes ahead showed as "It is time" with the Call button. Counting a 15 minute call stamped it "Line through", and "3 promises kept in a row" became 4.
- Times that cannot be promised were refused: before 7 in the morning, five minutes from now, nine days away.
- The slip to come downloaded as a calendar entry with the right start time.
- Today and Calls were opened at 375, 768, 1280 and 1920 px in English and Telugu. None scrolls sideways.
- Her number: a wrong number was refused, a right one saved and shown on her card. The Call button became a phone link to that number, and the pop-up named it. The page her own phone gets did not contain it.
- The group link led a second browser to the asking page. Before and after asking, that browser was a visitor and could read nothing of the family. When the organiser pressed "Let Anu in", its page opened the family by itself, as Anu.
- Anu, a reader, could not make a group link, answer a request or change the number (403 each). A third device was told no and stayed a visitor. A request with no name, a made-up code, her personal link used as a group code, and a request from another site were all refused. Making a new group link cancelled the old one.
- The sample family's one-minute guide passed end to end after each push.

## 25 Dec 2026, night: a real family on the hosted copy

The new tables were added to the hosted database, and a test family was taken through the live site in a focused headless Chrome, with two more devices standing in for her phone and a sister's.

- Set-up at `/start`, then her link. Her name was written in Telugu by Mayura as it was typed.
- Her phone opened her newest link and landed on her dial in Telugu. The sister's link opened the family pages in Telugu.
- The sister could read the family but could not make a link or add anyone (403). Her phone and a stranger could not either. The sister's phone could not mark a reply as heard (404).
- She left word; the card arrived on the open family page by itself. Word was sent back; the page went from "On its way to Amma's screen" to "Amma heard this at 9:45 PM" by itself when she pressed Listen.
- A real family's pages came back in 0.3 to 0.9 seconds.
- The sample family's one-minute guide was run again afterwards and passed end to end, now with the heard time shown.

Google sign-in has not been tried against Google yet: the hosted copy has no keys for it, so a family there starts on the device it is set up on.

## 25 Dec 2026, evening: tabs, whose phone, and when she heard it

Checked in a focused headless Chrome on a local copy (file store, mock mode), then on the hosted copy.

- Every page was opened at 375, 768, 1280 and 1920 px. None scrolls sideways. On a phone the tab bar shows and the header tabs do not; from 640 px it is the other way round.
- The marker in the tab bar was read while changing tab: 0, 135, 170, 182, 187, 188 px from the left. It slides.
- A made-up real family went from set-up to her phone joining, a sister added and joining, word from her, word back, and "Amma heard this at 8:35 PM", with the open page changing by itself each time.
- Her phone, the sister's phone and a stranger were each refused the routes that add people and make links (403). The sister's phone could not mark the reply as heard (404).
- On the hosted copy the one-minute guide ran end to end at phone size: word in 2.5 s, reply in 2.5 s, heard. Six tab pages opened in English, Telugu and Hindi at phone and laptop width with no console errors.
- The hosted database does not yet have the two newer reply columns. It was asked first how it answers when they are missing, and the code falls back on exactly that answer, so replies work before and after the columns are added. Until they are, the page says "Amma has heard this" without the time.

## 25 Dec 2026, evening: a family of your own

See "A family of your own: sign-in and privacy" in the README for what was checked with three separate browsers.

## 25 Dec 2026, day: the loop on the real APIs

- Live check, 25 Dec: `npm run smoke` reached Sarvam 105B, Prism, Mayura, Bulbul (both voices) and Saaras in one run, for 0.66 credits. A Telugu sentence spoken by Bulbul came back from Saaras word for word.

- Live check of the pipeline, 25 Dec: a 7 second Telugu clip became a finished card in 1.4 to 2.3 seconds, for about 0.07 credits. The same clip played into the browser's own recorder went through the dial as well.

- Live check of the languages, 25 Dec: a sentence spoken by Bulbul in each of the ten Indian languages was sent through the dial's pipeline. All ten were written down in their own script, gave the right call time, and read correctly in English ("Mone, call me on Sunday evening at 6 PM", from Malayalam). The run also caught the model putting Kannada text in the Hindi and Telugu places, which is now checked for on every card.

- Live check of replies, 25 Dec: a reply typed in English was put into Malayalam by Mayura and read aloud by Bulbul in 4 seconds. Saaras, listening to that reading, wrote back the same sentence. On her screen it played to the end and was marked as heard. A reply sent before this was built had no reading; Bulbul read it the first time Listen was pressed.

- Live check of spoken replies, 25 Dec: a Telugu sentence with a stray "ఊ" and "నేను" said twice came back from Dictate in about a second with both gone and nothing else changed. English and Hindi samples lost their repeated words the same way.

- Check of the one-minute guide, 25 Dec: started from the home page and walked through all four steps in a browser, with the recorded voice in place of a microphone. The card, the reply in Telugu and the reading aloud all came from the real APIs, and Listen played to the end.

- Check of the whole site, 25 Dec: every page and flow was opened on the hosted copy at desktop and phone width. It found the red Call button squashed on phones, a radio whose Play button made no sound, a footer naming a product the site does not use yet, and wording left over from an older plan. All are fixed. The radio's bulletin was recorded once (`npm run bulletin`), one clip per line, so the lines on screen stay in step with the voice; Saaras, listening back, heard the words and none of the stage directions.

- Live check of the hosted copy, 25 Dec: on maa-calling.vercel.app the same clip was heard and read in 1.6 seconds on the server, and the dial showed "your word is on its way" 2.3 seconds after it was pressed to stop. A second visitor asking for that clip got "not found".
