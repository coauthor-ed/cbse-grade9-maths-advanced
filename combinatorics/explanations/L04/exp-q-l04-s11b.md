## One general term collapses the whole sum

The denominators are sums here, not single factorials, so the first job is to see what one general term really is.

**Step 1 - name one term.** Every term has the shape (x + 2)!/((x + 1)! + x!). The first term is the case x = 8, and the last term 3!/(2! + 1!) is the case x = 1.

**Step 2 - factor the bottom.** Both parts of the bottom share x!: (x + 1)! + x! = x × x! + x! = x!(x + 1) + x! = x!(x + 2).

**Step 3 - cancel.** The top expands as (x + 2)! = (x + 2) × (x + 1) × x!, so the term is

(x + 2)(x + 1)x! over x!(x + 2)

Cut x!, cut (x + 2), and **each term is just x + 1**.

**Step 4 - add the collapsed terms.** The terms run from x = 8 down to x = 1, so the sum is 9 + 8 + 7 + 6 + 5 + 4 + 3 + 2 = **44**.

**Check one term with numbers**: 3!/(2! + 1!) = 6 ÷ 3 = 2, and x + 1 = 2 for x = 1.
