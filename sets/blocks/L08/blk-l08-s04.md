<!-- STEP id="the-test" -->
## The Test, Written as a Question

Subset is easy to get backwards, so write it as one question: is there any member of $A$ that is not in $B$?

If the answer is no, then $A \subseteq B$. If the answer is yes, name that member: it is your counterexample (a member that breaks the rule), and $A \not\subseteq B$.

Try it the other way round on the two rings. Is every student in your class within 5 km? The test goes through the class and stops at Rohan, who lives 7 km away, so $Y \not\subseteq X$.

<!-- STEP id="empty-test" callout="result" -->
## Running the Test on $\emptyset$

Now run the same test with $A = \emptyset$. The test asks you to find a member of $\emptyset$ that is not in $B$.

$\emptyset$ has no members at all, so the search finds nothing, which means nothing was missing. If you guessed "no", that was reasonable: an empty playlist really does have nothing in it. But that is exactly why it can never fail the test.

**So $\emptyset \subseteq B$ for every set $B$**, including $\emptyset \subseteq \{2, 3, 5, 7\}$.

<!-- STEP id="itself" -->
## A Set Is a Subset of Itself

One more case, because it surprises people. Test a set against itself and every member is found, so $\{2, 3, 5, 7\} \subseteq \{2, 3, 5, 7\}$.

If two sets have exactly the same members, each is a subset of the other. $\{3, 8, 9, 0\}$ and $\{0, 9, 8, 3\}$ are the same set written in a different order, so both directions hold.
