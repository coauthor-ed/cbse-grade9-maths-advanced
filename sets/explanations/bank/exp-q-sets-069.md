# The largest centre of three rings

## Step 1: Count memberships

$n(H) + n(E) + n(S) = 70 + 60 + 51 = 181$.

In this sum, a student in exactly one language is counted once, in exactly two is counted twice, and in all three is counted three times.

## Step 2: Two equations

Let $p$ = exactly one, $q$ = exactly two, $r$ = all three. Everyone learns at least one, so:

- $p + q + r = 120$ (students)
- $p + 2q + 3r = 181$ (memberships)

Subtract the first from the second: $q + 2r = 61$.

## Step 3: Make $r$ as big as possible

$q$ cannot be negative, so $2r \le 61$, and $r \le 30$ (a count is a whole number).

## Step 4: Check that 30 really happens

With $r = 30$, $q = 1$. Put that one student in Hindi and English only. Then:

- Hindi only: $70 - 30 - 1 = 39$
- English only: $60 - 30 - 1 = 29$
- Sanskrit only: $51 - 30 = 21$

$30 + 1 + 39 + 29 + 21 = 120$. Every region is 0 or more.

**Answer:** 30 students.
