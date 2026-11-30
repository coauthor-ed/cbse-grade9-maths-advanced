<!-- STEP id="chicken-filter" -->
## A Filter That Returns Nothing

Keep the **Veg** filter and add a new one, **Contains chicken**. Join them with AND.

Nothing lights up, because not one item in the canteen is both veg and made with chicken.

<!-- STEP id="rings-apart" -->
## The Rings Slide Apart

Now $A$ is the veg items and $B$ is the items with chicken. The two rings move away from each other and stop overlapping. Two sets like this are called **disjoint**: they have no member in common.

<!-- STEP id="zero" -->
## Zero in Common

$n(A \cap B) = 0$ says exactly that, because the overlap holds nothing to count. Maths has a symbol for an empty set, and you will meet it in Lesson 7.

<!-- STEP id="and-or" callout="result" -->
## OR Just Adds

Think back to Veg and Under ₹30. That overlap held 3 items, so 7 + 6 gave 13 while the app showed 10.

This pair has no overlap, so OR has nothing to count twice. The 7 veg items and the 1 chicken item give $n(A \cup B) = 7 + 1 = 8$.

**When two sets are disjoint, the size of the union is just the two sizes added.**
