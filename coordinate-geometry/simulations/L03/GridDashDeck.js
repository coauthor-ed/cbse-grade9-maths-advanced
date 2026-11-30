// The arcade decks of the Coordinate Geometry chapter (class 9). One file per
// chapter, shared by its arcade slides: each arcade adds its own NEW export
// here and never edits an existing one. (The file name is historical; the
// arcades import it by this name.)
//
// A deck is plain data in book words: point, quadrant, x-axis, y-axis,
// origin, slope, line, intercept, parallel, perpendicular and the three forms
// of a line. Every `why` is the one line the why card shows after a mix-up, so
// write it as EVIDENCE (the two signs, the subtraction) and never as a
// restated answer. `myth: true` marks an item students commonly get wrong: it
// is worth double in the boss round. Nothing in an item's name, art or colour
// may give its bin away.
//
// Learner-visible text goes through mathMinus(): a hyphen that is a minus
// sign (before a digit or a letter, after a space, "(" or the start) and the
// spaced binary minus " - " become the real minus sign. Hyphens inside words
// (x-axis, y-intercept, slope-intercept) stay hyphens, so prose here never
// uses " - " as a dash.

const MINUS = '\u2212';
const mathMinus = (s) => (typeof s === 'string'
  ? s.replace(/ - /g, ` ${MINUS} `).replace(/(^|[\s(=,/])-(?=[0-9A-Za-z(])/g, `$1${MINUS}`)
  : s);
const KEYS = ['name', 'label', 'why', 'text', 'prompt', 'answer'];
const tidy = (o) => {
  const out = { ...o };
  for (const k of KEYS) if (k in out) out[k] = mathMinus(out[k]);
  return out;
};
const tidyDeck = (d) => {
  const out = { ...d };
  for (const k of ['groups', 'items', 'statements', 'pairs']) if (d[k]) out[k] = d[k].map(tidy);
  return out;
};

// Which quadrant does a point lie in? - for ArcadeSortScene (sky skin).
// Five bins: I, II, III, IV and "on an axis" (a zero coordinate means no
// quadrant at all). Points on an axis and reflected pairs are the marked
// myths: they are where the sign rule is usually slipped.
export const QUADRANT_SORT_DECK = tidyDeck({
  groups: [
    { id: 'I', label: 'I', tone: 1, why: 'x positive and y positive: right of the y-axis, above the x-axis' },
    { id: 'II', label: 'II', tone: 3, why: 'x negative and y positive: left of the y-axis, above the x-axis' },
    { id: 'III', label: 'III', tone: 5, why: 'x negative and y negative: left of the y-axis, below the x-axis' },
    { id: 'IV', label: 'IV', tone: 6, why: 'x positive and y negative: right of the y-axis, below the x-axis' },
    { id: 'axis', label: 'On an axis', tone: 8, why: 'one coordinate is 0, so the point is on an axis and in no quadrant' },
  ],
  items: [
    // -- quadrant I: x > 0, y > 0
    { name: '(5, 2)', is: 'I', why: 'x = 5 is positive and y = 2 is positive, so I' },
    { name: '(9, 4)', is: 'I', why: 'x = 9 is positive and y = 4 is positive, so I' },
    { name: '(8, 1)', is: 'I', why: 'x = 8 is positive and y = 1 is positive, so I' },
    { name: '(2, 3)', is: 'I', myth: true, why: 'x = 2 and y = 3 are both positive, so I; its reflection in the x-axis, (2, -3), is in IV' },
    // -- quadrant II: x < 0, y > 0
    { name: '(-8, 5)', is: 'II', why: 'x = -8 is negative and y = 5 is positive, so II' },
    { name: '(-5, 4)', is: 'II', why: 'x = -5 is negative and y = 4 is positive, so II' },
    { name: '(-6, 6)', is: 'II', why: 'x = -6 is negative and y = 6 is positive, so II' },
    { name: '(-2, 3)', is: 'II', myth: true, why: 'x = -2 is negative and y = 3 is positive, so II; reflecting (2, 3) in the y-axis changes the sign of x only' },
    { name: '(-7, 2)', is: 'II', myth: true, why: 'x = -7 is negative and y = 2 is positive, so II; reflecting (7, -2) in the origin changes both signs' },
    // -- quadrant III: x < 0, y < 0
    { name: '(-6, -1)', is: 'III', why: 'x = -6 and y = -1 are both negative, so III' },
    { name: '(-1, -6)', is: 'III', why: 'x = -1 and y = -6 are both negative, so III; swapping the coordinates of (-6, -1) keeps it in III' },
    { name: '(-3, -3)', is: 'III', why: 'x = -3 and y = -3 are both negative, so III' },
    { name: '(-9, -8)', is: 'III', why: 'x = -9 and y = -8 are both negative, so III' },
    // -- quadrant IV: x > 0, y < 0
    { name: '(4, -7)', is: 'IV', why: 'x = 4 is positive and y = -7 is negative, so IV' },
    { name: '(3, -9)', is: 'IV', why: 'x = 3 is positive and y = -9 is negative, so IV' },
    { name: '(10, -1)', is: 'IV', why: 'x = 10 is positive and y = -1 is negative, so IV' },
    { name: '(7, -2)', is: 'IV', myth: true, why: 'x = 7 is positive and y = -2 is negative, so IV; its reflection in the origin is (-7, 2)' },
    { name: '(2, -3)', is: 'IV', myth: true, why: 'x = 2 is positive and y = -3 is negative, so IV; reflecting (2, 3) in the x-axis changes the sign of y only' },
    // -- on an axis: a zero coordinate means no quadrant
    { name: '(0, -4)', is: 'axis', myth: true, why: 'x = 0, so the point is on the y-axis and in no quadrant' },
    { name: '(6, 0)', is: 'axis', myth: true, why: 'y = 0, so the point is on the x-axis and in no quadrant' },
    { name: '(-4, 0)', is: 'axis', myth: true, why: 'y = 0, so the point is on the x-axis and in no quadrant' },
    { name: '(0, 7)', is: 'axis', myth: true, why: 'x = 0, so the point is on the y-axis and in no quadrant' },
    { name: '(-2, 0)', is: 'axis', myth: true, why: 'y = 0, so the point is on the x-axis and in no quadrant' },
    { name: '(0, 0)', is: 'axis', myth: true, why: 'x = 0 and y = 0: the origin O lies on both axes, in no quadrant' },
  ],
});

// Which kind of slope does a line have? - for ArcadeSortScene (belt skin).
// Four bins: positive, negative, zero and undefined. A line given by two
// points needs one subtraction for the rise and one for the run; a line
// written y = k or x = k shows at once which coordinate never changes. The
// horizontal and vertical lines are the marked myths: calling a vertical line
// slope 0 (or a horizontal line undefined) is the commonest slip.
export const SLOPE_TYPE_DECK = tidyDeck({
  groups: [
    { id: 'positive', label: 'Positive', tone: 3, why: 'the line rises: y grows as x grows' },
    { id: 'negative', label: 'Negative', tone: 6, why: 'the line falls: y gets smaller as x grows' },
    { id: 'zero', label: 'Zero', tone: 5, why: 'y never changes, so the rise is 0 and m = 0' },
    { id: 'undefined', label: 'Undefined', tone: 1, why: 'x never changes, so the run is 0 and the slope is undefined' },
  ],
  items: [
    // -- positive: rise and run have the same sign
    { name: '(0, 1) to (4, 3)', is: 'positive', why: 'rise 3 - 1 = 2, run 4 - 0 = 4, so m = 2/4, positive' },
    { name: '(1, 2) to (5, 4)', is: 'positive', why: 'rise 4 - 2 = 2, run 5 - 1 = 4, so m = 2/4, positive' },
    { name: '(-3, 1) to (1, 5)', is: 'positive', why: 'rise 5 - 1 = 4, run 1 - (-3) = 4, so m = 1, positive' },
    { name: '(2, 0) to (5, 9)', is: 'positive', why: 'rise 9 - 0 = 9, run 5 - 2 = 3, so m = 3, positive' },
    { name: '(-4, -2) to (-1, 4)', is: 'positive', why: 'rise 4 - (-2) = 6, run -1 - (-4) = 3, so m = 2: negative coordinates, positive slope' },
    { name: '(0, 0) to (7, 2)', is: 'positive', why: 'rise 2 - 0 = 2, run 7 - 0 = 7, so m = 2/7, positive' },
    { name: '(0, 1) to (2, 3)', is: 'positive', why: 'rise 3 - 1 = 2, run 2 - 0 = 2, so m = 1, positive; (0, 3) to (2, 1) uses the same numbers and falls' },
    // -- negative: rise and run have opposite signs
    { name: '(0, 3) to (2, 1)', is: 'negative', why: 'rise 1 - 3 = -2, run 2 - 0 = 2, so m = -1, negative' },
    { name: '(0, 6) to (3, 0)', is: 'negative', why: 'rise 0 - 6 = -6, run 3 - 0 = 3, so m = -2, negative' },
    { name: '(-1, 5) to (3, 1)', is: 'negative', why: 'rise 1 - 5 = -4, run 3 - (-1) = 4, so m = -1, negative' },
    { name: '(2, 1) to (6, 0)', is: 'negative', why: 'rise 0 - 1 = -1, run 6 - 2 = 4, so m = -1/4, negative' },
    { name: '(-4, 2) to (0, 0)', is: 'negative', why: 'rise 0 - 2 = -2, run 0 - (-4) = 4, so m = -1/2, negative' },
    { name: '(0, 0) to (5, -2)', is: 'negative', why: 'rise -2 - 0 = -2, run 5 - 0 = 5, so m = -2/5, negative' },
    // -- zero: horizontal, y never changes
    { name: 'the line y = 3', is: 'zero', myth: true, why: 'every point has y = 3, so the rise is 0 and m = 0' },
    { name: 'the line y = -2', is: 'zero', myth: true, why: 'every point has y = -2, so the rise is 0 and m = 0' },
    { name: 'the line y = 0', is: 'zero', why: 'this is the x-axis: every point has y = 0, so the rise is 0 and m = 0' },
    { name: '(1, 0) to (6, 0)', is: 'zero', why: 'rise 0 - 0 = 0, run 6 - 1 = 5, so m = 0' },
    { name: '(-3, 2) to (4, 2)', is: 'zero', why: 'rise 2 - 2 = 0, run 4 - (-3) = 7, so m = 0' },
    // -- undefined: vertical, x never changes
    { name: 'the line x = -3', is: 'undefined', myth: true, why: 'every point has x = -3, so the run is 0 and the slope is undefined' },
    { name: 'the line x = 2', is: 'undefined', myth: true, why: 'every point has x = 2, so the run is 0 and the slope is undefined' },
    { name: 'the line x = 0', is: 'undefined', why: 'this is the y-axis: every point has x = 0, so the run is 0 and the slope is undefined' },
    { name: '(4, 1) to (4, 7)', is: 'undefined', why: 'run 4 - 4 = 0, and we cannot divide the rise 6 by 0: undefined' },
    { name: '(-2, -5) to (-2, 3)', is: 'undefined', why: 'run -2 - (-2) = 0, and we cannot divide the rise 8 by 0: undefined' },
  ],
});

// True or false about slopes and intercepts - for ArcadeJudgeScene (cards skin).
// Eleven true and thirteen false, so "always false" never wins. The `why` is
// the evidence the card is graded against: a number or a defining fact. A false
// card states the wrong idea plainly; its `why` gives the correction.
export const MYTH_JUDGE_DECK = tidyDeck({
  statements: [
    { text: 'A vertical line has slope 0.', truth: false, myth: true, why: 'a vertical line has run 0, so its slope is undefined; slope 0 belongs to a horizontal line' },
    { text: 'A longer segment of a line is always steeper.', truth: false, why: 'slope is rise over run, so length does not decide it: a long segment can have a small slope' },
    { text: 'Lines with slopes 2 and -2 are perpendicular.', truth: false, myth: true, why: 'the product of the slopes is 2 \u00d7 (-2) = -4; perpendicular lines need -1' },
    { text: 'A line cuts the y-axis at a point with x = 0.', truth: true, why: 'every point on the y-axis has x = 0, so the point is (0, c)' },
    { text: 'The line y = 2x - 6 cuts the y-axis at (0, -6).', truth: true, why: 'put x = 0: y = 2(0) - 6 = -6' },
    { text: 'The line y = 2x - 6 cuts the x-axis at (0, -6).', truth: false, myth: true, why: 'on the x-axis y = 0, so 2x - 6 = 0 and x = 3: the point is (3, 0)' },
    { text: 'The lines y = 3x + 1 and y = 3x - 4 are parallel.', truth: true, why: 'both slopes are 3 and the y-intercepts differ, so the lines are parallel' },
    { text: 'Slope -1/2 is less steep than slope 1/2.', truth: false, myth: true, why: 'the sign gives the direction, not the steepness: both change y by 1 unit over a run of 2' },
    { text: 'A line with slope 0 is parallel to the x-axis.', truth: true, why: 'rise 0 means y never changes, so the line is horizontal' },
    { text: 'The line x = 4 has slope 4.', truth: false, myth: true, why: 'x = 4 is a vertical line: its run is 0, so its slope is undefined' },
    { text: 'In y = mx + c, c is the y-intercept.', truth: true, why: 'put x = 0 and y = c, so the line cuts the y-axis at (0, c)' },
    { text: 'The line y = -4x + 3 rises from left to right.', truth: false, myth: true, why: 'm = -4 is negative, so the line falls from left to right' },
    { text: 'The line y = x/2 + 2 cuts the x-axis at (-4, 0).', truth: true, why: 'put y = 0: x/2 = -2, so x = -4' },
    { text: 'Putting y = 0 finds the y-intercept.', truth: false, why: 'y = 0 is true on the x-axis, so it finds the x-intercept; put x = 0 for the y-intercept' },
    { text: 'Parallel lines have slopes whose product is -1.', truth: false, myth: true, why: 'parallel lines have equal slopes; a product of -1 is the rule for perpendicular lines' },
    { text: 'Two lines with equal slopes and different y-intercepts never meet.', truth: true, why: 'equal slopes make the lines parallel, so the gap between them never changes' },
    { text: 'The x-intercept is where a line cuts the x-axis.', truth: true, why: 'that point has y = 0, and its x-coordinate is the x-intercept' },
    { text: 'A steeper line needs a bigger run for the same rise.', truth: false, myth: true, why: 'm = rise/run, so for the same rise a steeper line has a smaller run' },
    { text: 'The line y = 5x - 12 cuts the y-axis 12 units below the origin.', truth: true, why: 'put x = 0: y = -12, so the point is (0, -12)' },
    { text: 'Lines with slopes 1/2 and 2 are perpendicular.', truth: false, myth: true, why: 'the product of the slopes is 1/2 \u00d7 2 = 1, not -1' },
    { text: 'The line through (0, -3) and (2, 1) is y = 2x - 3.', truth: true, why: 'rise 1 - (-3) = 4 over run 2 gives m = 2, and it cuts the y-axis at (0, -3), so c = -3' },
    { text: 'Every line can be written as y = mx + c.', truth: false, myth: true, why: 'a vertical line such as x = 4 has run 0, so it has no slope m; only the general form covers it' },
    { text: 'The line y = x/2 + 2 cuts the y-axis 2 units above the origin.', truth: true, why: 'c = 2, so the line cuts the y-axis at (0, 2)' },
    { text: 'Adding 3 to c moves the line 3 units to the right.', truth: false, myth: true, why: 'adding 3 to c moves the line 3 units up, parallel to itself; the slope stays the same' },
  ],
});

// Match the form: what you know <-> the form that uses it, and an equation <->
// what it tells you - for ArcadeMatchScene (range skin).
// The `why` is the evidence the why card shows after a mix-up: the rule behind
// the pair, never the pair's answer restated.
export const LINE_FORMS_MATCH_DECK = tidyDeck({
  // Every prompt is unique and names what it asks, and no other answer in the
  // deck is also true for it (distractors come from the same group first,
  // then from any group).
  pairs: [
    // -- form: what you know decides the form
    { prompt: 'Form built from the slope and the y-intercept', answer: 'y = mx + c', group: 'form', why: 'slope-intercept form: m is the slope and c is the y-intercept' },
    { prompt: 'Form built from the x-intercept and the y-intercept', answer: 'x/a + y/b = 1', group: 'form', why: 'intercept form: a is the x-intercept and b is the y-intercept' },
    { prompt: 'Form that writes every line, vertical lines too', answer: 'Ax + By + C = 0', group: 'form', why: 'general form: with B = 0 it writes a vertical line' },
    // -- reading: an equation and what it tells you
    { prompt: 'slope of 2x + 3y - 6 = 0', answer: 'slope -2/3', group: 'reading', myth: true, why: 'in general form the slope is -A/B = -2/3' },
    { prompt: 'y-intercept of 3x - 4y + 12 = 0', answer: 'y-intercept 3', group: 'reading', why: 'put x = 0: -4y + 12 = 0, so y = 3' },
    { prompt: 'x-intercept of 2x + 3y - 6 = 0', answer: 'x-intercept 3', group: 'reading', why: 'put y = 0: 2x - 6 = 0, so x = 3' },
    { prompt: 'slope of 5x - 4y + 25 = 0', answer: 'slope 5/4', group: 'reading', why: 'in general form the slope is -A/B = -5/(-4) = 5/4' },
    { prompt: 'slope of y = x/2 + 2', answer: 'slope 1/2', group: 'reading', why: 'x/2 is (1/2)x, so m = 1/2' },
    { prompt: 'same line as x/4 + y/4 = 1, without fractions', answer: 'the line x + y = 4', group: 'reading', why: 'multiply both sides by 4' },
    { prompt: 'x = 4 written as Ax + By + C = 0', answer: '1x + 0y - 4 = 0', group: 'reading', myth: true, why: 'general form with A = 1, B = 0, C = -4: B = 0 makes the line vertical' },
    { prompt: 'both intercepts of x - y = -9', answer: 'x-intercept -9, y-intercept 9', group: 'reading', myth: true, why: 'put y = 0 for the x-intercept and x = 0 for the y-intercept' },
    // -- rule: what each form always tells you
    { prompt: 'Ax + By + C = 0 is a line when', answer: 'A and B are not both 0', group: 'rule', why: 'otherwise the equation has no x and no y in it' },
    { prompt: 'Ax + By + C = 0 with B = 0 and A not 0 is', answer: 'a vertical line', group: 'rule', why: 'it says x = -C/A: the run is 0, so the slope is undefined' },
    { prompt: 'what a and b are in x/a + y/b = 1', answer: 'a is the x-intercept, b is the y-intercept', group: 'rule', myth: true, why: 'put y = 0 and x = a; put x = 0 and y = b' },
    { prompt: 'what c is in y = mx + c', answer: 'c is the y-intercept', group: 'rule', why: 'put x = 0 and y = c' },
  ],
});
