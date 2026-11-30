# A law with three sets, proved by cases

## Step 1: Write both sides as rules

- Left: $x \in A - (B - C)$ means $x \in A$ and $x \notin B - C$.
- $x \notin B - C$ means: $x \notin B$, or $x \in C$.
- Right: $x \in (A - B) \cup (A \cap C)$ means ($x \in A$ and $x \notin B$) or ($x \in A$ and $x \in C$).

## Step 2: Case 1, x not in A

Both sides need $x \in A$. So $x$ is on neither side. They agree.

## Step 3: Case 2, x in A but not in B

Left: $x \notin B$, so $x \notin B - C$. It is on the left.

Right: $x \in A - B$. It is on the right. They agree, whatever C is.

## Step 4: Case 3, x in A and in B

Left: $x \notin B - C$ only if $x \in C$.

Right: $x \notin A - B$, so it is on the right only if $x \in A \cap C$, that is $x \in C$.

Both sides hold exactly when $x \in C$. They agree.

## Step 5: Conclude

- Case 1 (not in A): neither side.
- Case 2 (in A, not in B): both sides.
- Case 3 (in A and in B): on each side exactly when it is in C.

Every possible member lands on both sides or on neither. So the law holds for all sets:

$A - (B - C) = (A - B) \cup (A \cap C)$.
