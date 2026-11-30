## "At least one digit" is the whole count minus the exception

Counting codes that hold a digit somewhere among the four slots is hard directly, because the digit's position keeps moving. So take the complement route, the same one as on the locker-code slide:

1. **Count every code**, ignoring the digit rule: 4 slots, 36 kinds each (26 letters + 10 digits), repeats allowed, so 36⁴ = 1,679,616.
2. **Count the codes that break the rule**: the ones with no digit anywhere, so every slot is a letter: 26⁴ = 456,976.
3. **Subtract**: every code is either an all-letter code or a has-a-digit code, and no code is both, so the two groups cannot overlap: 1,679,616 - 456,976 = **1,222,640 codes**.

The subtract step works because the group you take away (all-letter) sits entirely inside the whole count, and the two sides never share a member. Whenever a question says "at least one", reach for this shape: everything, minus the cases that avoid it.
