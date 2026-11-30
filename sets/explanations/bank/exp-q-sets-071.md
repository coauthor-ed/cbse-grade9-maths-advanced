# Half of all subsets contain a

## Step 1: Two groups

Every subset of S either contains $a$ or does not. So the $2^n$ subsets split into two groups.

## Step 2: A matching

Take a subset T without $a$. Its partner is $T \cup \{a\}$, which contains $a$.

Example with S = {a, b}: {} goes with {a}, and {b} goes with {a, b}.

## Step 3: Nothing missed, nothing used twice

Start from any subset with $a$ and remove $a$. You get the one subset it was matched with. So every subset with $a$ has exactly one partner.

## Step 4: Equal halves

The two groups pair off exactly, so they are the same size. Each holds half of $2^n$, that is $2^{n-1}$.

**Order:** groups, matching, matched exactly once, equal halves.
