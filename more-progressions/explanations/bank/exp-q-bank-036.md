# The Four-Row Method on $1, 4, 11, 24, 45, 76$

Build the difference pyramid row by row until a row is constant:

| Row | Values |
|---|---|
| Row 1 (the list) | $1, 4, 11, 24, 45, 76$ |
| Row 2 (first differences) | $3, 7, 13, 21, 31$ |
| Row 3 (second differences) | $4, 6, 8, 10$ |
| Row 4 (third differences) | $2, 2, 2$ |

Row 4 is constant, so the list is decided. Name the first number of each row, as the chapter does:

- $b = 1$ (first term)
- $a = 3$ (first of row 2)
- $d = 4$ (first of row 3)
- $d_1 = 2$ (first of row 4)

## The four-row formula

Each of $b$, $a$, $d$, $d_1$ multiplies a combination count from row $n - 1$:

$$t_n = b\binom{n-1}{0} + a\binom{n-1}{1} + d\binom{n-1}{2} + d_1\binom{n-1}{3}$$

## Put $n = 7$ in

$$t_7 = 1\binom{6}{0} + 3\binom{6}{1} + 4\binom{6}{2} + 2\binom{6}{3}$$

Work out each combination count:

- $\binom{6}{0} = 1$
- $\binom{6}{1} = 6$
- $\binom{6}{2} = \dfrac{6 \times 5}{2} = 15$
- $\binom{6}{3} = \dfrac{6 \times 5 \times 4}{6} = 20$

So:

$$t_7 = 1 + 3 \times 6 + 4 \times 15 + 2 \times 20 = 1 + 18 + 60 + 40 = 119$$

## Check by continuing the table

Keep row 4 at $2$: the next second difference is $10 + 2 = 12$, the next first difference is $31 + 12 = 43$, and the next term is $76 + 43 = 119$ - the same answer.

**Answer: $t_7 = 119$.**
