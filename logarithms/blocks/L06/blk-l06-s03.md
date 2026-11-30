# The number in front climbs

In $2\log_2 3$, the 2 in front is a coefficient: a number that multiplies a term. The power rule, read from right to left, moves it up into a power: <!-- CUE:focus.climb --> $2\log_2 3=\log_2 3^2=\log_2 9$. It is not $\log_2 6$: two lots of the step of 3 is the step of $3\times3$, not of $2\times3$.

<!-- STEP -->
## Climb first, then join

Write $\log_2 6+\log_2 12-2\log_2 3$ as one log:

<!-- CUE:focus.line1 --> $\log_2 6+\log_2 12=\log_2 72$ (product rule)

<!-- CUE:focus.line2 --> $2\log_2 3=\log_2 9$ (power rule: the 2 climbs)

<!-- CUE:focus.line3 --> $\log_2 72-\log_2 9=\log_2 8$ (quotient rule)

<!-- CUE:focus.line4 --> $\log_2 8=3$ (because $2^3=8$)

<!-- STEP -->
## The wrong order

Subtracting before the 2 climbs gives <!-- CUE:focus.wrong --> $\log_2 72-\log_2 3=\log_2 24$, and one more $\log_2 3$ is still waiting to be taken away. An answer with a coefficient still in front is not finished.

**Move every coefficient up into a power first, then join the logs.**
