# Game: find the roll number

A classmate thinks of a roll number. You may ask only one kind of question: "Is it more than ...?" A good question cuts the possible numbers in half each time.

- Round 1: a number from 1 to 16, with 4 questions.
- Round 2: a number from 1 to 64, with 6 questions.
- Round 3: a number from 1 to 128, with 7 questions.

<!-- STEP -->
## Why these numbers of questions

16 is 4 steps of $\times2$ from 1, so 4 halvings bring 16 possible numbers down to one: $\log_2 16=4$. In the same way, $\log_2 64=6$ and $\log_2 128=7$. Tap the number line where you want to split. A question that does not split the numbers in half can use up a question for little gain.

**Halve each time, and $\log_2$ of the range is the number of questions you need.**
