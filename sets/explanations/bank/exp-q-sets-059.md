# Two power sets, 56 apart

## Step 1: Write the sizes as powers of 2

Let A have $m$ members and B have $n$ members, with $m > n$.

$n(P(A)) = 2^m$ and $n(P(B)) = 2^n$. So $2^m - 2^n = 56$.

## Step 2: Search the powers of 2

1, 2, 4, 8, 16, 32, 64, 128, ...

The gap must be 56. Going up the list: $64 - 8 = 56$. Smaller pairs are too close ($32 - 16 = 16$), and from 128 on every gap to a smaller power is at least 64.

So $2^m = 64$ and $2^n = 8$.

## Step 3: Read off the members

$2^6 = 64$, so A has 6 members. ($2^3 = 8$, so B has 3.)

Check: $64 - 8 = 56$.

**Answer:** 6 members.
