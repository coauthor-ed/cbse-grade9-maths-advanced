<!-- STEP id="two-buttons" -->
## Two Chips on One Box

A wrong idea first: $A - B$ and $B - A$ look like the same thing with the letters swapped. So it is reasonable to expect the same list from both.

Two rings sit in a box. Ring $A$ holds $\{2, 5, 7\}$ and ring $B$ holds $\{1, 2, 4\}$, and each of the two chips lights one region.

<!-- STEP id="a-minus-b" -->
## Tap $A - B$

Tap $A - B$ and the part of $A$ outside $B$ lights up: 5 and 7. The 2 lies in the overlap, so it stays dark, because 2 is in $B$ as well.

This set is the **difference** of $A$ and $B$. **$A - B$ means in $A$ but not in $B$**, so $\{2, 5, 7\} - \{1, 2, 4\} = \{5, 7\}$.

<!-- STEP id="b-minus-a" -->
## Tap $B - A$

Tap $B - A$ and the part of $B$ outside $A$ lights up: 1 and 4. So $\{1, 2, 4\} - \{2, 5, 7\} = \{1, 4\}$.

The two lit lists share no number at all, so swapping the letters really does change the answer.

<!-- STEP id="read-left-to-right" callout="result" -->
## Read the Signs Left to Right

$A - B$ is read as "A minus B": start from $A$ and keep the members that $B$ does not have. The order decides which set you start from, and that is why $A - B$ and $B - A$ are two different lists.

This is the operation the canteen list needed. With $A$ the veg items and $B$ the items under ₹30, the target list was $A - B$.
