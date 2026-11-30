<!-- STEP id="the-board" -->
## Every Operation Has a Rule

Each operation can be written as one sentence about a member $x$. The sentence asks about the <!-- CUE:focus.venn -->rings, and the four regions of the <!-- CUE:focus.table -->table give the only possible answers. <!-- CUE:focus.all -->Tap a region's name to see which row it is.

<!-- STEP id="rule-or" -->
## OR: In $A$ or In $B$

$$A \cup B = \{x : x \in A \text{ or } x \in B\}$$

A member is in the union when it is in at least one ring. So three regions read yes, and only the region outside both rings reads no.

<!-- STEP id="rule-and" -->
## AND: In $A$ and In $B$

$$A \cap B = \{x : x \in A \text{ and } x \in B\}$$

The member has to be in the two rings at once, so only the overlap reads yes.

<!-- STEP id="rule-prime" -->
## PRIME: In $U$ and Not in $A$

$$A' = \{x : x \in U \text{ and } x \not\in A\}$$

The complement needs the box as well as the ring. The two regions outside $A$ read yes.

<!-- STEP id="rule-minus" -->
## MINUS: In $A$ and Not in $B$

$$A - B = \{x : x \in A \text{ and } x \not\in B\}$$

Read the second half as one condition: the member is in $A$, and $B$ does not have it. Only the region inside $A$ and outside $B$ reads yes.

<!-- STEP id="same-sentence" -->
## The Same Sentence, Twice

Now write $A \cap B'$ as a sentence. A member must be in $A$, and it must be in $B'$, which means it is not in $B$:

$$A \cap B' = \{x : x \in A \text{ and } x \not\in B\}$$

This is the sentence $A - B$ already had.

<!-- STEP id="the-four-cases" callout="result" -->
## Check All Four Cases

A member answers <!-- CUE:focus.col-a+col-b -->"in $A$?" and "in $B$?" in only four ways, so there are only four rows to check. The <!-- CUE:focus.col-d+col-ai -->columns for $A - B$ and $A \cap B'$ agree in every row.

**So $A - B = A \cap B'$ for every $A$ and $B$. A picture shows one example, but the four rows cover every member of every set.**
