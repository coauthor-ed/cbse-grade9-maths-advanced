<!-- STEP id="s1" -->
## A selection has a name

When order does not matter, a selection is called a **combination**. We write ${}^{n}C_{r}$ for the number of ways to choose $r$ things from $n$ different things, so <!-- CUE:focus.piles -->the four piles show that <!-- CUE:focus.answer -->${}^{4}C_{3} = 4$.

<!-- STEP id="s3" -->
## The combination formula

Each group gives <!-- CUE:focus.orders -->$r!$ arrangements. Counting with order gives ${}^{n}P_{r}$ in all, so <!-- CUE:focus.link -->${}^{n}P_{r} = r! \times {}^{n}C_{r}$. Since ${}^{n}P_{r} = \frac{n!}{(n-r)!}$, we get <!-- CUE:focus.rule -->${}^{n}C_{r} = \frac{n!}{r!\,(n-r)!}$, where $0 \le r \le n$.

**Count with order, then divide by $r!$.**
