<!-- STEP id="turn-on-or" -->
## Turn On OR

Join the two filters with OR, and an item lights up if it has either tag. The count settles at **10**.

<!-- STEP id="the-double-count" -->
## Three Items Were Counted Twice

You had 7 items under one filter and 6 under the other, so adding them gives 13. The app shows 10.

The extra is exactly 3: poha, masala chai and the veg sandwich are **both** veg and **under ₹30**. Each of those passes the OR rule in two ways, and the app still lists it once.

Your first guess of 13 was reasonable, because OR does collect both groups. It goes wrong only if you count a shared item once for each filter.

<!-- STEP id="name-union" callout="result" -->
## Union

Call the set of veg items $A$, and the set of items under ₹30 $B$. Everything in $A$ **or** $B$ **or both** is called the **union** of $A$ and $B$, written $A \cup B$.

This kind of "or" already includes the items in both sets, so nothing extra has to be said about them.

We write a set as a list inside curly brackets, so $\{2, 5, 9\}$ is the set holding 2, 5 and 9.

**$A \cup B$ keeps every member of both sets, and it never lists anything twice.**
