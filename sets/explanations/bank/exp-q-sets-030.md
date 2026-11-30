# The largest number in exactly one club

## Step 1: Write "exactly one" with the overlap

Let M be the maths club and S the science club.

Exactly one $= n(M) + n(S) - 2n(M \cap S) = 85 - 2n(M \cap S)$.

So the smaller the overlap, the bigger the answer.

## Step 2: Find the smallest overlap

The union cannot hold more than the 80 students of the class:

$n(M \cup S) = 50 + 35 - n(M \cap S) \le 80$

So $n(M \cap S) \ge 5$. At least 5 students must be in both clubs.

## Step 3: Put the smallest overlap in

With 5 in both: exactly one $= 85 - 2 \times 5 = 75$.

Check the regions: maths only 45, both 5, science only 30, neither 0. They add to 80.

**Answer:** 75 students.
