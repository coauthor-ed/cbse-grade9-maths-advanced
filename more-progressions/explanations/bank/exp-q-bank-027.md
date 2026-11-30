# Sum of Cubes from Two Sums

We know two things about the GP with first term $a$ and ratio $r$:

- the sum to infinity: $\dfrac{a}{1-r} = 14$
- the sum of the squares of the terms: $\dfrac{a^2}{1-r^2} = \dfrac{196}{3}$

The squares form their own GP: $a^2, a^2r^2, a^2r^4, \ldots$, so their sum is $\dfrac{a^2}{1-r^2}$. The same idea will give the cubes once we know $a$ and $r$.

## Step 1 - Divide the equations to remove $a$

Square the sum equation:

$$\frac{a^2}{(1-r)^2} = 196$$

Now divide the squares equation by the squared sum equation (the $a^2$ cancels):

$$\frac{a^2}{1-r^2} \div \frac{a^2}{(1-r)^2} = \frac{(1-r)^2}{1-r^2} = \frac{196/3}{196} = \frac{1}{3}$$

Since $1 - r^2 = (1-r)(1+r)$, the left side is $\dfrac{(1-r)^2}{(1-r)(1+r)} = \dfrac{1-r}{1+r}$, so $\dfrac{1-r}{1+r} = \dfrac{1}{3}$, which means $\dfrac{1+r}{1-r} = 3$.

## Step 2 - Solve for $r$

$$1 + r = 3(1 - r) \implies 1 + r = 3 - 3r \implies 4r = 2 \implies r = \frac{1}{2}$$

## Step 3 - Find $a$

$$\frac{a}{1 - \frac{1}{2}} = 14 \implies a = 14 \times \frac{1}{2} = 7$$

## Step 4 - Sum the cubes

The cubes are $a^3, a^3r^3, a^3r^6, \ldots$ - a GP with first term $a^3 = 343$ and ratio $r^3 = \frac{1}{8}$:

$$\frac{343}{1 - \frac{1}{8}} = \frac{343}{\frac{7}{8}} = \frac{343 \times 8}{7} = 392$$

## Check

Substitute back into the squares equation: $\dfrac{7^2}{1 - \frac{1}{4}} = \dfrac{49}{\frac{3}{4}} = \dfrac{196}{3}$, as required.

**Answer: the sum of the cubes of the terms is $392$.**
