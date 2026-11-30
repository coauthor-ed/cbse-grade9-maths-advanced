# The Sum of n Hops

<!-- STEP -->
## Use the formula

The hops form a GP with $a = 3$ and $r = \tfrac{1}{2}$. After $n$ minutes the ant has walked

$$S_n = \frac{3\left(1 - \left(\tfrac{1}{2}\right)^n\right)}{1 - \tfrac{1}{2}}$$

$$= 6\left(1 - \left(\tfrac{1}{2}\right)^n\right)$$

<!-- STEP -->
## The power shrinks

$\left(\tfrac{1}{2}\right)^n$ is $\tfrac{1}{2}, \tfrac{1}{4}, \tfrac{1}{8}, \tfrac{1}{16}, \dots$ It gets closer and closer to 0 as $n$ grows. So $S_n$ gets closer and closer to $6 \times 1 = 6$.
