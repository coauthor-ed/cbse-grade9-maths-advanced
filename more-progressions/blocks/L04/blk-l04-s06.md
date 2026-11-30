# A Formula from the Table

<!-- STEP -->
## Name the first numbers

Take the <!-- CUE:focus.firsts -->first number of each row of the table:

- $b$ = the first term (here 3),
- $a$ = the first of the first differences (here 1),
- $d$ = the first of the second differences (here 4).

These are new letters. Here $a$ is not the first term of a GP, and $d$ is not the common difference of an AP.

<!-- STEP -->
## Recall C(n, r)

$C(n, r) = \dfrac{n!}{r!\,(n - r)!}$ is the number of ways to choose $r$ objects out of $n$. For example, $C(4, 2) = 6$.

Also $C(n - 1, 0) = 1$, $C(n - 1, 1) = n - 1$ and $C(n - 1, 2) = \dfrac{(n - 1)(n - 2)}{2}$.

<!-- STEP -->
## The nth term

$$t_n = b \cdot C(n - 1, 0)$$

$$+ \, a \cdot C(n - 1, 1)$$

$$+ \, d \cdot C(n - 1, 2)$$

That is,

$$t_n = b + a(n - 1)$$

$$+ \, d \, \frac{(n - 1)(n - 2)}{2}$$
