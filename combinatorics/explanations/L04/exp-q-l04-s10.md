## Cutting a tail whose top is not n

The fraction looks harder than the lesson's examples because the top is (n + 1)!, not n!. But the cut works on any neighbouring pair of factorials.

- Write the top out one step: (n + 1)! = (n + 1) × n × (n - 1)!
- The fraction becomes [(n + 1) × n × (n - 1)!]/(n - 1)!
- Cut the shared (n - 1)! tail, and exactly two factors survive: (n + 1) × n = 90

Now walk the next-door pairs, the way the captain puzzle taught: 8 × 9 = 72 is too small, and 9 × 10 = **90** lands exactly. The pair is 9 and 10, and the larger one is n + 1, so n = 9.

**Check it with full towers**: 10!/8! = 3,628,800 ÷ 40,320 = 90.
