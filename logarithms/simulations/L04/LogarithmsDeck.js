// Logarithms chapter decks for the arcade games. Plain data, shared by the
// chapter's games; later games add NEW exports and never edit an existing one.
// Every `why` is the evidence the why card shows after a mix-up.
// `myth: true` marks a common mix-up (worth double in the boss round).

// True or false? - for ArcadeJudgeScene (L04). 7 true / 9 false.
export const LOG_MYTHS = {
  statements: [
    { text: 'log 0.01 is negative, so 0.01 is a negative number.', truth: false, myth: true, why: '0.01 is positive. Only its step is negative: 0.01 = 1/100 sits 2 steps left of 1 on the times-10 ruler.' },
    { text: 'log 0 = 0.', truth: false, myth: true, why: '0 has no place on the times-10 ruler: no power of 10 gives 0, so log 0 is not defined.' },
    { text: 'log_b 1 = 0 for every allowed base b.', truth: true, why: '1 sits at step 0 on every ruler, because b^0 = 1.' },
    { text: 'Base 1 works like any other base.', truth: false, myth: true, why: 'Every step of a times-1 ruler multiplies by 1, so it never leaves 1. Base 1 is not allowed.' },
    { text: 'The log of a negative number exists.', truth: false, myth: true, why: 'No power of a positive base is negative, so a negative number has no place on the ruler.' },
    { text: 'A magnitude 7 earthquake is twice as strong as a magnitude 5.', truth: false, myth: true, why: 'Each magnitude step is 10 times stronger, so 2 steps is 10 x 10 = 100 times, not 2.' },
    { text: 'pH 3 is twice as acidic as pH 6.', truth: false, myth: true, why: 'Each pH step is x10, and the smaller pH has more H+. pH 3 has 10 x 10 x 10 = 1000 times the H+ of pH 6.' },
    { text: '30 dB carries 3 times the sound intensity of 10 dB.', truth: false, myth: true, why: 'Each 10 dB step multiplies the intensity by 10, so a gap of 20 dB is 100 times, not 3.' },
    { text: 'log 1000 = 3.', truth: true, why: '1000 = 10 x 10 x 10: it sits at step 3 of the times-10 ruler.' },
    { text: 'A 64-team knockout takes 6 rounds.', truth: true, why: '64 = 2^6: every round halves the field, and six halvings leave one champion.' },
    { text: 'log2 32 = 16.', truth: false, myth: true, why: '16 is half of 32. The log counts steps of x2: 2, 4, 8, 16, 32 is 5 steps.' },
    { text: '9^(1/2) = 3 means log9 3 = 1/2.', truth: true, why: 'Base 9, power 1/2, result 3: the power becomes the value of the log.' },
    { text: 'log2 32 = 5.', truth: true, why: 'Five steps of x2: 2, 4, 8, 16, 32.' },
    { text: 'Each octave up doubles the frequency.', truth: true, why: 'One more octave is one more doubling, so the frequency is multiplied by 2.' },
    { text: 'log5 125 = 3.', truth: true, why: '125 = 5 x 5 x 5: step 3 of the times-5 ruler.' },
    { text: 'log 10000 = 5.', truth: false, myth: true, why: '10000 = 10^4: four zeros, so the step is 4.' },
  ],
};

// Expression -> the single log it becomes - for ArcadeMatchScene (L06).
// Product, quotient and "a plain number becomes a log" only (no power rule yet).
// `group` is the base, so distractors share the base and the learner must compute.
export const SINGLE_LOG_PAIRS = {
  pairs: [
    { prompt: 'log 2 + log 7', answer: 'log 14', group: 'b10', why: 'Joining logs multiplies the numbers inside: 2 x 7 = 14.' },
    { prompt: 'log 6 - log 3', answer: 'log 2', group: 'b10', why: 'Subtracting logs divides the numbers inside: 6 / 3 = 2.' },
    { prompt: '1 + log 2', answer: 'log 20', group: 'b10', why: '1 = log 10, so the sum is log(10 x 2).' },
    { prompt: 'log3 4 + log3 7', answer: 'log3 28', group: 'b3', why: '4 x 7 = 28: the steps add.' },
    { prompt: 'b - a, given log3 7 = a and log3 4 = b', answer: 'log3(4/7)', group: 'b3', why: 'b - a is log3 4 - log3 7, and subtracting divides: 4/7.' },
    { prompt: '3 - log2 5', answer: 'log2(8/5)', group: 'b2', myth: true, why: '3 = log2 8, so the difference is log2(8/5).' },
    { prompt: 'log 5 + log 8', answer: 'log 40', group: 'b10', why: '5 x 8 = 40.' },
    { prompt: 'log 9 - log 4', answer: 'log(9/4)', group: 'b10', why: '9 / 4 inside one log.' },
    { prompt: '1 + log 5', answer: 'log 50', group: 'b10', why: '1 = log 10, so 10 x 5 = 50.' },
    { prompt: 'log5 2 + log5 3', answer: 'log5 6', group: 'b5', why: '2 x 3 = 6 in base 5.' },
    { prompt: 'log5 25 - log5 5', answer: 'log5 5', group: 'b5', why: '25 / 5 = 5, and log5 5 = 1.' },
    { prompt: 'p + q, given log2 3 = p and log2 5 = q', answer: 'log2 15', group: 'b2', why: '3 x 5 = 15, so the steps add.' },
    { prompt: 'q - p, given log2 3 = p and log2 5 = q', answer: 'log2(5/3)', group: 'b2', why: '5/3 is a division, so q - p.' },
    { prompt: '1 + q, given log2 3 = p and log2 5 = q', answer: 'log2 10', group: 'b2', myth: true, why: '1 = log2 2, so 2 x 5 = 10.' },
    { prompt: 'log 20 - log 2', answer: 'log 10', group: 'b10', why: '20 / 2 = 10.' },
    { prompt: '4 - log2 2', answer: 'log2 8', group: 'b2', why: '4 = log2 16, and 16 / 2 = 8.' },
    { prompt: 'log7 49 - log7 7', answer: 'log7 7', group: 'b7', why: '49 / 7 = 7.' },
    { prompt: '2 + log5 3', answer: 'log5 75', group: 'b5', myth: true, why: '2 = log5 25, so 25 x 3 = 75.' },
  ],
};

// Defined or undefined? Three gates in order - for ArcadeRouteScene (L07).
// 11 defined / 9 undefined. Every "no" leads to the UNDEFINED siding.
export const LOG_DEFINED = {
  groups: [
    { id: 'defined', label: 'DEFINED', tone: 3, why: 'the base is positive and not 1, and the argument is positive' },
    { id: 'undefined', label: 'UNDEFINED', tone: 6, why: 'at least one gate fails: base not positive, base 1, or argument not positive' },
  ],
  items: [
    { name: 'log3 0', is: 'undefined', why: 'The argument is 0 and no power of 3 gives 0 - the third gate fails.' },
    { name: 'log1 5', is: 'undefined', why: 'Base 1 fails the second gate: 1 to any power is 1, never 5.' },
    { name: 'log-2 8', is: 'undefined', why: 'The base is negative - the first gate fails.' },
    { name: 'log5(-1)', is: 'undefined', why: 'The argument is -1; no power of 5 gives a negative number.' },
    { name: 'log2(1/8)', is: 'defined', why: '1/8 = 2^-3, so it sits 3 steps below 1 - the value would be -3.' },
    { name: 'log10 0.001', is: 'defined', why: '0.001 = 10^-3: below 1 but positive, so defined (step -3).' },
    { name: 'log(1/2) 4', is: 'defined', myth: true, why: 'The base 1/2 is positive and not 1; 4 = (1/2)^-2, so it passes every gate.' },
    { name: 'log4 2', is: 'defined', why: 'Base 4 passes, argument 2 passes - the value is 1/2, but routing only asks defined.' },
    { name: 'log 100', is: 'defined', why: 'No written base means base 10; 100 = 10^2.' },
    { name: 'log9(-9)', is: 'undefined', why: 'The argument is negative - the third gate fails.' },
    { name: 'log0 5', is: 'undefined', why: 'Base 0 fails the first gate.' },
    { name: 'log7 1', is: 'defined', why: '1 = 7^0, so the step count is 0 - defined for every allowed base.' },
    { name: 'log2(-8)', is: 'undefined', why: 'The argument is negative.' },
    { name: 'log10 10^6', is: 'defined', why: 'Six steps of 10 - the argument is positive and the base is fine.' },
    { name: 'log3 3', is: 'defined', why: '3 = 3^1, step count 1.' },
    { name: 'log1 0', is: 'undefined', myth: true, why: 'Two gates fail at once: the base is 1 AND the argument is 0.' },
    { name: 'log5 0.2', is: 'defined', why: '0.2 = 1/5 = 5^-1: a decimal below 1 can still be a power of 5.' },
    { name: 'log-3(-3)', is: 'undefined', myth: true, why: 'Base and argument match, but the base is negative - the first gate fails before anything else.' },
    { name: 'log2 1024', is: 'defined', why: '1024 = 2^10: step 10 of the times-2 ruler.' },
    { name: 'log0.5 0.25', is: 'defined', why: 'The base 0.5 is positive and not 1; 0.25 = 0.5^2.' },
  ],
  key: {
    ask: 'Is the base more than 0?',
    no: 'undefined',
    yes: {
      ask: 'Is the base not 1?',
      no: 'undefined',
      yes: {
        ask: 'Is the argument more than 0?',
        yes: 'defined',
        no: 'undefined',
      },
    },
  },
};
