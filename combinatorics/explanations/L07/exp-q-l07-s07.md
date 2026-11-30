## Four slots that shrink in two pairs

The code is built in order: a letter, another letter, a digit, another digit. Because no character may repeat, each slot keeps fewer choices than the one before it:

1. **First letter:** all 26 are still unused, so 26 choices.
2. **Second letter:** one letter is spent, so 25 choices.
3. **First digit:** digits have their own pool of 10, and no digit is spent yet, so 10 choices.
4. **Second digit:** one digit is spent, so 9 choices.

Each step is a separate decision that must all happen together, so the AND rule multiplies: 26 × 25 × 10 × 9 = **58,500 codes**.

Watch the two pools stay separate: the second letter shrinks because a *letter* was used, not because a digit was, so it does not drop to 24 or 35. Letters shrink inside 26, digits inside 10.
