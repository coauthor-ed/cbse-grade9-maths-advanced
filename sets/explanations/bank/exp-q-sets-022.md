# From two complements to the intersection

## Step 1: Find A

$A'$ is everything in U that is not in A. So A is everything in U that is not in $A'$.

U = {1, 2, ..., 10} and $A'$ = {2, 4, 6, 8, 10}, so A = {1, 3, 5, 7, 9}.

## Step 2: Find B

In the same way, $B'$ = {1, 2, 3, 4, 5}, so B = {6, 7, 8, 9, 10}.

## Step 3: Keep what is in both

A = {1, 3, 5, 7, 9} and B = {6, 7, 8, 9, 10} share only 7 and 9.

**Answer:** $A \cap B$ = {7, 9}.

## Check with De Morgan

$A' \cup B'$ = {1, 2, 3, 4, 5, 6, 8, 10}. By De Morgan's law this is $(A \cap B)'$. What is left of U is {7, 9}, the same answer.
