# Sum of the Varasankalita series $1 + 4 + 10 + 20 + \dots$, first 8 terms

**Step 1 - keep the list going with the rows.** Start from $1, 4, 10, 20$ and subtract next-door terms:

| Row | Values |
|---|---|
| Series | $1, \; 4, \; 10, \; 20, \; 35, \; 56, \; 84, \; 120$ |
| Differences | $3, \; 6, \; 10, \; 15, \; 21, \; 28, \; 36$ |
| Second differences | $3, \; 4, \; 5, \; 6, \; 7, \; 8$ |
| Third differences | $1, \; 1, \; 1, \; 1, \; 1$ |

Each new term of a row comes from the row below: add the next second difference to the differences row, then add the new difference to the series. The bottom row stays at $1$, which is what makes the next term safe to read off.

**Step 2 - read the row heads.** $b = 1$, $a = 3$, $d = 3$, $d_1 = 1$.

**Step 3 - use the sum formula with the $d_1$ term.**

$$S_8 = b \cdot \binom{8}{1} + a \cdot \binom{8}{2} + d \cdot \binom{8}{3} + d_1 \cdot \binom{8}{4}$$

$$S_8 = 1 \cdot 8 + 3 \cdot 28 + 3 \cdot 56 + 1 \cdot 70 = 8 + 84 + 168 + 70 = 330$$

**Step 4 - check.** Add the eight terms directly: $1 + 4 + 10 + 20 + 35 + 56 + 84 + 120 = 330$. It matches.
