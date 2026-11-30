# The Sum of n Terms

<!-- STEP -->
## Any GP

Do the same for any GP with $n$ terms:

$S_n = a + ar + ar^2 + \dots + ar^{n-1}$

Multiply every term by $r$, and shift one place:

$rS_n = ar + ar^2 + \dots + ar^{n-1} + ar^n$

<!-- STEP -->
## Subtract

All the middle terms cancel. Only the first term of $S_n$ and the last term of $rS_n$ are left:

$$S_n - rS_n = a - ar^n$$

<!-- STEP -->
## The formula

Take $S_n$ out as a common factor and divide by $1 - r$:

**$S_n = \dfrac{a(1 - r^n)}{1 - r}$, when $r \neq 1$.**
