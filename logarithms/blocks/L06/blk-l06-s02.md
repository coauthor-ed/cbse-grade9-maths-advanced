# The answer is 12

Multiplying by 8 is <!-- CUE:focus.hop1 --> 3 steps on the times-2 ruler. $8^4$ multiplies by 8 four times, so it is <!-- CUE:focus.hops --> four lots of 3 steps: $4\times3=12$. So $\log_2 8^4=12$, and indeed $8^4=4096=2^{12}$. The four lots of steps add up; they do not multiply.

<!-- STEP -->
## The exponent comes down

The same is true for any power. <!-- CUE:focus.proof --> The book's proof: let $x=\log_a M^k$ and $y=\log_a M$. Then $a^x=M^k$ and $a^y=M$, so $a^x=(a^y)^k=a^{ky}$, and $x=ky$.

<!-- CUE:focus.rule --> **Power rule: $\log_a M^k=k\log_a M$. The exponent comes down.**

<!-- STEP -->
## A worked example

Find $\log_2(16\sqrt2)$, one move a line:

<!-- CUE:focus.w1 --> $16\sqrt2=2^4\times2^{\frac12}$ (write both as powers of 2)

<!-- CUE:focus.w2 --> $=2^{\frac92}$ (add the powers)

<!-- CUE:focus.w3 --> $\log_2 2^{\frac92}=\frac92\log_2 2$ (power rule)

<!-- CUE:focus.w4 --> $=\frac92$ (because $\log_2 2=1$)
