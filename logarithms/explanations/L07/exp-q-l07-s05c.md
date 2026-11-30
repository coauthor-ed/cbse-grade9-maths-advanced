# Worked solution: treat the log as one number

The equation is $(\log_2 x)^2+\log_2 x^3=10$. One move on each line:

1. $(\log_2 x)^2+3\log_2 x-10=0$ (power rule on $\log_2 x^3$; take 10 to the left)
2. $(\log_2 x+5)(\log_2 x-2)=0$ (treat $\log_2 x$ as one number and factorise)
3. $\log_2 x=-5$ or $\log_2 x=2$ (set each bracket to 0)
4. $x=2^{-5}$ or $x=2^2$ (undo each log with a power)
5. $x=\frac{1}{32}$ or $x=4$

**Check in the first line.** The number inside every log is $x$ itself, and both $4$ and $\frac{1}{32}$ are positive, so every log is defined. At $x=\frac{1}{32}$: $\log_2 \frac{1}{32}=-5$ and $\log_2\left(\frac{1}{32}\right)^3=-15$, so $(-5)^2+(-15)=25-15=10$.

Both roots stand. $\log_2 x=-5$ is a step to the left of 1 on the times-2 ruler, and that step lands on a positive number. A negative log is fine; only the number inside must be positive.
