// Combinatorics arcade decks. A deck is plain data: the whole chapter's games
// share this one file, one export per game. Every `why` is the one line the
// why card shows after a mix-up, so it is written as evidence, not as a
// restated answer. `myth: true` marks what students commonly get wrong: the
// boss round weighs it double and a correct call earns the MYTH BUSTED badge.
// The multiplication sign is U+00D7, the chapter's own sign in the L03 prose.

// True or false about factorials - for ArcadeJudgeScene (cards skin).
export const FACTORIAL_MYTHS = {
  statements: [
    { text: '0! = 1', truth: true, why: '0! is defined as 1: it is the value that makes n! / n! = 1 work' },
    { text: '5! = 120', truth: true, why: '5 × 4 × 3 × 2 × 1 = 120' },
    { text: '6! = 6 × 5!', truth: true, why: 'the definition: n! = n × (n - 1)!' },
    { text: '7! = 7 × 6!', truth: true, why: 'the same definition one step up: n! = n × (n - 1)!' },
    { text: '1! = 0!', truth: true, why: 'both are 1: 1 × 1 = 1 and 0! is defined as 1' },
    { text: '9! / 7! = 72', truth: true, why: 'the shared 7! tail cancels: 9 × 8 = 72' },
    { text: '8! = 40,320', truth: true, why: '8 × 7 × 6 × 5 × 4 × 3 × 2 × 1 = 40,320' },
    { text: '10! is more than a million', truth: true, why: '10! = 3,628,800' },
    { text: 'Five friends in a row have 5! = 120 line-ups', truth: true, why: 'the first place has 5 choices, then 4, 3, 2, 1: 5 × 4 × 3 × 2 × 1 = 120' },
    { text: '3! + 4! = 7!', truth: false, myth: true, why: '3! + 4! = 6 + 24 = 30, but 7! = 5,040: a factorial does not split over +' },
    { text: '0! = 0', truth: false, myth: true, why: '0! is defined as 1 - that is what makes n! / n! = 1 work' },
    { text: '8! / 5! = (8/5)!', truth: false, myth: true, why: 'the tail cancels to 8 × 7 × 6 = 336, and a factorial of 8/5 is not a thing' },
    { text: '(2 × 3)! = 2! × 3!', truth: false, myth: true, why: '6! = 720, but 2! × 3! = 2 × 6 = 12: a factorial does not spread over ×' },
    { text: '6! / 3! = 2!', truth: false, myth: true, why: '6! / 3! = 720 / 6 = 120, which is 5!, not 2!' },
    { text: '4! - 3! = 1!', truth: false, myth: true, why: '4! - 3! = 24 - 6 = 18, not 1' },
    {text: '5! + 5! = 10!', truth: false, myth: true, why: '5! + 5! = 240, but 10! = 3,628,800' },
    { text: '10! = 100', truth: false, myth: true, why: '10! = 3,628,800; 100 is 10 squared, not 10 factorial' },
    { text: '0 × 1 × 2 × 3 = 3!', truth: false, why: 'the 0 factor makes the product 0, while 3! = 6' },
  ],
};

// Does the order matter? - for ArcadeSortScene (belt skin), the L07 arcade.
// The test on every card is the same: swap two in your head. If the result
// changes, it is an arrangement (order matters); if not, a selection. Every
// count is computed here from n and r, never typed.
export const ORDER_MATTERS = (() => {
  const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
  const P = (n, r) => fact(n) / fact(n - r);
  const C = (n, r) => P(n, r) / fact(r);
  const fmt = (v) => v.toLocaleString('en-IN');
  const falling = (n, r) => Array.from({ length: r }, (_, i) => n - i).join(' × ');
  return {
    groups: [
      { id: 'order', label: 'Order matters', tone: 1, why: 'Swap two and you get a new arrangement.' },
      { id: 'noorder', label: "Order doesn't", tone: 6, why: 'Swap two and it is the same selection.' },
    ],
    items: [
      { name: 'Cricket batting order', is: 'order', why: 'Swap two batters and a different one goes in first: a new arrangement.' },
      { name: '4-digit phone passcode', is: 'order', why: 'Swap two digits and 1234 becomes 2134: a different passcode.' },
      { name: 'Gold, silver, bronze', is: 'order', why: `Swap gold and silver and the result changes: ${falling(10, 3)} = ${fmt(P(10, 3))}.` },
      { name: 'Seat 5 guests in a row', is: 'order', why: `Swap two guests and the row changes: 5! = ${fmt(fact(5))} arrangements.` },
      { name: 'Arrange 6 books', is: 'order', why: `Swap two books and the shelf is a new arrangement: 6! = ${fmt(fact(6))}.` },
      { name: 'Play order of 8 songs', is: 'order', why: `Swap two songs and a different song plays first: 8! = ${fmt(fact(8))}.` },
      { name: 'Captain and vice of 11', is: 'order', why: `Swap the two and the posts change hands: ${falling(11, 2)} = ${fmt(P(11, 2))}.` },
      { name: 'Race result, 6 runners', is: 'order', why: `Swap two runners and the result changes: 6! = ${fmt(fact(6))}.` },
      { name: '1st, 2nd, 3rd from 20', is: 'order', why: `Swap two winners and their prizes change: ${falling(20, 3)} = ${fmt(P(20, 3))}.` },
      { name: 'A queue of 4 people', is: 'order', why: `Swap two people and someone else is served first: 4! = ${fmt(fact(4))}.` },
      { name: 'Run order of 8 tasks', is: 'order', why: `The tasks run one after another; swap two and the run changes: 8! = ${fmt(fact(8))}.` },
      { name: "A 'combination' lock", is: 'order', myth: true, why: 'Swap two numbers, 34-12-27 becomes 12-34-27, and the lock stays shut. The name fools you: order matters.' },
      { name: '2 pizza toppings of 6', is: 'noorder', why: `Swap the two toppings: the same pizza. A selection: ${fmt(C(6, 2))} ways.` },
      { name: 'Committee of 4 from 9', is: 'noorder', why: `Swap two members in the list: the same committee. ${fmt(C(9, 4))} ways.` },
      { name: '5 friends shake hands', is: 'noorder', why: `A with B is the same handshake as B with A: ${fmt(C(5, 2))} handshakes.` },
      { name: 'Team of 5 from 12', is: 'noorder', why: `Swap two in the list: the same five people, the same team. ${fmt(C(12, 5))} ways.` },
      { name: 'Cricket XI from 15', is: 'noorder', why: `Swap two names in the list: the same eleven players. ${fmt(C(15, 11))} ways.` },
      { name: 'Pick 6 of 9 questions', is: 'noorder', why: `Swap two of your six: the same six questions are chosen. ${fmt(C(9, 6))} ways.` },
      { name: 'Pick 2 of 7 books', is: 'noorder', why: `Pick up B, then A: the same two books as A, then B. ${fmt(C(7, 2))} ways.` },
      { name: 'Lines joining 6 points', is: 'noorder', why: `A to B is the same line as B to A: ${fmt(C(6, 2))} lines.` },
      { name: '3 boys and 2 girls', is: 'noorder', why: `Swap two boys in the list: the same team. ${fmt(C(6, 3))} × ${fmt(C(4, 2))} = ${fmt(C(6, 3) * C(4, 2))} ways.` },
      { name: '3 rangoli colours of 8', is: 'noorder', why: `Swap two of the colours you picked: the same three. ${fmt(C(8, 3))} ways.` },
      { name: '3 fruits out of 8', is: 'noorder', why: `Swap two fruits: the same bowl of three. ${fmt(C(8, 3))} ways.` },
      { name: 'Choir of 5 from 10', is: 'noorder', why: `Swap two singers in the list: the same choir. ${fmt(C(10, 5))} ways.` },
    ],
  };
})();
