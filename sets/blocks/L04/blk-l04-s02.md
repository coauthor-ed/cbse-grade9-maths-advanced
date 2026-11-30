<!-- STEP id="the-dead-end" -->
## A Picture That Cannot Be True

<!-- CUE:focus.all -->You might picture the smaller group sitting wholly inside the bigger one, with all 46 maths teachers also teaching a language. That picture looks tidy, but the sign-up sheets rule it out.

Put all 46 inside the 92 and only 92 volunteers are placed, so 28 volunteers would teach nothing. The sheets say that every volunteer teaches something.

<!-- STEP id="the-slider" -->
## Move the Overlap, Watch the Total

The <!-- CUE:focus.slider -->slider sets $y$, the number who teach both. The regions then read $92 - y$ in the language ring alone, $y$ in the overlap and $46 - y$ in the maths ring alone.

<!-- CUE:focus.all -->Try the three named cases, **46 inside**, **y = 0** and **y = 18**, then move the slider yourself. Only one value of $y$ places all 120 volunteers.

<!-- STEP id="y-is-18" -->
## Why 18 and No Other Number

Each extra person in the overlap takes 1 off the total, because that person was being counted twice. So the total passes through 120 at one value only, $y = 18$, where the regions read 74, 18 and 28.

The two single regions hold $74 + 28 = 102$ volunteers, so 102 teach exactly one subject. The answer 120 forgets the overlap, and 84 takes the 18 off the volunteers twice.

<!-- STEP id="the-record" callout="result" -->
## The Slider, Written Down

Every value of $y$ you tried was the same sum, so the sum can be written down instead of searched for.

$$n(L \cup M) = n(L) + n(M) - n(L \cap M)$$

**The number in either ring is the two ring counts with the overlap taken off once.** For this drive, $120 = 92 + 46 - 18$. The 18 come off because $n(L)$ counted them and $n(M)$ counted them again.

Lesson 1's shortcut, $138 - 120$, needed everybody inside a ring. This formula asks for the people in the rings, not the people in the box, so it still works when some people stand outside both.
