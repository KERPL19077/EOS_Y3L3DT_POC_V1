PACKAGE: Y3_L2_DT_EOS_V4

EOS Level 2 Design Thinking Assessment Package

V4 is Y3_L2_DT_EOS_V2 (The Idea Wall) with a walkthrough on the intro page. Everything after the intro page is the same as V2.

The 18 questions, options, marked answers, option order, thinking levels, ILM names, rank points (4 / 6 / 10, total 120) and badge limits (Bronze 50%, Silver 70%, Gold 85%) are unchanged from Y3_L2_DT_EOS_V1.

Open index.html in a modern browser to run the offline assessment.


1. WHAT IS NEW: THE INTRO WALKTHROUGH

On the intro page, a short walkthrough film replaces the three idea bulbs. It sits on a small whiteboard ("How it works"), with a caption note under it and a player bar.

It has 6 parts, about 1 minute in all:

Intro      The Idea Wall: 18 questions, about 20 minutes, 1 practice question first
Read       the question on the whiteboard and the "Read the question first" note
Pick       a finger drags a sticky note to the answer board
Pin        it picks another note, then presses "Pin it"; the bulb gets its first ray
Light up   the bulb lights up ray by ray: Understand, Create, Test, with a break after each
Badge      Gold, Silver, Bronze and Explorer, then "Ready? Press Open the studio"

- The pictures are the real game screen, drawn by the game itself, so they always match it. No video file is needed.
- Each caption is read aloud by the browser's own voice (text to speech). Voices installed on the device are used first, so it works offline. The word being spoken is highlighted in the caption.
- Browsers only allow speech after a click, so the film starts with a big Play button ("Watch how it works").
- Player bar: Play / Pause, the 6 parts (click one to jump to it) and a voice button. With Sound: Off or the voice off, the captions still play, timed to their length.
- The film stops when the learner presses "Open the studio" (or "Continue") and pauses when Help opens. After the last part it offers "Watch again".
- If a device has no voice, the film plays with captions only.
- On short portrait screens (for example tablets held upright) the player gets narrower so the page does not scroll.


2. THE IDEA WALL (same as V2)

The learner works in a design studio. The question is on a whiteboard and the three answers are sticky notes on a cork strip.

Answer     drag a sticky note to the answer board, or tap it
Lock       press "Pin it"
Progress   an idea bulb: one ray lights up for every question
Breaks     the bulb glows brighter after each stage: Understand, then Create, then Test

The stages follow the ILMs: Understand = empathy and definition (questions 1-6), Create = ideas and prototypes (7-12), Test = testing and changing the world (13-18).


3. OTHER BEHAVIOUR (same as V2)

- A practice question comes first. It is not marked.
- Help plays a looping film of the real screen: choose, change, lock.
- Choose, change, then lock. Tapping an answer and keys 1-3 work on every question; tap again to undo. Enter on the keyboard continues.
- Read first: answers appear after 5 seconds (one line) or 8 seconds (longer). After 2 seconds the learner can press "I've read it".
- Breaks after questions 6 and 12. A page refresh in the same tab resumes at the saved question. End clears the saved answers. V4 saves under its own name, so it does not mix with V2.
- Layouts for widescreen, 4:3 and portrait screens.
- The letters in the question bank ("A.", "B)") are not shown, because the options are shuffled (in the same order as V1).
- Below 50% the badge is "Explorer" with its own picture. (V1 showed the Bronze picture.)


4. QUESTIONS TO REVIEW

- Question 13 (regression testing): the marked answer is "Before designing". Regression testing is done again after changes, so "After trial updates" looks like the right answer.
- Question 9 (many ideas, none meet the user's need): the marked answer "Connecting ideas" only works if it means connecting ideas to the user's need. None of the options says this clearly.
- Question 12 (testing only one detailed prototype): "It narrows focus to improving a single chosen idea" also describes the problem, not only the marked "It limits comparison of different possible solutions".
- Spelling in the bank, left as it is: "Refering" (question 8), "catergory" (question 15).


5. FILES

index.html            page structure
css/base.css          layout (same file as V2 and V3)
css/game.css          the look of this theme, plus the walkthrough player
js/bank.js            question bank and the words for the start and end pages (same as V2)
js/game.js            this theme: positions, drawings, words, sounds and the walkthrough script (GAME.walk)
js/app.js             assessment engine: the V2 engine plus the walkthrough player ("Intro walkthrough")
audio/, img/, fonts/  music and badges from V1, logo, Nunito (SIL Open Font License)

To change what the walkthrough says, edit the "say" lines of GAME.walk in js/game.js. The caption and the voice both use them.
