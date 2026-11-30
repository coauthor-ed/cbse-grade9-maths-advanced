<!-- STEP id="pairs" -->
## How many relations

Let A = {1, 2} and B = {5, 6, 7}. <!-- CUE:focus.pairs --> A × B has 2 × 3 = 6 pairs. A relation keeps some of them: <!-- CUE:focus.keep --> each pair is either in it or not. That is 2 choices for each of the 6 pairs.

<!-- STEP id="count" -->
## Count the choices

<!-- CUE:focus.count --> 2 × 2 × 2 × 2 × 2 × 2 = $2^6$ = 64 relations. <!-- CUE:focus.empty --> Keeping no pair gives the empty relation; <!-- CUE:focus.full --> keeping all 6 gives A × B itself. Both count.

<!-- STEP id="rule" -->
## The rule

In the same way, if n(A) = m and n(B) = k, then A × B has mk pairs, and each one is in or out.

**There are $2^{mk}$ relations from A to B.**
