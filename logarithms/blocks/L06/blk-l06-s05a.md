# Game: count the doublings

Five rounds, five sizes of memory: 1 thousand, 1 lakh, 10 lakh, 1 crore and 100 crore bytes. For each size, set the smallest number of doublings from 1 byte that passes it. Change of base helps: the number of doublings is $\log_2 N=\frac{\log N}{\log 2}$, which is about the times-10 step of the size divided by 0.3, rounded up.
