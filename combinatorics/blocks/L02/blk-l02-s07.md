<!-- STEP -->
## Fill it left to right, like you always do

Build 3-digit even numbers from the digits 1, 2, 3, 4 and 6, with no digit repeated. Left to right feels natural: the hundreds slot has **5** choices, the tens slot **4**. Then the units slot stops you. An even number must end in 2, 4 or 6, and how many of those are left depends on which digits the first two slots used.
<!-- STEP -->
## The stuck chip

Try it on the builder and watch the units chip: it flickers between **3, 2 and 1** depending on your earlier picks. Fill 4 and 6 first and only the 2 is left; leave the even digits alone and all three remain. That makes the units slot the **fussy** one: its count depends on the other slots. There is no single number for the third chip, so the left-to-right product 5 × 4 × ? **cannot be finished**. This is a real dead end, not a mistake in your counting.
<!-- STEP -->
## Fill the fussy slot first

The fix is to fill the **fussiest slot first**. The units slot must be even, so it has **3** choices: 2, 4 or 6. Then the hundreds slot has **4** digits left and the tens slot **3**, and the count is 3 × 4 × 3 = **36 numbers**. Same digits, same rule — the only change is the order you fill the slots.
<!-- STEP -->
## Let repeats back in

With repetition allowed, the units slot still needs an even digit, so it keeps **3** choices. But nothing gets used up any more, so the other two slots keep **5** each: 3 × 5 × 5 = **75 numbers**. Notice that the units slot stayed fussy even with repeats: **a condition on one slot is always handled first, repeats or not.**
