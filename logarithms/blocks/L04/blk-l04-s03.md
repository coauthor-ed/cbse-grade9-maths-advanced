# The steps add

The answer is 8. On the times-2 ruler, <!-- CUE:focus.run3 --> 8 is 3 steps from 1. Multiplying by 32 then takes <!-- CUE:focus.run5 --> 5 more steps of $\times2$. So $8\times32$ sits $3+5=8$ steps from 1: <!-- CUE:focus.n256 --> $8\times32=256=2^8$, and $\log_2(8\times32)=8$.

<!-- STEP -->
## The product rule

For any base $a$ with $a>0$ and $a\neq1$, and any positive numbers $M$ and $N$:

<!-- CUE:focus.rule --> **$\log_a(MN)=\log_a M+\log_a N$**

This also answers the question at the start: <!-- CUE:focus.big --> $64\times512$ sits at step $6+9=15$, so $64\times512=2^{15}=32768$.

<!-- STEP -->
## Why it works, in one line

Let $\log_a M=y$ and $\log_a N=z$, so that $M=a^y$ and $N=a^z$. Then <!-- CUE:focus.proof --> $MN=a^y\times a^z=a^{y+z}$, so $\log_a(MN)=y+z$. The exponent law $a^y\times a^z=a^{y+z}$ is the product rule written with powers.
