<!-- STEP id="bag-a" -->
## Sets as Bags You Can Open

Think of every set as a bag, and open it to see what is inside. The bag marked $\{a\}$ holds one thing: the letter $a$.

Now open $\{a, \{a\}\}$. A bag holding a bag is easy to misread. It holds two things: the letter $a$, and one smaller bag that itself holds the letter $a$.

**So $\{a\}$ and $a$ are not the same thing: $\{a\}$ is a bag holding $a$.**

<!-- STEP id="bag-empty" -->
## A Bag Holding an Empty Bag Is Not Empty

Now open $\{\emptyset\}$. The $\emptyset$ inside is an empty bag, but the outer bag does have something in it, so $\{\emptyset\}$ has exactly one member.

This gives the power set of the empty set: $P(\emptyset) = \{\emptyset\}$, because $\emptyset$ has only one subset, which is $\emptyset$ itself.

<!-- STEP id="in-or-inside" callout="result" -->
## "In" or "Inside"?

Tap each claim and look in the bag. $\in$ asks if one thing is among the items in the bag. So $2 \in \{2\}$ is true, but $\{2\} \in \{2\}$ is false, because the bag holds the number 2 and not a smaller bag.

$\subseteq$ asks if every item on the left is also in the bag on the right. So $\{2\} \subseteq \{2\}$ is true, and $\emptyset \subseteq \{1, 2, 3\}$ is true while $\emptyset \in \{1, 2, 3\}$ is false.

**$\in$ asks if one thing is a member. $\subseteq$ asks if every member fits.**
