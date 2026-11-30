# Sum of $2, 3, 8, 19, 38, 67$ step by step

**Step 1 - build the rows.** Subtract next-door terms, again and again:

| Row | Values |
|---|---|
| Series | $2, \; 3, \; 8, \; 19, \; 38, \; 67$ |
| Differences | $1, \; 5, \; 11, \; 19, \; 29$ |
| Second differences | $4, \; 6, \; 8, \; 10$ |
| Third differences | $2, \; 2, \; 2$ |

**Step 2 - read the row heads.** The first number of each row is the row's leading term: $b = 2$, $a = 1$, $d = 4$, $d_1 = 2$. A constant third row means the sum formula runs one term further than usual.

**Step 3 - use the sum formula with the $d_1$ term.**

$$S_6 = b \cdot \binom{6}{1} + a \cdot \binom{6}{2} + d \cdot \binom{6}{3} + d_1 \cdot \binom{6}{4}$$

$$S_6 = 2 \cdot 6 + 1 \cdot 15 + 4 \cdot 20 + 2 \cdot 15 = 12 + 15 + 80 + 30 = 137$$

**Step 4 - check.** Add the six terms directly: $2 + 3 + 8 + 19 + 38 + 67 = 137$. It matches.
