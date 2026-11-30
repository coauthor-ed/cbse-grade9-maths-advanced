<!-- STEP id="not-fourteen" -->
## Fourteen Extras Are Not Fourteen People

The tempting answer is 14. The ring totals add to $17 + 28 + 25 = 70$ while only 56 students hold a certificate, so 14 names are extra. That guess assumes every extra name belongs to a student with exactly two certificates.

It breaks on the 4 students in the middle, who were not counted twice. They were counted three times.

<!-- STEP id="middle-first" -->
## The Middle Region Comes First

Put the 4 students with all three certificates in the middle. Each is one student and each has 3 names in the 70, so that is $4 \times 3 = 12$ names for 4 students.

Each of them therefore gives 2 extra names, which accounts for $4 \times 2 = 8$ of the 14 extras. The students with exactly two certificates account for the other $14 - 8 = 6$.

<!-- STEP id="fill-the-rooms" -->
## Fill the Regions from the Middle Out

Each pair region now has its own dial, and each ring keeps what is left for its single region. Try the cases, then set the dials yourself until the eight regions hold 56.

Many settings work, and all of them have one thing in common: **the three pair regions always add to 6.** That is why the answer did not need the pair numbers.

<!-- STEP id="the-record" callout="result" -->
## The Fill, Written Down

$$n(A \cup B \cup C) = n(A) + n(B) + n(C)$$
$$- [n(A \cap B) + n(B \cap C) + n(C \cap A)]$$
$$+ n(A \cap B \cap C)$$

<!-- CUE:focus.all -->Tap the three parts of the formula and watch how often each region is counted. The bracket takes off the pair regions once, and it takes the middle off three times, so the last term puts the middle back.

Here the bracket holds $6 + 3 \times 4 = 18$, so $56 = 70 - 18 + 4$.
