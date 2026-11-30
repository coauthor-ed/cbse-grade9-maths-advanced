// Set decks for the chapter's arcade games (one file, shared by all its games).
// A deck is plain data. Every `why` is the one line the why card shows after a
// mix-up, so it is evidence, not a restated answer. `myth: true` marks a common
// mix-up: it is worth double in the boss round.
//
// Exports: WORDS_MATCH (L02), NOT_OR_AND (L03), SURVEY_WORDS_SORT (L04),
// FILL_STEPS_ORDER (L05), ROSTER_RULE (L06), ENDLESS_OR_NOT_SORT (L07),
// SUBSET_IN_JUDGE (L08), THREE_RING_ROUTE (L09).

// Symbol or filter word -> its plain meaning. ArcadeMatchScene, bubbles skin.
export const WORDS_MATCH = {
  pairs: [
    { prompt: 'A ∪ B', answer: 'in A or in B or in both', group: 'operations', why: 'the union keeps every member of either ring, the overlap included' },
    { prompt: 'A ∩ B', answer: 'in both', group: 'operations', why: 'the intersection keeps only the overlap, the members in both rings' },
    { prompt: 'U', answer: 'everyone we are talking about', group: 'box', why: 'U is the box the rings sit in, so it holds every person in the survey' },
    { prompt: 'n(A)', answer: 'how many are in A', group: 'count', why: 'n(A) is a number of members, not the set A itself' },
    { prompt: 'disjoint', answer: 'nothing in common', group: 'relation', why: 'disjoint is about members, not about where the rings sit on the page' },
    { prompt: 'OR filter', answer: 'union', group: 'filters', why: 'OR keeps an item when either tag is present: the canteen list shows 10 of 12' },
    { prompt: 'AND filter', answer: 'intersection', group: 'filters', why: 'AND keeps an item only when both tags are present: the canteen list shows 3' },
    { prompt: '∪ and ∩: the two symbols mean the same thing', answer: 'no: ∪ lights 10 items, ∩ lights 3', group: 'myth', myth: true, why: 'on the canteen menu the union holds 10 items and the intersection holds 3' },
    { prompt: 'adding 7 and 6 gives the size of the union', answer: 'no: 7 + 6 = 13, the union holds 10', group: 'myth', myth: true, why: 'the 3 items with both tags are counted twice in 13 and once in the union' },
    { prompt: 'two sets are disjoint when their rings are drawn apart', answer: 'no: disjoint is about members', group: 'myth', myth: true, why: 'a picture can be drawn either way: what decides is that the two sets share no member' },
  ],
};

// True or false on difference, complement and De Morgan. ArcadeJudgeScene, cards skin.
export const NOT_OR_AND = {
  statements: [
    { text: 'No member of B is in A - B.', truth: true, why: 'A - B keeps the members of A that B does not have, so nothing in B can stay' },
    { text: 'A - B and B - A are the same list.', truth: false, myth: true, why: 'with A = {2, 5, 7} and B = {1, 2, 4}, A - B is {5, 7} and B - A is {1, 4}' },
    { text: 'The complement of boys is always girls.', truth: false, myth: true, why: "it depends on U: with the class it is girls; with the whole school A' also holds the teacher and the watchman" },
    { text: "(A ∪ B)' and A' ∩ B' are the same set.", truth: true, why: 'both leave out every member of either ring: {3, 4, 5} in the lesson box' },
    { text: "(A ∪ B)' and A' ∪ B' are the same set.", truth: false, why: "A' ∪ B' keeps everything in U except the overlap, so compared with (A ∪ B)' it is at least as big, and usually bigger" },
    { text: "You can write A' without saying what U is.", truth: false, why: "A' means everything in U that is not in A, so U has to be stated first" },
    { text: 'A - B is never bigger than A.', truth: true, why: 'it keeps only members of A, so it can only be the same size or smaller' },
    { text: "(A ∩ B)' and A' ∪ B' are the same set.", truth: true, why: "on the lesson's bigger box both sides give the same ten numbers" },
    { text: 'The difference of {2, 5, 7} and {1, 2, 4} is {1, 4}.', truth: false, why: 'the difference starts from the first set: 5 and 7 stay and the answer is {5, 7}' },
    { text: "A' can be bigger than A.", truth: true, why: "with U = {1, 2, 3, 4, 5, 6, 7, 8, 9} and A = {1, 2, 7}, A' has six members and A has three" },
  ],
};

// Survey phrase -> the count it asks for. ArcadeSortScene, belt skin.
export const SURVEY_WORDS_SORT = {
  groups: [
    { id: 'either', label: 'In either ring', tone: 1, why: 'inside at least one ring, the overlap included' },
    { id: 'both', label: 'In both rings', tone: 3, why: 'the overlap, counted once per person' },
    { id: 'only-badminton', label: 'Only badminton', tone: 4, why: 'badminton but not table tennis' },
    { id: 'outside', label: 'Outside both rings', tone: 5, why: 'inside the survey box and in neither ring' },
    { id: 'exactly-one', label: 'Exactly one ring', tone: 6, why: 'one ring only, counted without caring which' },
  ],
  items: [
    { name: 'play at least one game', is: 'either', why: 'it counts everyone inside a ring, both rings included' },
    { name: 'opted for at least one mock test', is: 'either', why: 'at least one means inside one ring or both' },
    { name: 'play both games', is: 'both', why: 'the phrase keeps only the overlap' },
    { name: 'are in both clubs', is: 'both', why: 'a person in two clubs is one person, in the overlap' },
    { name: 'only badminton', is: 'only-badminton', why: 'the second game is excluded on purpose' },
    { name: 'badminton but not table tennis', is: 'only-badminton', why: '"but not" removes the overlap' },
    { name: 'play no game at all', is: 'outside', why: 'no game means the rings never touched them' },
    { name: 'not in either club', is: 'outside', why: 'they are inside the box and outside both rings' },
    { name: 'play just one of the two games', is: 'exactly-one', why: 'one ring only, with the overlap left out' },
    { name: 'take part in only one activity', is: 'exactly-one', why: 'only one leaves out the overlap and the outside' },
    { name: 'chose no activity', is: 'outside', myth: true, why: 'they are still in the survey: in the box and in neither ring' },
    { name: 'in two clubs', is: 'both', myth: true, why: 'one person, counted once in the overlap' },
  ],
};

// Solving steps in the order they must be done. ArcadeOrderScene, train skin.
export const FILL_STEPS_ORDER = {
  sequences: [
    {
      title: 'Three-ring fill: first step to last',
      myth: true,
      items: [
        { name: 'Put the all-three count in the middle.', why: 'the middle is the only region a survey states outright, and every pair total contains it' },
        { name: 'Take the all-three count off each pair total, then fill that pair region.', why: 'a pair total counts the middle students inside it' },
        { name: 'Take the pair regions and the middle off a ring to get its single region.', why: "what is left of a ring, once the pairs and the middle are placed, is its single region" },
        { name: 'Subtract everything inside the rings from everyone surveyed.', why: 'that is what the outside region holds, even in a whole-school survey' },
      ],
      why: 'the middle is stated outright, every pair total already contains it, and the outside region holds those who chose no club - a surveyed student can still sit outside every ring',
    },
    {
      title: 'Two-ring survey: first step to last',
      items: [
        { name: 'Fill the overlap with the both-count.', why: 'the two-ring card states the overlap, as the three-ring card states the middle' },
        { name: 'Take the overlap off each ring to get its single region.', why: 'the overlap was counted inside both rings' },
        { name: 'Subtract the rings from the size of the survey for the outside region.', why: 'everyone not placed inside a ring sits outside both' },
      ],
      why: 'the overlap is stated, each ring counts it once more, and the outside region is whatever no ring holds',
    },
    {
      title: 'Percentages to counts: first step to last',
      items: [
        { name: 'Read the percentage printed on the card.', why: "the card's percentage has to be read before it can be used" },
        { name: 'Multiply by the number surveyed and divide by 100.', why: 'that turns a per-cent figure into a count of people' },
        { name: 'Write the count beside the percentage on the card.', why: 'the count is what goes in a region, never the percentage' },
        { name: 'Place the count in its region, converting the other totals the same way first.', why: 'every region has to hold a count, so every percentage is converted before any region is filled' },
      ],
      why: 'a percentage is not a count: multiply by the number surveyed and divide by 100 before placing anything',
    },
  ],
};

// Roster list -> the set-builder rule that picks out exactly its members.
// ArcadeMatchScene, range skin. The extra list/rule rows exist so the stub's
// mix-up rules arrive as distractor answers: a pair's wrong choice is another
// pair's answer, and `group` makes the near-miss arrive first.
export const ROSTER_RULE = {
  pairs: [
    { prompt: '{2, 4, 6, 8, ...}', answer: '{x | x is an even natural number}', group: 'evens', why: '2, 4, 6, 8 are the even counting numbers, and the list has no last member' },
    { prompt: '{3, 6, 9, 12, 15}', answer: '{x | x is a natural multiple of 3 and x ≤ 15}', group: 'threes', myth: true, why: '15 ends the list, so a rule without x ≤ 15 also holds 18, 21, 24 and is not this set' },
    { prompt: '{1, 4, 9, 16, ...}', answer: '{x | x is the square of a natural number}', group: 'squares', why: '1, 4, 9 and 16 are 1², 2², 3² and 4², and the squares carry on for ever' },
    { prompt: '{B, A, N}', answer: '{x | x is a letter of the word BANANA}', group: 'banana', myth: true, why: 'the six letters are B, A, N, A, N, A, and a set keeps one of each' },
    { prompt: '{S, W, E, T}', answer: '{x | x is a letter of the word SWEET}', group: 'vowels', why: 'the letters are S, W, E, E and T, and the repeated E is written once' },
    { prompt: '{a, e, i, o, u}', answer: '{x | x is a vowel of the English alphabet}', group: 'vowels', why: 'these are the five vowels of the English alphabet' },
    { prompt: 'N', answer: '{x | x is a natural number}', group: 'number-sets', why: 'N is the letter for 1, 2, 3, ... and it is a set, not a list' },
    { prompt: 'Z', answer: '{x | x is an integer}', group: 'number-sets', why: 'Z is the letter for ..., -2, -1, 0, 1, 2, ...' },
    { prompt: '{3, 6, 9, 12, 15, 18, ...}', answer: '{x | x is a natural multiple of 3}', group: 'threes', why: 'this list never stops, so it needs the rule without x ≤ 15' },
    { prompt: '{2, 4, 6, 8}', answer: '{x | x is a natural multiple of 2 and x ≤ 8}', group: 'evens', why: 'this list stops at 8, so its rule has to stop there too' },
    { prompt: '{4, 8, 12, 16, ...}', answer: '{x | x is a natural multiple of 4}', group: 'squares', why: 'each member is 4 times a natural number, and the list has no last member' },
    { prompt: '{A, N}', answer: '{x | x is a letter that repeats in the word BANANA}', group: 'banana', why: 'the repeating letters are A and N; B appears once' },
    { prompt: '{0, 1, 2, 3, ...}', answer: '{x | x is a whole number}', group: 'number-sets', why: 'the whole numbers add zero, and N starts at 1' },
  ],
};

// Sort a set by whether its members can be counted to the end. ArcadeSortScene, sky skin.
export const ENDLESS_OR_NOT_SORT = {
  groups: [
    { id: 'finite', label: 'Finite, with members', tone: 3, why: 'it has members, and they can be counted to the end' },
    { id: 'infinite', label: 'Infinite', tone: 1, why: 'the members never finish' },
    { id: 'empty', label: 'Empty', tone: 5, why: 'there are no members at all' },
  ],
  items: [
    { name: 'the students of your school', is: 'finite', why: 'the roll of students ends, so the count ends' },
    { name: 'the animals alive on earth', is: 'finite', myth: true, why: 'however many there are, every one alive is a single animal and the count finishes' },
    { name: 'the multiples of 5 greater than 20', is: 'infinite', why: '25, 30, 35 keep coming and there is no last one' },
    { name: 'the prime numbers', is: 'infinite', why: '2, 3, 5, 7 keep coming and there is no last one' },
    { name: 'the points on a circle', is: 'infinite', why: 'you can keep finding a point between any two you have marked' },
    { name: 'the rational numbers between 3 and 4', is: 'infinite', why: 'between any two of them there is another, so no count ends' },
    { name: 'the digits in the decimal expansion of √2', is: 'finite', myth: true, why: 'a digit can only be 0 to 9, so the set of digits that occur is a short list' },
    { name: 'the integers x with (x - 1)(x + 2)(x - 3) = 0', is: 'finite', why: 'the roots are -2, 1 and 3, so the set is {-2, 1, 3} and n is 3' },
    { name: 'the integers between 5 and 91', is: 'finite', why: 'they run from 6 to 90, and the list ends at 90' },
    { name: 'the even prime numbers', is: 'finite', why: '2 is the one even prime, so the set is {2} and it holds one member' },
    { name: 'the natural numbers less than -1', is: 'empty', why: 'the natural numbers start at 1, so no natural number is below -1' },
    { name: 'the irrational numbers whose decimal ends', is: 'empty', why: 'a decimal that ends is rational, so no irrational number can do it' },
    { name: 'the numbers that are both rational and irrational', is: 'empty', why: 'a real number is one or the other, never both' },
  ],
};

// True or false on "in" (∈) versus "inside" (⊆). ArcadeJudgeScene, doors skin.
export const SUBSET_IN_JUDGE = {
  statements: [
    { text: '1 ∈ {1}', truth: true, why: '1 is a member of the set that holds it' },
    { text: '{2} ∈ {2}', truth: false, myth: true, why: 'the members of {2} are numbers, and {2} is a set, so it is not among them' },
    { text: '{2} ∈ {{2}}', truth: true, why: 'the only member of {{2}} is the set {2}, which is exactly the thing on the left' },
    { text: '∅ ∈ {1, 2, 3}', truth: false, myth: true, why: '∅ is not one of the three numbers written down, and holding nothing is not a member' },
    { text: '∅ ⊆ {1, 2, 3}', truth: true, why: '∅ has no member that could be missing, so nothing fails the test' },
    { text: '{∅} is empty', truth: false, myth: true, why: 'it holds one thing, the empty set, so n({∅}) = 1' },
    { text: 'n({a, {a}}) = 2', truth: true, why: 'a and the set {a} are two different members' },
    { text: 'a set with 3 members has 6 subsets', truth: false, myth: true, why: 'each member is in or out on its own, which gives 2^3 = 8 subsets' },
  ],
};

// Three-ring key: three yes/no questions route each person to one of eight regions.
// ArcadeRouteScene, rail skin.
export const THREE_RING_ROUTE = {
  groups: [
    { id: 'none', label: 'None of them', tone: 5, why: 'no to cricket, quiz and science' },
    { id: 'left', label: 'Cricket only', tone: 1, why: 'yes to cricket, no to the other two' },
    { id: 'middle', label: 'Quiz only', tone: 2, why: 'yes to quiz, no to the other two' },
    { id: 'right', label: 'Science only', tone: 3, why: 'yes to science, no to the other two' },
    { id: 'lm', label: 'Cricket and quiz', tone: 4, why: 'yes to cricket and quiz, no to science' },
    { id: 'lr', label: 'Cricket and science', tone: 4, why: 'yes to cricket and science, no to quiz' },
    { id: 'mr', label: 'Quiz and science', tone: 6, why: 'yes to quiz and science, no to cricket' },
    { id: 'all', label: 'All three', tone: 6, why: 'yes to all three' },
  ],
  key: {
    ask: 'In cricket?',
    no: {
      ask: 'In quiz?',
      no: { ask: 'In science?', yes: 'right', no: 'none' },
      yes: { ask: 'In science?', yes: 'mr', no: 'middle' },
    },
    yes: {
      ask: 'In quiz?',
      no: { ask: 'In science?', yes: 'lr', no: 'left' },
      yes: { ask: 'In science?', yes: 'all', no: 'lm' },
    },
  },
  items: [
    { name: 'Ira: cricket, quiz and science', is: 'all', why: 'yes to cricket, yes to quiz, yes to science: all three' },
    { name: 'Meera: cricket and science', is: 'lr', myth: true, why: 'yes to cricket, no to quiz, yes to science: cricket and science, not quiz' },
    { name: 'Kabir: cricket and quiz', is: 'lm', why: 'yes to cricket, yes to quiz, no to science: cricket and quiz' },
    { name: 'Sana: quiz and science', is: 'mr', why: 'no to cricket, yes to quiz, yes to science: quiz and science' },
    { name: 'Aarav: cricket only', is: 'left', why: 'yes to cricket, no to quiz, no to science: cricket only' },
    { name: 'Riya: quiz only', is: 'middle', why: 'no to cricket, yes to quiz, no to science: quiz only' },
    { name: 'Vihaan: science only', is: 'right', why: 'no to cricket, no to quiz, yes to science: science only' },
    { name: 'Nisha: none of the three', is: 'none', why: 'three no answers: outside all three rings is a region too' },
    { name: 'Dev: all three chats', is: 'all', why: 'yes to cricket, yes to quiz, yes to science: all three' },
    { name: 'Tara: quiz and cricket', is: 'lm', myth: true, why: 'yes to cricket, yes to quiz, no to science: the order of the names does not matter' },
    { name: 'Rohan: science and cricket', is: 'lr', why: 'yes to cricket, no to quiz, yes to science: cricket and science' },
    { name: 'Farah: science and quiz', is: 'mr', why: 'no to cricket, yes to quiz, yes to science: quiz and science' },
  ],
};
