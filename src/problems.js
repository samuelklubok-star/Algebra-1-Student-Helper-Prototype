/*
 * Algebra Step Checker: practice problems and the common-mistake catalog.
 * Problems are written in the style of the NY Algebra I Regents (not copied from exams).
 * Each problem has sample work with one planted mistake (for demos) and a correct solution (for tests).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckData = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var topics = [
    { id: 'linear', label: 'Equations' },
    { id: 'inequality', label: 'Inequalities' },
    { id: 'expression', label: 'Simplify & factor' },
    { id: 'quadratic', label: 'Quadratics' },
    { id: 'system', label: 'Systems' },
    { id: 'word', label: 'Word problems' }
  ];

  var problems = [
    // ---------------------------------------------------------------- equations
    { id: 'lin-1', topic: 'linear', text: 'Solve 2(x + 3) = 14',
      sample: ['2x + 3 = 14', '2x = 11', 'x = 5.5'],
      solution: ['2x + 6 = 14', '2x = 8', 'x = 4'] },
    { id: 'lin-2', topic: 'linear', text: 'Solve 5x − 7 = 3x + 9',
      sample: ['2x − 7 = 9', '2x = 2', 'x = 1'],
      solution: ['2x − 7 = 9', '2x = 16', 'x = 8'] },
    { id: 'lin-3', topic: 'linear', text: 'Solve −3(x − 4) + 2x = 10',
      sample: ['−3x − 12 + 2x = 10', '−x − 12 = 10', '−x = 22', 'x = −22'],
      solution: ['−3x + 12 + 2x = 10', '−x + 12 = 10', '−x = −2', 'x = 2'] },
    { id: 'lin-4', topic: 'linear', text: 'Solve (2/3)x − 4 = 6',
      sample: ['2x − 4 = 18', '2x = 22', 'x = 11'],
      solution: ['(2/3)x = 10', 'x = 15'] },
    { id: 'lin-5', topic: 'linear', text: 'Solve 4(x − 1) − 2(x + 3) = 0',
      sample: ['4x − 4 − 2x + 6 = 0', '2x + 2 = 0', 'x = −1'],
      solution: ['4x − 4 − 2x − 6 = 0', '2x − 10 = 0', '2x = 10', 'x = 5'] },
    { id: 'lin-6', topic: 'linear', text: 'Solve 0.5(6x + 8) = 2x + 9',
      sample: ['3x + 8 = 2x + 9', 'x + 8 = 9', 'x = 1'],
      solution: ['3x + 4 = 2x + 9', 'x + 4 = 9', 'x = 5'] },

    // ---------------------------------------------------------------- inequalities
    { id: 'ineq-1', topic: 'inequality', text: 'Solve 3x − 5 > 10',
      sample: ['3x > 15', 'x ≥ 5'],
      solution: ['3x > 15', 'x > 5'] },
    { id: 'ineq-2', topic: 'inequality', text: 'Solve −2x + 7 ≤ 15',
      sample: ['−2x ≤ 8', 'x ≤ −4'],
      solution: ['−2x ≤ 8', 'x ≥ −4'] },
    { id: 'ineq-3', topic: 'inequality', text: 'Solve 4 − 3x < 2x − 11',
      sample: ['−5x < −15', 'x < 3'],
      solution: ['−5x < −15', 'x > 3'] },
    { id: 'ineq-4', topic: 'inequality', text: 'Solve 2(x + 1) ≥ 5x − 7',
      sample: ['2x + 1 ≥ 5x − 7', '−3x ≥ −8', 'x ≤ 8/3'],
      solution: ['2x + 2 ≥ 5x − 7', '−3x ≥ −9', 'x ≤ 3'] },
    { id: 'ineq-5', topic: 'inequality', text: 'Solve −5 < 2x + 1 ≤ 9',
      sample: ['−6 < 2x ≤ 8', '−6 < x ≤ 8'],
      solution: ['−6 < 2x ≤ 8', '−3 < x ≤ 4'] },

    // ---------------------------------------------------------------- simplify and factor
    { id: 'expr-1', topic: 'expression', text: 'Simplify 3(x − 4) + 2x',
      sample: ['3x − 4 + 2x', '5x − 4'],
      solution: ['3x − 12 + 2x', '5x − 12'] },
    { id: 'expr-2', topic: 'expression', text: 'Simplify 2x(x + 5) − 3x',
      sample: ['2x² + 5 − 3x'],
      solution: ['2x² + 10x − 3x', '2x² + 7x'] },
    { id: 'expr-3', topic: 'expression', text: 'Simplify (x + 3)²',
      sample: ['x² + 9'],
      solution: ['(x + 3)(x + 3)', 'x² + 3x + 3x + 9', 'x² + 6x + 9'] },
    { id: 'expr-4', topic: 'expression', text: 'Simplify (2x − 1)(x + 4)',
      sample: ['2x² + 8x − x + 4', '2x² + 7x + 4'],
      solution: ['2x² + 8x − x − 4', '2x² + 7x − 4'] },
    { id: 'expr-5', topic: 'expression', text: 'Simplify 4x² − 3x + 2 − (x² − 5x + 6)',
      sample: ['4x² − 3x + 2 − x² − 5x + 6', '3x² − 8x + 8'],
      solution: ['4x² − 3x + 2 − x² + 5x − 6', '3x² + 2x − 4'] },
    { id: 'expr-6', topic: 'expression', text: 'Factor x² − x − 12',
      sample: ['(x − 3)(x + 4)'],
      solution: ['(x − 4)(x + 3)'] },

    // ---------------------------------------------------------------- quadratics
    { id: 'quad-1', topic: 'quadratic', text: 'Solve x² + 3x − 10 = 0',
      sample: ['(x − 5)(x + 2) = 0', 'x = 5 or x = −2'],
      solution: ['(x + 5)(x − 2) = 0', 'x + 5 = 0 or x − 2 = 0', 'x = −5 or x = 2'] },
    { id: 'quad-2', topic: 'quadratic', text: 'Solve x² − 9x + 20 = 0',
      sample: ['(x − 4)(x − 5) = 0', 'x = −4 or x = −5'],
      solution: ['(x − 4)(x − 5) = 0', 'x = 4 or x = 5'] },
    { id: 'quad-3', topic: 'quadratic', text: 'Solve x² − 49 = 0',
      sample: ['x² = 49', 'x = 7'],
      solution: ['x² = 49', 'x = ±7'] },
    { id: 'quad-4', topic: 'quadratic', text: 'Solve 2x² + 5x − 3 = 0',
      sample: ['(2x − 1)(x + 3) = 0', '2x − 1 = 0 or x + 3 = 0', 'x = 1 or x = −3'],
      solution: ['(2x − 1)(x + 3) = 0', '2x − 1 = 0 or x + 3 = 0', 'x = 1/2 or x = −3'] },
    { id: 'quad-5', topic: 'quadratic', text: 'Solve x² = 6x',
      sample: ['x = 6'],
      solution: ['x² − 6x = 0', 'x(x − 6) = 0', 'x = 0 or x = 6'] },
    { id: 'quad-6', topic: 'quadratic', text: 'Solve x² + 3x − 5 = 0',
      sample: ['x = (−3 ± √(−3² + 20))/2', 'x = (−3 ± √11)/2'],
      solution: ['x = (−3 ± √(9 + 20))/2', 'x = (−3 ± √29)/2'] },
    { id: 'quad-7', topic: 'quadratic', text: 'Solve x² − 4x − 4 = 0',
      sample: ['x = (4 ± √(16 + 16))/2', 'x = (4 ± √32)/2', 'x = (4 ± 4√2)/2', 'x = 4 ± 2√2'],
      solution: ['x = (4 ± √(16 + 16))/2', 'x = (4 ± √32)/2', 'x = (4 ± 4√2)/2', 'x = 2 ± 2√2'] },
    { id: 'quad-8', topic: 'quadratic', text: 'Solve x² + 4x − 3 = 0 by completing the square',
      sample: ['x² + 4x = 3', 'x² + 4x + 4 = 3', '(x + 2)² = 3', 'x + 2 = ±√3', 'x = −2 ± √3'],
      solution: ['x² + 4x = 3', 'x² + 4x + 4 = 7', '(x + 2)² = 7', 'x + 2 = ±√7', 'x = −2 ± √7'] },

    // ---------------------------------------------------------------- systems of two linear equations
    { id: 'sys-1', topic: 'system', text: 'Solve the system: y = 2x + 1 and x + y = 7',
      sample: ['2x + 1 = 2x + 1'],
      solution: ['x + (2x + 1) = 7', '3x + 1 = 7', '3x = 6', 'x = 2', 'y = 2(2) + 1', 'y = 5'] },
    { id: 'sys-2', topic: 'system', text: 'Solve the system: 2x + 3y = 12 and 4x − 3y = 6',
      sample: ['6x = 18', 'x = 3', '2(3) + 3y = 12', '6 + 3y = 12', '3y = 18', 'y = 6'],
      solution: ['6x = 18', 'x = 3', '2(3) + 3y = 12', '6 + 3y = 12', '3y = 6', 'y = 2'] },
    { id: 'sys-3', topic: 'system', text: 'Solve the system: 3x + 2y = 16 and 4y − 3x = 14',
      sample: ['7x − y = 30'],
      solution: ['6y = 30', 'y = 5', '3x + 2(5) = 16', '3x + 10 = 16', '3x = 6', 'x = 2'] },
    { id: 'sys-4', topic: 'system', text: 'Solve the system: y = 3x − 2 and 6x − 2y = 8',
      sample: ['6x − 2(3x − 2) = 8', '6x − 6x + 4 = 8', '4 = 8', 'infinitely many solutions'],
      solution: ['6x − 2(3x − 2) = 8', '6x − 6x + 4 = 8', '4 = 8', 'no solution'] },

    // ---------------------------------------------------------------- word problems
    // The student sees the story and writes their own equation first; target is the hidden equation
    // it is checked against (any equation with the same solutions counts).
    { id: 'word-1', topic: 'word', title: 'Saving each week', target: '25 + 8w = 89',
      story: 'Maya has $25 saved. She adds $8 every week. Let w be the number of weeks. After how many weeks will she have $89?',
      sample: ['8 + 25w = 89', '25w = 81', 'w = 81/25'],
      solution: ['25 + 8w = 89', '8w = 64', 'w = 8'] },
    { id: 'word-2', topic: 'word', title: 'Draining a tank', target: '600 − 15m = 150',
      story: 'A tank holds 600 gallons of water. It drains 15 gallons each minute. Let m be the number of minutes. After how many minutes will 150 gallons be left?',
      sample: ['600 + 15m = 150', '15m = −450', 'm = −30'],
      solution: ['600 − 15m = 150', '−15m = −450', 'm = 30'] },
    { id: 'word-3', topic: 'word', title: 'Bake sale goal', target: '120 + 2c ≥ 300',
      story: 'A club already has $120. It sells cookies for $2 each. It needs at least $300 in all. Let c be the number of cookies. How many cookies must it sell?',
      sample: ['120 + 2c ≤ 300', '2c ≤ 180', 'c ≤ 90'],
      solution: ['120 + 2c ≥ 300', '2c ≥ 180', 'c ≥ 90'] },
    { id: 'word-4', topic: 'word', title: 'Phone data', target: '20 + 5g ≤ 50',
      story: 'A phone plan costs $20 a month plus $5 for each gigabyte of data. Jordan can spend at most $50 a month. Let g be the number of gigabytes. How many gigabytes can Jordan buy?',
      sample: ['5 + 20g ≤ 50', '20g ≤ 45', 'g ≤ 9/4'],
      solution: ['20 + 5g ≤ 50', '5g ≤ 30', 'g ≤ 6'] },
    { id: 'word-5', topic: 'word', title: 'Growing bacteria', target: '100(2)^h = 3200',
      story: 'A lab starts with 100 bacteria. The number doubles every hour. Let h be the number of hours. After how many hours will there be 3,200 bacteria?',
      sample: ['100 + 2h = 3200', '2h = 3100', 'h = 1550'],
      solution: ['100(2)^h = 3200', '2^h = 32', 'h = 5'] },
    { id: 'word-6', topic: 'word', title: 'Town growth', target: '2000(1.1)^t = 2420',
      story: 'A town has 2,000 people. Its population grows by 10% each year. Let t be the number of years. After how many years will it have 2,420 people?',
      sample: ['2000(0.1)^t = 2420'],
      solution: ['2000(1.1)^t = 2420', '1.1^t = 1.21', 't = 2'] },
    { id: 'word-7', topic: 'word', title: 'Two gyms', target: '40 + 10m = 15m',
      story: 'Gym A costs $40 to join plus $10 a month. Gym B costs $15 a month and nothing to join. Let m be the number of months. After how many months do the two gyms cost the same?',
      sample: ['40m + 10 = 15m', '10 = −25m', 'm = −2/5'],
      solution: ['40 + 10m = 15m', '40 = 5m', 'm = 8'] },
    { id: 'word-8', topic: 'word', title: 'Rectangle garden', target: '2w + 2(2w + 3) = 54',
      story: 'A garden is a rectangle. Its length is 3 feet more than twice its width. The perimeter is 54 feet. Let w be the width in feet. What is the width?',
      sample: ['2w + 2(2w + 3) = 54', '2w + 4w + 3 = 54', '6w + 3 = 54', '6w = 51', 'w = 8.5'],
      solution: ['2w + 2(2w + 3) = 54', '2w + 4w + 6 = 54', '6w + 6 = 54', '6w = 48', 'w = 8'] }
  ];

  // Common Algebra 1 mistakes. {n} = the wrong line, {p} = the line before it.
  // question = hint 1 (a guiding question), nudge = hint 2 (points at the spot).
  var mistakes = [
    { id: 'distribute-partial', label: 'Distributed to only part of the parentheses',
      question: 'When a number multiplies a group in parentheses, which terms inside the group does it multiply?',
      nudge: 'Look at {n}. Check that the number outside the parentheses multiplied every term inside, not only the first one.' },
    { id: 'distribute-negative', label: 'Sign error with a negative and parentheses',
      question: 'When you multiply a group by a negative number, or subtract a whole group, what happens to the sign of each term inside?',
      nudge: 'In {n}, check the sign of every term that came out of the parentheses. A negative times a negative is positive.' },
    { id: 'move-term-sign', label: 'Moved a term to the other side without changing its sign',
      question: 'Moving a term to the other side really means adding or subtracting it on both sides. What does that do to its sign?',
      nudge: 'In {n}, find the term that changed sides. Write out what you added or subtracted on both sides.' },
    { id: 'divide-one-term', label: 'Divided only some of the terms',
      question: 'When you divide one side by a number, does every term on that side get divided?',
      nudge: 'In {n}, check each term on both sides. Was every one divided by the same number?' },
    { id: 'inverse-operation', label: 'Used the wrong opposite operation',
      question: 'What operation connects the number to x, and which operation undoes it?',
      nudge: 'In {n}, the number is multiplied or divided with x. Did you undo it with the opposite operation?' },
    { id: 'sign-slip', label: 'Lost or changed a negative sign',
      question: 'Which signs changed between {p} and {n}? Was each change allowed?',
      nudge: 'Compare the signs in {n} with {p}, one term at a time.' },
    { id: 'arithmetic', label: 'Arithmetic slip',
      question: 'Check the arithmetic in {n}. What do you get if you work that part out again slowly?',
      nudge: 'Redo the calculation in {n} on the side of your paper, one operation at a time.' },
    { id: 'combine-unlike', label: 'Combined unlike terms',
      question: 'Can an x-term and a plain number be added into one term? Which terms are like terms?',
      nudge: 'In {n}, only terms with the same variable part (like 3x and 2x) can be combined.' },
    { id: 'inequality-flip', label: 'Didn’t flip the inequality after multiplying or dividing by a negative',
      question: 'What happens to the inequality symbol when you multiply or divide both sides by a negative number?',
      nudge: 'Pick a number that makes {p} true. Does it make {n} true too? Then look at the symbol.' },
    { id: 'inequality-endpoint', label: 'Changed whether the boundary is included (< vs ≤)',
      question: 'Is the boundary number itself a solution? Which symbol shows that?',
      nudge: 'Compare the inequality symbols in {p} and {n}. Did any step change whether the boundary is included?' },
    { id: 'square-binomial', label: 'Squared a sum term by term',
      question: 'What does (a + b)² mean if you write it as a multiplication?',
      nudge: 'In {n}, write the square as two copies of the group multiplied together, then multiply every term by every term.' },
    { id: 'factoring', label: 'Factors don’t multiply back to the original',
      question: 'If you multiply your factors back together, do you get the expression from {p}?',
      nudge: 'Check {n} by multiplying the factors out. Look closely at the middle term and its sign.' },
    { id: 'zero-product', label: 'Solved the factors with the wrong sign',
      question: 'If (x − a) = 0, what value of x makes that factor equal zero?',
      nudge: 'In {n}, set each factor equal to 0 and solve each small equation separately.' },
    { id: 'lost-solution', label: 'Lost a solution',
      question: 'Could another value of x also work? What happens when you divide by something that contains x, or take a square root?',
      nudge: 'Check {n}: a square root has a positive and a negative answer, and dividing by x can throw away x = 0.' },
    { id: 'extra-solution', label: 'Added a value that doesn’t work',
      question: 'Does every value you found make the original problem true?',
      nudge: 'Plug each value from {n} into the original problem and see which ones work.' },
    { id: 'exponent-rules', label: 'Exponent rule error',
      question: 'What does x² · x³ mean if you write out every x?',
      nudge: 'In {n}, count how many x’s are multiplied in total.' },
    { id: 'fraction-clearing', label: 'Didn’t multiply every term when clearing a fraction',
      question: 'When you multiply both sides to clear a fraction, does every term get multiplied?',
      nudge: 'In {n}, check that each term on both sides was multiplied by the same number.' },
    { id: 'changed-symbol', label: 'Changed the symbol between lines',
      question: 'Which symbol (=, <, ≤, >, ≥) should carry through every line?',
      nudge: 'Compare the symbol in {n} with the one in {p}.' },
    { id: 'changed-type', label: 'Turned an expression into an equation',
      question: 'Simplifying keeps the expression’s value the same. Should this line have an equals sign with something new on the other side?',
      nudge: 'In {n}, write only the simplified expression, or chain equal expressions together.' },
    { id: 'substituted-same-equation', label: 'Put the expression back into the equation it came from',
      question: 'Which equation did your expression come from? What happens if you put it into the other equation instead?',
      nudge: '{n} is true, but it can’t help you find a value. Put the expression into the other equation.' },
    { id: 'elimination-alignment', label: 'Added or subtracted equations without lining up like terms',
      question: 'When you add two equations, which terms can be combined with each other?',
      nudge: 'In {n}, line up x with x, y with y, and numbers with numbers before you add or subtract.' },
    { id: 'special-case-mixup', label: 'Mixed up “no solution” and “infinitely many solutions”',
      question: 'When the letters drop out, is the statement that is left true or false? What does that tell you?',
      nudge: 'Look at the line where the letters dropped out. A false statement like 4 = 8 means no solution; a true one like 4 = 4 means infinitely many.' },
    { id: 'forgot-plus-minus', label: 'Forgot the ± when taking a square root',
      question: 'Which two numbers squared give the number on the other side?',
      nudge: 'In {n}, a square root step gives two answers, one with + and one with −. Write ± so you keep both.' },
    { id: 'negative-square', label: 'Squared a negative without parentheses (−3² instead of (−3)²)',
      question: 'Is b² the same as −b² when b is negative? What is (−3)² compared with −3²?',
      nudge: 'In {n}, b² is always positive or zero. Put the number for b in parentheses before you square it.' },
    { id: 'discriminant-sign', label: 'Sign slip in b² − 4ac',
      question: 'What are a, b, and c here, signs included? What is −4 times a times c?',
      nudge: 'In {n}, work out b² − 4ac slowly. Watch the sign of 4ac when a or c is negative.' },
    { id: 'neg-b-dropped', label: 'Used b instead of −b in the quadratic formula',
      question: 'The formula starts with −b. If b is a number, what is the opposite of that number?',
      nudge: 'In {n}, check the first number on top. It should be the opposite of b.' },
    { id: 'complete-square-unbalanced', label: 'Added the number to only one side when completing the square',
      question: 'You added a number to make a perfect square. Did you add it to both sides?',
      nudge: 'In {n}, whatever you add to one side, add to the other side too.' },
    { id: 'word-setup', label: 'Equation doesn’t match the story',
      question: 'What is the starting amount, and what changes each time?',
      nudge: 'Is the change added or multiplied? Check that {n} uses each number from the story in the right place.' },
    { id: 'rate-start-swap', label: 'Mixed up the starting amount and the amount that changes',
      question: 'What is the starting amount? What changes each time?',
      nudge: 'In {n}, the starting amount appears once. The amount that changes each time goes with the letter.' },
    { id: 'add-vs-multiply', label: 'Added the change when it should be multiplied, or the reverse',
      question: 'Is the change added or multiplied each time?',
      nudge: 'In {n}, the same amount each time means add. Doubling or a percent each time means multiply.' },
    { id: 'setup-wrong-operation', label: 'Used the wrong operation for the words',
      question: 'Does the story make the amount go up or go down?',
      nudge: 'In {n}, check the sign in front of the amount that changes each time.' },
    { id: 'growth-factor-rate', label: 'Used the percent rate instead of the growth factor',
      question: 'If something grows by 10% each time, what do you multiply by?',
      nudge: 'In {n}, growing by a rate r means multiplying by 1 + r. Shrinking by r means multiplying by 1 − r.' },
    { id: 'inequality-words', label: 'Mixed up “at least” and “at most”',
      question: 'Does “at least” mean the amount can be more, less, or the same?',
      nudge: 'In {n}, “at least” means ≥ and “at most” means ≤. Check the symbol.' },
    { id: 'other', label: 'Other or unclear',
      question: 'Compare {n} with {p}. What changed, and was that change allowed?',
      nudge: 'Redo the step from {p} to {n} slowly, doing the same thing to both sides. Which part comes out different?' }
  ];

  // Engine tags -> catalog ids (first match wins, in tag order)
  var tagToMistake = {
    'distribute-partial': 'distribute-partial',
    'distribute-negative': 'distribute-negative',
    'move-term-sign': 'move-term-sign',
    'divide-one-term': 'divide-one-term',
    'inverse-operation': 'inverse-operation',
    'dropped-negative': 'sign-slip',
    'inequality-flip': 'inequality-flip',
    'endpoint': 'inequality-endpoint',
    'missing-middle-term': 'square-binomial',
    'combined-unlike': 'combine-unlike',
    'factoring': 'factoring',
    'lost-solution': 'lost-solution',
    'extra-solution': 'extra-solution',
    'changed-symbol': 'changed-symbol',
    'changed-type': 'changed-type',
    'fraction-clearing': 'fraction-clearing',
    'exponent': 'exponent-rules',
    'forgot-coefficient': 'inverse-operation',
    'sign': 'sign-slip',
    'substituted-same-equation': 'substituted-same-equation',
    'misaligned-terms': 'elimination-alignment',
    'special-mixup': 'special-case-mixup',
    'negative-square': 'negative-square',
    'discriminant-sign': 'discriminant-sign',
    'formula-partial-division': 'divide-one-term',
    'neg-b-dropped': 'neg-b-dropped',
    'complete-square-unbalanced': 'complete-square-unbalanced',
    'forgot-plus-minus': 'forgot-plus-minus',
    'rate-start-swap': 'rate-start-swap',
    'add-vs-multiply': 'add-vs-multiply',
    'setup-wrong-operation': 'setup-wrong-operation',
    'growth-factor-rate': 'growth-factor-rate',
    'inequality-words': 'inequality-words'
  };

  // Specific word-problem, quadratic-formula and completing-the-square tags win over the general tags.
  var FIRST = ['rate-start-swap', 'add-vs-multiply', 'growth-factor-rate', 'setup-wrong-operation', 'inequality-words', 'negative-square', 'discriminant-sign', 'formula-partial-division', 'neg-b-dropped', 'complete-square-unbalanced', 'forgot-plus-minus'];

  function mistakeById(id) {
    for (var i = 0; i < mistakes.length; i++) if (mistakes[i].id === id) return mistakes[i];
    return mistakes[mistakes.length - 1];
  }

  // Choose the catalog entry for the first wrong line of a check result.
  function pickMistake(result) {
    if (!result || !result.ok || result.firstWrong < 0) return null;
    var line = result.lines[result.firstWrong];
    var tags = (line.diag && line.diag.tags) || [];
    var P = result.problem;
    if (line.reason === 'false-arithmetic') return 'arithmetic';
    if (P.verb === 'factor' && tags.indexOf('distribute-partial') < 0 && tags.indexOf('distribute-negative') < 0) return 'factoring';
    for (var j = 0; j < FIRST.length; j++) if (tags.indexOf(FIRST[j]) >= 0) return tagToMistake[FIRST[j]];
    if (line.reason === 'model-mismatch') return 'word-setup';
    if (P.topic === 'quadratic' && tags.indexOf('sign') >= 0 && tags.indexOf('factoring') < 0) return 'zero-product';
    for (var i = 0; i < tags.length; i++) if (tagToMistake[tags[i]]) return tagToMistake[tags[i]];
    return 'other';
  }

  return { topics: topics, problems: problems, mistakes: mistakes, tagToMistake: tagToMistake, mistakeById: mistakeById, pickMistake: pickMistake };
}));
