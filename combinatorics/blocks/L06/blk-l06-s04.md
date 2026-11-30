<!-- STEP id="s1" -->
## Choosing is also leaving

Choose 4 members from A to E. Whenever you fix <!-- CUE:focus.group -->the 4 inside the team, you also fix <!-- CUE:focus.left -->the 1 who is left out.

<!-- STEP id="s2" -->
## Count the shorter side

There are 5 ways to leave one out, so <!-- CUE:focus.cases -->${}^{5}C_{4} = {}^{5}C_{1} = 5$. At the two ends, <!-- CUE:focus.ends -->${}^{n}C_{0} = {}^{n}C_{n} = 1$, because there is one way to take none and one way to take all. Also, ${}^{n}C_{1} = {}^{n}C_{n-1} = n$.

<!-- STEP id="s3" -->
## Take or leave

When <!-- CUE:focus.swap -->those taken and those left out change places, <!-- CUE:focus.answer -->the count stays the same. Your book gives one more result for higher classes, ${}^{n}C_{r} + {}^{n}C_{r-1} = {}^{n+1}C_{r}$.

**Choosing $r$ to take is choosing $n-r$ to leave, so ${}^{n}C_{r} = {}^{n}C_{n-r}$.**
