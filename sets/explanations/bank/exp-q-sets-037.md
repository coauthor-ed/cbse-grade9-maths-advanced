# Finding the centre from the union

## Step 1: The union is known

Every one of the 62 students is in at least one club. So $n(A \cup B \cup C) = 62$.

## Step 2: Use the three-set formula with the centre unknown

Let $x = n(A \cap B \cap C)$.

$n(A \cup B \cup C) = n(A) + n(B) + n(C) - [n(A \cap B) + n(B \cap C) + n(C \cap A)] + n(A \cap B \cap C)$

$62 = 30 + 28 + 26 - (12 + 10 + 9) + x = 84 - 31 + x = 53 + x$

So $x = 62 - 53 = 9$.

## Step 3: Check with the regions

- Centre: 9
- A and B only: $12 - 9 = 3$; B and C only: $10 - 9 = 1$; C and A only: $9 - 9 = 0$
- Only A: $30 - 3 - 0 - 9 = 18$; only B: $28 - 3 - 1 - 9 = 15$; only C: $26 - 1 - 0 - 9 = 16$

$9 + 3 + 1 + 0 + 18 + 15 + 16 = 62$. No region is negative.

**Answer:** 9 students.
