# The Sum Formula

<!-- STEP -->
## One step up

Because the totals add one row on top of the table, <!-- CUE:focus.sum-formula -->the sum has a formula of the same kind, with $C(n, 1), C(n, 2), \dots$ in place of $C(n - 1, 0), C(n - 1, 1), \dots$:

$$S_n = b \cdot C(n, 1) + a \cdot C(n, 2)$$

$$+ \, d \cdot C(n, 3) + d_1 \cdot C(n, 4) + \dots$$

<!-- STEP -->
## Check small cases

For $n = 1$: $S_1 = b$, the first term. For $n = 2$: $S_2 = 2b + a = b + (b + a)$, the first two terms. The formula works.
