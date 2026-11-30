<!-- STEP id="the-gate" -->
## Six Letters, One Gate

Take the six letters of BANANA in order: B, A, N, A, N, A. They queue up at a gate, and the gate asks one question about each letter: **is this letter already in the set?**

Nothing moves until you press the gate.

<!-- STEP id="first-pass" -->
## The First Three Go Through

B goes through and the set reads $\{B\}$. Then A arrives and it reads $\{B, A\}$. Then N arrives and it reads $\{B, A, N\}$.

The members of a set are called its **elements**, so B, A and N are three elements of this set.

<!-- STEP id="the-repeats" -->
## Repeats Add Nothing

Now the second A arrives. It is already in the set, so the gate turns it away, and the second N is turned away for the same reason. Writing a member twice adds nothing, so a set holds distinct elements only.

Two symbols mark membership. $A \in \{B, A, N\}$ reads "A belongs to the set", and $E \not\in \{B, A, N\}$ reads "E does not belong to it", because E is not one of the six letters.

<!-- STEP id="order" callout="result" -->
## The Gate Never Asks About Order

The gate asked only "in or not in", so it never looked at where a letter stood in the line. That is why $\{1, 2, 3\}$, $\{3, 2, 1\}$ and $\{1, 3, 2\}$ are all the same set.

For two sets $P$ and $Q$, we write $P = Q$ when they have the same elements, whatever order we wrote them in, and $P \neq Q$ when they do not.

**$\{B, A, N, A, N, A\}$ and $\{A, B, N\}$ are the same set, and it has 3 elements.**
