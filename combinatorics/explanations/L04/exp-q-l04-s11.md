## The telescope, term by term

The sum has 2,025 terms, so computing it is not a plan. Split one term first and let the pattern carry you.

**Step 1 - split one term.** 2 × 2! = (3 - 1) × 2! = 3 × 2! - 1 × 2! = 3! - 2!. The term was hiding a difference of two neighbouring factorials.

**Step 2 - generalise.** The same move works on every term, because k × k! = (k + 1)! - k! for any k. Even the first term fits: 1! = 2! - 1!.

**Step 3 - rewrite the whole sum.** (2! - 1!) + (3! - 2!) + (4! - 3!) + ... + (2026! - 2025!). Every factorial from 2! up to 2025! appears exactly twice: once with a plus and once with a minus. All of them cancel, and only the two ends survive.

**Step 4 - read off x and y.** The sum is 2026! - 1!, so x = 2026 and y = 1.

**Step 5 - finish the question.** x - y = 2026 - 1 = 2025, and 45 × 45 = 2025, so √(x - y) = **45**.

**A sum that will not compute can still collapse** - that is the whole trick of the telescope.
