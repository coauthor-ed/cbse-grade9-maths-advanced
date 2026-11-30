<!-- STEP id="one-box-two-routes" -->
## Rahul's Route: Outside Both Rings

Put numbers in place of students, so that every member can be checked. $U$ holds the numbers 1 to 9, ring $A$ holds $\{1, 2, 7\}$ and ring $B$ holds $\{1, 6, 8, 9\}$.

Rahul takes $A \cup B$ and keeps what is outside it, so $(A \cup B)' = \{3, 4, 5\}$.

<!-- STEP id="priyas-route" -->
## Shade $A'$, Then $B'$

Priya's route has two shadings. First shade $A'$, everything not in $A$: that is $\{3, 4, 5, 6, 8, 9\}$. Then shade $B'$, everything not in $B$: that is $\{2, 3, 4, 5, 7\}$.

<!-- STEP id="where-they-meet" -->
## Keep Where Both Shadings Meet

Priya needs numbers that are in $A'$ **and** in $B'$, so she keeps only the part where the two shadings meet. That gives $A' \cap B' = \{3, 4, 5\}$.

Now look at <!-- CUE:focus.right+left -->her shaded part and at Rahul's. Do they cover the same part of the box? <!-- CUE:focus.all -->Tap **Slide together** to check.

<!-- STEP id="the-rule-name" callout="result" -->
## The Rule Has a Name

The <!-- CUE:focus.left -->two shaded parts sit exactly on each other, so Rahul and Priya wrote the same list. This rule is called **De Morgan's law**, and there are two forms of it:

- $(A \cup B)' = A' \cap B'$
- $(A \cap B)' = A' \cup B'$

The first turns OR into AND. The second turns AND into OR, and we build that one next. Here we checked one example; Lesson 9 shows why the rule works for any two sets.
