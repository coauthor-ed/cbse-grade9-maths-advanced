<!-- STEP id="all-eight" -->
## Every Playlist Three Songs Can Make

<!-- CUE:focus.shelf -->Here is every playlist three songs can make, sorted by size: one empty playlist, three with one song, three with two songs, and one with all three. That is eight tiles, and the empty playlist does count.

Let $A$ be the three songs. All eight tiles taken together are the **power set** of $A$, written $P(A)$.

**$P(A)$ is the set of all the subsets of $A$.**

<!-- STEP id="members-are-sets" -->
## The Members of a Power Set Are Sets

Each tile is one member of the power set, and each tile is itself a set. Take $D = \{a, b\}$. Then $P(D) = \{\emptyset, \{a\}, \{b\}, \{a, b\}\}$.

So $\{a\} \in P(D)$ is true. But $a \in P(D)$ is false, because the letter $a$ on its own is not a tile.

<!-- STEP id="double" -->
## One More Song Doubles Every Playlist

Add a fourth song, Nimbus. Every playlist on the shelf comes back twice, once without Nimbus and once with it, so eight becomes sixteen.

Each new song doubles the count, because each playlist gets two choices: without the song, or with it. **If $n(A) = p$, then $n[P(A)] = 2^p$.**

<!-- STEP id="too-many" -->
## When Trying Every Option Is Hopeless

Ten songs give $2^{10} = 1024$ playlists. A hundred songs give $2^{100}$, which is more than the number of grains of sand on any beach.

You could never check that many one by one, but the rule still gives you the count in one line.

<!-- STEP id="proper-count" callout="result" -->
## All but One Are Proper Subsets

Of the $2^p$ subsets of $A$, exactly one is $A$ itself, so $2^p - 1$ of them are proper subsets.

For $A = \{0, 1, 2\}$ that is seven: $\emptyset$, $\{0\}$, $\{1\}$, $\{2\}$, $\{0, 1\}$, $\{0, 2\}$ and $\{1, 2\}$. The eighth, $\{0, 1, 2\}$, is $A$ itself, so it takes $\subseteq$ and not $\subset$.
