---
id: "abstraction-engine"
title: "Abstraction engine"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "abstraction-engine.flow.json"
tags: ["playbook", "privacy"]
confidence: "medium"
reviewed_by: ""
---

# Abstraction engine

Readable page generated from the Flow Builder file. Open the Flow tab to step through it, or load the JSON in Flow Builder.

Source: `abstraction-engine.flow.json`

## Abstraction engine

- **trigger**: When you’re too close to a real situation to see it clearly
- **decision**: Is anyone in danger right now?
- **end** (s2 / 0): Stop here and get real help first
- **step** (s2 / 1): Check the machine is offline. If a route out shows, refuse unless online running is allowed. Tell the person how to cut the internet.
- **step**: 1. Tell the background
- **step** (s5): Ask: Who has to decide, and what are they deciding?
- **step** (s5): Ask: What happened, from the start up to just before now?
- **step** (s5): Ask: Who is involved, and what does each of them want?
- **step** (s5): Ask: Which parts can you back up with a date, a message or a witness?
- **step** (s5): Ask: Who are the people, starting with whoever decides?
- **step** (s5): Ask: Which places, jobs and trade words would give it away, and what does each one mean in plain words?
- **step** (s5): Mark every line as seen, told or guessed
- **step**: 2. Move it to another universe
- **step** (s13): Ask: Fantasy or sci-fi? Name a world, or leave it to the engine.
- **step** (s13): Swap names for letters and giveaway words for plain ones, then reduce it to a bare skeleton
- **step** (s13): Ask: Does the skeleton have it right?
- **step** (s13): Give each person a new name and each thing a metaphor that works the same way
- **step** (s13): Ask: Does any metaphor feel wrong?
- **step** (s13): Tell the first part of the tale from the skeleton and the metaphors, never from the person’s own words
- **step** (s13): Strip the tale back to a skeleton and fix whatever the metaphor bent
- **step**: 3. First interview: fill the gaps
- **step** (s21): Write the 5 questions whose answers would change the story most
- **step** (s21): Ask: What are your answers to those 5 questions?
- **step**: 4. Second interview: hunt for the truth
- **step** (s24): Ask: How would the other side tell it, so fairly that they would sign it?
- **step** (s24): Ask: What have you left out, or hoped nobody would ask?
- **step** (s24): Ask: Which of your guesses are you treating as facts?
- **step** (s24): Ask: What would prove your version wrong?
- **step** (s24): Challenge the 3 weakest claims that matter most
- **step** (s24): Ask: What do you say to those 3 challenges?
- **step** (s24): Rebuild the skeleton from the corrected story, then retell the first part
- **step**: 5. Check it makes sense
- **step** (s32): Ask 3 short questions about the story, and don’t say which answers were right
- **decision** (s32): Did the answers match the story, up to 3 tries?
- **step** (s34 / 0): Ask: Can this story carry the next part, or does a piece of it feel off?
- **step** (s34 / 1): Rewrite the parts that were misread
- **goto** (s34 / 1): Go back to: Ask 3 short questions about the story
- **step**: 6. Bring it up to today
- **step** (s38): Ask: What happened next, right up to today?
- **step** (s38): Ask: What did you feel, and what were you thinking at the time?
- **step** (s38): Ask: How do you read it, and where do you think it’s headed?
- **step** (s38): Keep that prediction. It is shown again at the end.
- **step** (s38): Look for contradictions in dates, in what each person knew and when, and between what was said and done
- **decision** (s38): Are there contradictions left, up to 3 rounds?
- **step** (s44 / 0): Ask: Which version is right, and how do you know?
- **goto** (s44 / 0): Go back to: Look for contradictions
- **step** (s44 / 1): Rebuild the full skeleton and ask if it is right
- **step** (s38): Add metaphors for anything new, tell the whole tale, and check the logic held
- **step**: 7. The endings
- **step** (s49): Write the probable ending, the worst ending, and one best ending for each person, with chances adding up to 100
- **step**: 8. The model
- **step** (s51): Ask the local model for one JSON simulation of the tale, and retry up to 3 times if it is unusable
- **step** (s51): Fit the values on the earlier events, hold back about a quarter, and test once
- **decision** (s51): Did it clearly beat a coin, and were at least 5 events held back?
- **step** (s54 / 0): Keep the numbers, labelled unvalidated, as a hint only
- **step** (s54 / 1): If it failed or too few events were held back, say so and rely on the judgements
- **step**: 9. Questions for a lawyer
- **step** (s57): List questions for a real lawyer, and keep that list here
- **step**: 10. Scrub it
- **step** (s59): Write how much each thing matters, in the tale’s own words
- **step** (s59): Blur anything rare, and leave out side characters who don’t change the choice
- **step** (s59): Search the packet for names, numbers, dates, the person’s own phrases, and the placeholder ‘a certain thing’
- **decision** (s59): Are there leaks left, up to 5 rounds?
- **step** (s63 / 0): Reword each leak
- **goto** (s63 / 0): Go back to: Search the packet for leaks
- **step** (s63 / 1): Guess the real situation from the packet alone, and list words the person also used
- **decision** (s59): Would the person you’d least want reading it know it’s about them?
- **step** (s67 / 0): The person may edit, swap, blur, mark a word ordinary with ok: WORD or OK generic, judge it here, or stop
- **step** (s67 / 0): Keep it here and have the local model judge the scrubbed packet
- **step** (s67 / 1): Read every line, then type SEND to write outbound.txt. Sending stays blocked while any leak is listed.
- **step** (s67 / 1): Carry only that file to another device. Nothing is sent from this machine.
- **step** (s67 / 1): Paste it into a new chat with memory switched off, then bring the answer back
- **step** (s59): If the scrubbed tale is complete and leak-free, the person may type EXPORT to write a movie pack: Fountain, shot JSON, prompts, bible, cues, README
- **step**: 11. Answer the question
- **step** (s74): Ask: What will you do first, and by when? Ask this before the advice is turned back into real life.
- **step** (s74): Turn the advice back into real life: what A should do, how sure that is, and what would change it
- **step** (s74): If the session is opened again after the review days, ask what actually happened. Local only. No outside notifications.
- **decision** (s74): Wipe the session now, or later if the wipe reminder is due?
- **step** (s78 / 0): Wipe only after a clear yes
- **step** (s78 / 1): Keep the session
- **step**: If the saved session is damaged, keep the file, refuse to overwrite it, and let the person wipe or save a copy
- **end**: The session stays here until the person wipes it
