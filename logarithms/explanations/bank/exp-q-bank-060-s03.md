## Step 3: The edges of the range

**$b = 1$:** a base must be positive and not $1$. Every power of $1$ is $1$, so no power of $1$ gives $4096$. Leave it out.

**$b$ from $4097$ to $5000$:** $b^1$ is already more than $4096$ and $b^0 = 1$ is less. So $\log_b 4096$ is between $0$ and $1$, not whole.

That leaves the six bases from Step 2:

$$b = 2, 4, 8, 16, 64, 4096$$

So the answer is $6$.
