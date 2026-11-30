# Third Differences

<!-- STEP -->
## A longer table

Take 1, 3, 8, 20, 43. The first differences are 2, 5, 12, 23. The second differences are 3, 7, 11. The **third differences** are 4, 4.

<!-- STEP -->
## One more letter

Let <!-- CUE:focus.d1 -->$d_1$ be the first of the third differences. Add one more term to the formula:

$$t_n = b + a \cdot C(n - 1, 1)$$

$$+ \, d \cdot C(n - 1, 2)$$

$$+ \, d_1 \cdot C(n - 1, 3)$$

Here $b = 1$, $a = 2$, $d = 3$, $d_1 = 4$.

<!-- STEP -->
## Find terms

$$t_6 = 1 + 2 \times 5 + 3 \times 10 + 4 \times 10$$

$$= 1 + 10 + 30 + 40 = 81$$

<!-- CUE:focus.table -->The table agrees: the next differences are 15 and 38, and $43 + 38 = 81$.

$$t_{10} = 1 + 2 \times 9 + 3 \times 36 + 4 \times 84$$

$$= 1 + 18 + 108 + 336 = 463$$
