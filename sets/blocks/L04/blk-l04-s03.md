<!-- STEP id="same-rings" -->
## The Same Rings, Read Four Ways

With the overlap settled at 18, every other count can be read off the <!-- CUE:focus.all -->picture. There are four formulas to know, and you already have the first. Each one names a part of the picture, so tap a formula to light what it counts.

<!-- STEP id="only-language" -->
## Only in the Language Ring

Take the overlap out of a ring, and <!-- CUE:focus.count-l -->what remains is the part of that ring alone.

$$n(L - M) = n(L) - n(L \cap M)$$

Here that gives $92 - 18 = 74$ volunteers who teach only a language.

<!-- STEP id="neither" -->
## Outside Both Rings

The <!-- CUE:focus.count-out -->people outside both rings are whoever the box holds after the rings are filled. You met this set in Lesson 3: $L' \cap M'$ is the same set as $(L \cup M)'$.

$$n(L' \cap M') = n(U) - n(L \cup M)$$

Here $120 - 120 = 0$, so the outside region is empty. Now turn on <!-- CUE:focus.switch -->the switch: 10 people ran the registration desk and taught nothing. Then $n(U) = 130$, the rings still hold 120, and the same subtraction gives 10.

<!-- STEP id="exactly-one" callout="result" -->
## In Exactly One Ring

The <!-- CUE:focus.count-l+count-m -->two single regions hold the people who teach one subject only. Add the ring counts, then take the overlap off twice.

$$n[(L - M) \cup (M - L)]$$
$$= n(L) + n(M) - 2\,n(L \cap M)$$

Here that is $92 + 46 - 2 \times 18 = 102$. **The 18 come off twice, because the ring counts hold them twice and the single regions do not hold them at all.**
