<!-- STEP id="build-the-left-side" -->
## Write the Left Side as a Sentence

In Lesson 3 you checked De Morgan's laws by shading. A shading shows one box of numbers, so we still need to know if the law holds for a box you never drew.

Take the first law, $(A \cup B)' = A' \cap B'$, and write its left side in words. A member $x$ is in $(A \cup B)'$ when $x$ is in $U$ and is not in $A$ or $B$.

<!-- STEP id="the-two-readings" -->
## Choose the Right Reading

"Not in $A$ or $B$" can be read in two ways. Read it as "not in $A$, or not in $B$", and a member of $A$ only passes, because it is outside $B$. Read it as "not in $A$ and not in $B$", and that member fails.

A member of $A$ only is in $A \cup B$, so it must fail. Only the second reading is right: $x \in (A \cup B)'$ means $x \not\in A$ and $x \not\in B$.

<!-- STEP id="the-four-rows" -->
## Check All Four Cases

That last sentence is also the rule for $A' \cap B'$, so one row of working fills both columns. The two columns agree in all four rows.

<!-- STEP id="why-four-rows-are-enough" callout="result" -->
## Why Four Rows Are Enough

The four rows are not four examples. Between two rings, a member answers "in $A$?" and "in $B$?" in only four ways, and every member of every set lands in one of them. So two expressions that agree in all four rows agree for every possible set.

**A claim checked in every possible case is proved, and it holds for a box you never drew.**
