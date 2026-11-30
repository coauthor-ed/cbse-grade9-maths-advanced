## Step 1: The Assertion, by change of base

Change every factor to common logs, $\log_a b = \frac{\log b}{\log a}$:

$$\log_3 4 \times \log_4 5 \times \dots \times \log_{80} 81 = \frac{\log 4}{\log 3} \times \frac{\log 5}{\log 4} \times \dots \times \frac{\log 81}{\log 80}$$

Each top cancels the bottom of the next fraction: $\log 4$ with $\log 4$, $\log 5$ with $\log 5$, and so on up to $\log 80$.

Only the first bottom and the last top are left:

$$\frac{\log 81}{\log 3} = \log_3 81 = 4$$

because $3^4 = 81$. So the Assertion is **true**.
