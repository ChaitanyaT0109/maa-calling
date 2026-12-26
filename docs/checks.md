# Checks log

Every claim in the README was checked by hand or by a script on the day it was written. These are the notes, newest first. Nothing here is a benchmark: each is one run, on the date given.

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
