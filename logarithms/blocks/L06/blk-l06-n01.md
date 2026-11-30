# Read a step on another ruler

On the <!-- CUE:focus.ruler2 --> times-2 ruler, 32 sits at step 5. On the <!-- CUE:focus.ruler4 --> times-4 ruler, one step is two steps of the times-2 ruler, because $4=2^2$. So 32 sits at step $5\div2=\frac52$ there: $\log_4 32=\frac{\log_2 32}{\log_2 4}=\frac52$. Check: $4^{\frac52}=2^5=32$.

<!-- STEP -->
## The book's proof

<!-- CUE:focus.p1 --> Let $x=\log_a M$, so $a^x=M$. <!-- CUE:focus.p2 --> Take $\log_b$ of both sides: $\log_b a^x=\log_b M$. <!-- CUE:focus.p3 --> The power rule gives $x\log_b a=\log_b M$, so $x=\frac{\log_b M}{\log_b a}$.

**Change of base: $\log_a M=\frac{\log_b M}{\log_b a}$. The log of the old base goes in the bottom.**

<!-- STEP -->
## On a calculator

A calculator's log key uses base 10, so $\log_2 7=\frac{\log 7}{\log 2}=\frac{0.845}{0.301}\approx2.81$. Calculators also have an <!-- CUE:focus.ln --> ln key for the natural logarithm, $\ln x=\log_e x$. Its base $e$ is a number between 2 and 3, and like $\pi$ it is irrational. Change of base works with it too.
