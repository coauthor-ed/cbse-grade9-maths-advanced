# How many values can the overlap take?

## Step 1: Write the union with the overlap

Let C be cricket, F be football, and $x = n(C \cap F)$.

$n(C \cup F) = 72 + 65 - x = 137 - x$.

## Step 2: The smallest overlap

At least 10 students play neither, so at most $100 - 10 = 90$ are in the union.

$137 - x \le 90$, so $x \ge 47$.

## Step 3: The largest overlap

The overlap is inside both groups, so it is at most the smaller group: $x \le 65$. This happens when every football player also plays cricket.

## Step 4: Count the values

Each whole number from 47 to 65 can happen: the neither count is $100 - (137 - x) = x - 37$, which runs from 10 to 28.

Number of values: $65 - 47 + 1 = 19$.

**Answer:** 19 values.
