## Step 2: Which powers of 2 work

Put $b = 2^d$ into $b^k = 2^{12}$:

$$(2^d)^k = 2^{d \times k} = 2^{12}$$

So $d \times k = 12$, and $d$ must divide $12$ exactly.

| $d$ | $b = 2^d$ | $\log_b 4096 = 12 \div d$ |
|:---:|:---:|:---:|
| 1 | 2 | 12 |
| 2 | 4 | 6 |
| 3 | 8 | 4 |
| 4 | 16 | 3 |
| 6 | 64 | 2 |
| 12 | 4096 | 1 |

A power like $32 = 2^5$ does not work: $\log_{32} 4096 = \frac{12}{5}$, which is not whole.
