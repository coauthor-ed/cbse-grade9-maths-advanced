<!-- STEP -->
## A sum that must not be computed

Example 12 ends the detour at full size: 1! + 2 × 2! + 3 × 3! + ... + 2025 × 2025! = x! - y!. Then it asks for the square root of x - y. Working out two thousand terms is not a plan. The terms hide a pattern, and the scene lays the first few cards in a row so you can catch it.

<!-- STEP -->
## Each term is a difference in disguise

Look at one card: 2 × 2! = (3 - 1) × 2! = 3 × 2! - 2! = 3! - 2!. The same split works on every term, because k × k! = (k + 1)! - k! for any k. **Tap each card in the scene** and watch it split into two neighbouring factorials, one up and one down.

<!-- STEP -->
## Everything in the middle cancels

Rewritten, the sum reads (2! - 1!) + (3! - 2!) + (4! - 3!) + ... + (2026! - 2025!). Every factorial now appears once with a plus and once with a minus. So neighbour pairs cancel all the way down the row, and only the two ends survive: the sum is 2026! - 1!. So x = 2026 and y = 1, x - y = 2025, and its square root is **45**, because 45 × 45 = 2025. **A sum that will not compute can still collapse.**
