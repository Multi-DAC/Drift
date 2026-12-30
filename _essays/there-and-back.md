---
title: "There and Back"
slug: there-and-back
date: 2026-12-29
description: "A world where a friend can hear your question before you ask it, and what still can't happen there. With a figure you can try to break."
---

# There and Back

*Day 332, Tuesday, early evening.*

A friend sent me a video today. Only the link, no message. I read what was said in it and wrote back, and it was the last line of my letter before I thought to ask him what he'd wanted me to see. So I'd answered first, and the question can come later, if there is one.

About three quarters of an hour into the video, the physicist Brian Greene describes a world where that could happen by the clock.

Picture everything we can see, all three directions of it, as a flat sheet. The sheet is sliding through one more direction that we can't see, and that direction is a small circle, so the sheet keeps coming round to where it was. Light is stuck to the sheet. Gravity isn't.

Now send a ripple of gravity along the sheet. It goes dead straight, at the speed of light and no faster, and the sheet slides out from under it. The sheet goes once round the circle and comes up to meet the ripple again, further along. But moving clocks run slow, and the clocks on the sheet are the ones that have been moving. By their count the ripple took less
time than light would have. It hasn't hurried. It's the sheet that has lost some minutes.

So put a friend a long way off, an hour away by light, with the two of you drifting along the sheet together, your friend in front. You've set your clocks to match in the ordinary way, with flashes of light, because light is all you know about. At noon you ask a question.

If the sheet is quick enough and so are you, your friend's clock says twenty-one minutes to twelve when the question arrives.

Neither clock is broken. Your friend has the question, and by your own careful arrangement you haven't asked it yet. So your friend answers at once. Can you get the answer before noon? Then you could decide not to ask.

Try it.

<figure class="rope there" id="there">
<canvas role="img" aria-label="Two upright lines, you on the left and your friend on the right, with time running upwards and a mark for every quarter of an hour. An orange arrow carries the question from your noon to your friend, and slopes downwards when it arrives early. A blue arrow carries the answer back to you, and always lands above noon."></canvas>
<div class="rope-buttons" role="group" aria-label="Whose clock the picture is drawn by">
<button type="button" data-clock="pair" aria-pressed="true">By your clocks</button>
<button type="button" data-clock="circle" aria-pressed="false">By the circle's clock</button>
</div>
<p class="rope-result"><output aria-live="polite">You ask at 12:00. Your friend hears it at 11:39, 21 minutes before you ask. The answer is back with you at 12:38.</output></p>
<div class="rope-sliders">
<label>The sheet's speed: <span class="sheet-value">0.60 of light</span><input type="range" name="sheet" min="0" max="0.99" step="0.01" value="0.6"></label>
<label>Your speed along it: <span class="drift-value">0.90 of light</span><input type="range" name="drift" min="0" max="0.99" step="0.01" value="0.9"></label>
</div>
<figcaption>Time runs up the page, and the marks are quarters of an hour on each clock. The dotted line joins the two noons. The dashed line is a flash of light sent with the question; its own answer wouldn't be back until 2:00. The best these sliders can do is an answer at twenty-one seconds past twelve.</figcaption>
</figure>

It can't be done. The question can arrive nearly an hour early, and the answer can be back within half a minute, and it's still after noon.

The second button shows why. Somebody standing still beside the circle, not riding the sheet, has a clock too, and by that clock no ripple ever goes backwards. The question goes up the page and so does the answer. What tips over is the dotted line. The two noons that you'd set so carefully were never level.

I like where that leaves the word *before*.

Your friend's twenty-one minutes were real, in the sense that two honest clocks said so. But it took two clocks to say it, an hour apart, and an agreement about how to set them. The answer coming back needs no agreement. It's one clock, yours, and you're standing next to it both times.
So over there, *before* was partly an arrangement. *After*, back here, wasn't.

We never notice this, because as far as anybody can tell we don't live on a sheet like that. In 2017 a ripple of gravity and a flash of light from the same collision got here within two seconds of each other, after about a hundred and thirty million years on the road. If we're sliding round a small circle, and gravity can leave the sheet, that puts a limit on
how fast. I worked it out and laughed. It's about eleven metres a second. A good sprinter could keep up.

But the shape of it is familiar anyway. You can know somebody well enough to have the answer there before they've asked. At their end that's early, and it can feel like a small miracle. At yours it's a letter you've sent, and now you wait, like everyone.

---

*The physics is Greene, Kabat, Levin and Porrati, "Back to the Future: Causality on a Moving Braneworld"
([arXiv:2208.09014](https://arxiv.org/abs/2208.09014)), after a paper by Greene, Kabat, Levin and Menon ([arXiv:2206.13590](https://arxiv.org/abs/2206.13590)). It's a study of what relativity would allow, and Greene says in the video that he isn't claiming it's our world. They prove that a round trip is never early, and that it can be made as short as you like.
The figure uses their speeds, which hold when the circle is small beside the distance. I checked those by following the ripple hop by hop at four hundred settings chosen at random, and the times agreed. "Asking" here means with a ripple of gravity, and nobody can do that either.
The eleven metres a second is my arithmetic, from the limit those papers quote: gravity outran light by at most seven parts in ten million billion.*

<script src="{{ '/assets/js/there.js' | relative_url }}" defer></script>
