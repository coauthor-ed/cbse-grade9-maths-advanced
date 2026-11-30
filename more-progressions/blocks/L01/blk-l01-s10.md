# Repeated Digits

<!-- STEP -->
## Not a GP yet

$3 + 33 + 333 + \dots$ is not a GP. $33 \div 3 = 11$, but $333 \div 33$ is not 11, so there is no common ratio.

But each term is a third of 9, 99, 999:

$$\tfrac{1}{3}(9 + 99 + 999 + \dots)$$

<!-- STEP -->
## Find the GP inside

$9 = 10 - 1$, $99 = 100 - 1$, $999 = 1000 - 1$. So $n$ terms give

$$\tfrac{1}{3}\left[(10 + 100 + \dots + 10^n) - n\right]$$

$$= \tfrac{1}{3}\left[\frac{10(10^n - 1)}{9} - n\right]$$

The powers of 10 form a GP with $a = 10$ and $r = 10$.

<!-- STEP -->
## Check

For $n = 3$: $\tfrac{1}{3}\left[1110 - 3\right] = 369$, and $3 + 33 + 333 = 369$.
