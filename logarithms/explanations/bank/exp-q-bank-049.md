<!-- STEP -->
## Step 1: Change to base 10

We want to find the exact value of the product:

$$(\log_2 5) \times (\log_5 8)$$

Apply the change of base formula $\log_a M = \frac{\log M}{\log a}$ to each logarithm:

$$\log_2 5 = \frac{\log 5}{\log 2}$$

$$\log_5 8 = \frac{\log 8}{\log 5}$$

Here, $\log$ with no base written means base 10.

<!-- STEP -->
## Step 2: Multiply and cancel the common term

Now multiply the two fractions together:

$$\frac{\log 5}{\log 2} \times \frac{\log 8}{\log 5} = \frac{\log 5 \times \log 8}{\log 2 \times \log 5}$$

Notice that $\log 5$ is in both the numerator and the denominator.

Cancel $\log 5$ from top and bottom:

$$\frac{\log 8}{\log 2}$$

<!-- STEP -->
## Step 3: Simplify and evaluate

Write $8$ as a power of 2:

$$8 = 2^3$$

Apply the power rule $\log(2^3) = 3\log 2$ in the numerator:

$$\frac{3\log 2}{\log 2}$$

Cancel the common factor $\log 2$:

$$\frac{3\log 2}{\log 2} = 3$$

**The exact integer value of $(\log_2 5) \times (\log_5 8)$ is $3$.**
