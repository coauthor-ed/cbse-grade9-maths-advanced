<!-- STEP id="two-rings" -->
## One Ring Inside Another

Let $Y$ be all the students in your class, and let $X$ be the students of your class who live within 5 km of the school. Every student in $X$ is also in $Y$, so ring $X$ sits inside ring $Y$.

We say $X$ is a **subset** of $Y$, and we write $X \subseteq Y$. In general, $A \subseteq B$ when every member of $A$ is also a member of $B$.

The book writes this as $a \in A \Rightarrow a \in B$. Read it aloud: if $a$ is in $A$, then $a$ is in $B$.

<!-- STEP id="direction" -->
## Watch the Direction

<!-- CUE:focus.ring-x+ring-y -->$X \subseteq Y$ is true. Is $Y \subseteq X$ true as well? No: <!-- CUE:focus.student-rohan -->Rohan is in $Y$, and he lives 7 km away, so he is not in $X$. When $A$ is not a subset of $B$, we write $A \not\subseteq B$, so here $Y \not\subseteq X$.

It is the same with numbers: $\{2, 3, 4\} \subseteq \{1, 2, 3, 4, 5\}$ is true, but the reverse is false, because 1 and 5 are missing from $\{2, 3, 4\}$.

<!-- STEP id="proper" -->
## When the Two Sets Are Not the Same

A set is a subset of itself, so $A \subseteq A$ for every set $A$. To rule out that "same set" case, we write $A \subset B$ and call $A$ a **proper subset** of $B$. It means $A \subseteq B$ and $A \neq B$.

So $X \subset Y$, because Rohan and Kabir are in $Y$ and not in $X$.

<!-- STEP id="multiples" -->
## Multiples of 4 Inside the Even Numbers

<!-- CUE:focus.ring-x -->Here is a subset with no students in it. Every multiple of 4 is also even, so $\{x \mid x = 4n,\ n \in N\}$ is a proper subset of $\{x \mid x = 2n,\ n \in N\}$. It is proper because 2 is even and is not a multiple of 4.

**The number families of Lesson 6 were subsets all along: $N \subset W \subset Z \subset Q \subset R$.**
