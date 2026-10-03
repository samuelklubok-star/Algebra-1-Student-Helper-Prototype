/*
 * Test cases for the math engine.
 * expect.firstWrong: 0-based index of the first wrong line, or -1 when no line is wrong.
 * expect.state: complete | incomplete | wrong | unreadable
 * expect.tags (optional): mistake tags the engine should detect on the wrong line.
 */
module.exports = {
  steps: [
    // ---------------------------------------------------------------- linear equations
    { id: 'L01', group: 'linear', note: 'distribute first', problem: 'Solve 2(x + 3) = 14', lines: ['2x + 6 = 14', '2x = 8', 'x = 4'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L02', group: 'linear', note: 'divide first (different valid order)', problem: 'Solve 2(x + 3) = 14', lines: ['x + 3 = 7', 'x = 4'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L03', group: 'linear', note: 'distributed to the first term only', problem: 'Solve 2(x + 3) = 14', lines: ['2x + 3 = 14', '2x = 11', 'x = 5.5'], expect: { firstWrong: 0, state: 'wrong', tags: ['distribute-partial'] } },
    { id: 'L04', group: 'linear', note: 'variables on both sides', problem: 'Solve 5x - 7 = 3x + 9', lines: ['5x - 3x - 7 = 9', '2x - 7 = 9', '2x = 16', 'x = 8'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L05', group: 'linear', note: 'moved -7 without changing its sign', problem: 'Solve 5x - 7 = 3x + 9', lines: ['2x - 7 = 9', '2x = 2', 'x = 1'], expect: { firstWrong: 1, state: 'wrong', tags: ['move-term-sign'] } },
    { id: 'L06', group: 'linear', note: 'negative outside parentheses, correct', problem: 'Solve -3(x - 4) + 2x = 10', lines: ['-3x + 12 + 2x = 10', '-x + 12 = 10', '-x = -2', 'x = 2'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L07', group: 'linear', note: 'sign error distributing a negative', problem: 'Solve -3(x - 4) + 2x = 10', lines: ['-3x - 12 + 2x = 10', '-x - 12 = 10', '-x = 22', 'x = -22'], expect: { firstWrong: 0, state: 'wrong', tags: ['distribute-negative'] } },
    { id: 'L08', group: 'linear', note: 'fraction coefficient', problem: 'Solve (2/3)x - 4 = 6', lines: ['(2/3)x = 10', 'x = 15'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L09', group: 'linear', note: 'cleared the fraction by multiplying by 3', problem: 'Solve (2/3)x - 4 = 6', lines: ['2x - 12 = 18', '2x = 30', 'x = 15'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L10', group: 'linear', note: 'multiplied only some terms by 3', problem: 'Solve (2/3)x - 4 = 6', lines: ['2x - 4 = 18', '2x = 22', 'x = 11'], expect: { firstWrong: 0, state: 'wrong', tags: ['fraction-clearing'] } },
    { id: 'L11', group: 'linear', note: 'decimal coefficient', problem: 'Solve 0.5(6x + 8) = 2x + 9', lines: ['3x + 4 = 2x + 9', 'x + 4 = 9', 'x = 5'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L12', group: 'linear', note: 'divided only one term by 2', problem: 'Solve 2x + 6 = 14', lines: ['x + 6 = 7', 'x = 1'], expect: { firstWrong: 0, state: 'wrong', tags: ['divide-one-term'] } },
    { id: 'L13', group: 'linear', note: 'subtracted 2 instead of dividing by 2', problem: 'Solve 2x = 8', lines: ['x = 6'], expect: { firstWrong: 0, state: 'wrong', tags: ['inverse-operation'] } },
    { id: 'L14', group: 'linear', note: 'dropped the negative on -x', problem: 'Solve 4 - x = 10', lines: ['-x = 6', 'x = 6'], expect: { firstWrong: 1, state: 'wrong', tags: ['dropped-negative'] } },
    { id: 'L15', group: 'linear', note: 'typed with unicode minus and times signs', problem: 'Solve 2(x + 3) = 14', lines: ['2x + 6 = 14', '2x = 14 − 6', '2x = 8', 'x = 8 ÷ 2', 'x = 4'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L16', group: 'linear', note: 'side calculation and a check line', problem: 'Solve 2(x + 3) = 14', lines: ['2x + 6 = 14', '14 - 6 = 8', '2x = 8', 'x = 4', '2(4 + 3) = 14'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L17', group: 'linear', note: 'false side calculation', problem: 'Solve 2(x + 3) = 14', lines: ['2x + 6 = 14', '14 - 6 = 6', '2x = 6', 'x = 3'], expect: { firstWrong: 1, state: 'wrong' } },
    { id: 'L18', group: 'linear', note: 'correct but unfinished', problem: 'Solve 2(x + 3) = 14', lines: ['2x + 6 = 14', '2x = 8'], expect: { firstWrong: -1, state: 'incomplete' } },
    { id: 'L19', group: 'linear', note: 'number not simplified', problem: 'Solve 2x = 8', lines: ['x = 8/2'], expect: { firstWrong: -1, state: 'incomplete' } },
    { id: 'L20', group: 'linear', note: 'answer only, correct', problem: 'Solve 3x - 7 = 11', lines: ['x = 6'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L21', group: 'linear', note: 'answer only, wrong', problem: 'Solve 3x - 7 = 11', lines: ['x = 5'], expect: { firstWrong: 0, state: 'wrong' } },
    { id: 'L22', group: 'linear', note: 'identity: all real numbers', problem: 'Solve 2(x + 1) = 2x + 2', lines: ['2x + 2 = 2x + 2', '2 = 2', 'all real numbers'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L23', group: 'linear', note: 'no solution', problem: 'Solve 3x + 1 = 3x + 5', lines: ['1 = 5', 'no solution'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L24', group: 'linear', note: 'claims no solution wrongly', problem: 'Solve 3x + 1 = 2x + 5', lines: ['no solution'], expect: { firstWrong: 0, state: 'wrong' } },
    { id: 'L25', group: 'linear', note: 'variable ends on the right', problem: 'Solve 9 = 3x - 6', lines: ['15 = 3x', '5 = x'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L26', group: 'linear', note: 'one side worked separately', problem: 'Solve 2(x + 3) = 14', lines: ['2x + 6', '2x + 6 = 14', '2x = 8', 'x = 4'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'L27', group: 'linear', note: 'moved 2x without changing its sign', problem: 'Solve 3x + 2 = 2x + 9', lines: ['5x + 2 = 9', '5x = 7'], expect: { firstWrong: 0, state: 'wrong', tags: ['move-term-sign'] } },
    { id: 'L28', group: 'linear', note: 'last line is just the number', problem: 'Solve 3x - 7 = 11', lines: ['3x = 18', '6'], expect: { firstWrong: -1, state: 'complete' } },

    // ---------------------------------------------------------------- inequalities
    { id: 'I01', group: 'inequality', note: 'basic', problem: 'Solve 3x - 5 > 10', lines: ['3x > 15', 'x > 5'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'I02', group: 'inequality', note: 'changed > to >=', problem: 'Solve 3x - 5 > 10', lines: ['3x > 15', 'x ≥ 5'], expect: { firstWrong: 1, state: 'wrong', tags: ['endpoint'] } },
    { id: 'I03', group: 'inequality', note: 'divided by a negative and flipped', problem: 'Solve -2x + 7 ≤ 15', lines: ['-2x ≤ 8', 'x ≥ -4'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'I04', group: 'inequality', note: 'forgot to flip', problem: 'Solve -2x + 7 ≤ 15', lines: ['-2x ≤ 8', 'x ≤ -4'], expect: { firstWrong: 1, state: 'wrong', tags: ['inequality-flip'] } },
    { id: 'I05', group: 'inequality', note: 'variables on both sides', problem: 'Solve 4 - 3x < 2x - 11', lines: ['-5x < -15', 'x > 3'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'I06', group: 'inequality', note: 'forgot to flip (both sides negative)', problem: 'Solve 4 - 3x < 2x - 11', lines: ['-5x < -15', 'x < 3'], expect: { firstWrong: 1, state: 'wrong', tags: ['inequality-flip'] } },
    { id: 'I07', group: 'inequality', note: 'distribute then flip', problem: 'Solve 2(x + 1) ≥ 5x - 7', lines: ['2x + 2 ≥ 5x - 7', '-3x ≥ -9', 'x ≤ 3'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'I08', group: 'inequality', note: 'kept x on the right', problem: 'Solve 2(x + 1) ≥ 5x - 7', lines: ['2x + 2 ≥ 5x - 7', '9 ≥ 3x', '3 ≥ x'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'I09', group: 'inequality', note: 'compound inequality', problem: 'Solve -5 < 2x + 1 ≤ 9', lines: ['-6 < 2x ≤ 8', '-3 < x ≤ 4'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'I10', group: 'inequality', note: 'compound: divided only the middle', problem: 'Solve -5 < 2x + 1 ≤ 9', lines: ['-6 < 2x ≤ 8', '-6 < x ≤ 8'], expect: { firstWrong: 1, state: 'wrong' } },
    { id: 'I11', group: 'inequality', note: 'compound written with "and"', problem: 'Solve -5 < 2x + 1 ≤ 9', lines: ['-6 < 2x ≤ 8', 'x > -3 and x ≤ 4'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'I12', group: 'inequality', note: 'typed <= and >=', problem: 'Solve 3x + 4 >= 2x - 1', lines: ['x + 4 >= -1', 'x >= -5'], expect: { firstWrong: -1, state: 'complete' } },

    // ---------------------------------------------------------------- expressions
    { id: 'E01', group: 'expression', note: 'distribute and combine', problem: 'Simplify 3(x - 4) + 2x', lines: ['3x - 12 + 2x', '5x - 12'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'E02', group: 'expression', note: 'distributed to the first term only', problem: 'Simplify 3(x - 4) + 2x', lines: ['3x - 4 + 2x', '5x - 4'], expect: { firstWrong: 0, state: 'wrong', tags: ['distribute-partial'] } },
    { id: 'E03', group: 'expression', note: 'combined unlike terms', problem: 'Simplify 3x + 2 + 4x', lines: ['9x'], expect: { firstWrong: 0, state: 'wrong', tags: ['combined-unlike'] } },
    { id: 'E04', group: 'expression', note: 'squared each term', problem: 'Simplify (x + 3)^2', lines: ['x^2 + 9'], expect: { firstWrong: 0, state: 'wrong', tags: ['missing-middle-term'] } },
    { id: 'E05', group: 'expression', note: 'squared by writing it twice', problem: 'Simplify (x + 3)^2', lines: ['(x + 3)(x + 3)', 'x^2 + 3x + 3x + 9', 'x^2 + 6x + 9'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'E06', group: 'expression', note: 'multiply two binomials', problem: 'Simplify (2x - 1)(x + 4)', lines: ['2x^2 + 8x - x - 4', '2x^2 + 7x - 4'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'E07', group: 'expression', note: 'sign slip multiplying binomials', problem: 'Simplify (2x - 1)(x + 4)', lines: ['2x^2 + 8x - x + 4', '2x^2 + 7x + 4'], expect: { firstWrong: 0, state: 'wrong' } },
    { id: 'E08', group: 'expression', note: 'subtracting a group', problem: 'Simplify 4x^2 - 3x + 2 - (x^2 - 5x + 6)', lines: ['4x^2 - 3x + 2 - x^2 + 5x - 6', '3x^2 + 2x - 4'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'E09', group: 'expression', note: 'minus reached the first term only', problem: 'Simplify 4x^2 - 3x + 2 - (x^2 - 5x + 6)', lines: ['4x^2 - 3x + 2 - x^2 - 5x + 6', '3x^2 - 8x + 8'], expect: { firstWrong: 0, state: 'wrong', tags: ['distribute-negative'] } },
    { id: 'E10', group: 'expression', note: 'correct but like terms left', problem: 'Simplify 2x(x + 5) - 3x', lines: ['2x^2 + 10x - 3x'], expect: { firstWrong: -1, state: 'incomplete' } },
    { id: 'E11', group: 'expression', note: 'whole chain on one line', problem: 'Simplify 3(x - 4) + 2x', lines: ['3(x - 4) + 2x = 3x - 12 + 2x = 5x - 12'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'E12', group: 'expression', note: 'lines starting with =', problem: 'Simplify 3(x - 4) + 2x', lines: ['= 3x - 12 + 2x', '= 5x - 12'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'E13', group: 'expression', note: 'multiplied exponents', problem: 'Simplify x^2 · x^3', lines: ['x^6'], expect: { firstWrong: 0, state: 'wrong', tags: ['exponent'] } },
    { id: 'E14', group: 'expression', note: 'added exponents', problem: 'Simplify x^2 · x^3', lines: ['x^5'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'E15', group: 'expression', note: 'factor a trinomial', problem: 'Factor x^2 + 3x - 10', lines: ['(x + 5)(x - 2)'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'E16', group: 'expression', note: 'factor signs switched', problem: 'Factor x^2 + 3x - 10', lines: ['(x - 5)(x + 2)'], expect: { firstWrong: 0, state: 'wrong' } },
    { id: 'E17', group: 'expression', note: 'negative in front of a group', problem: 'Simplify -2(x - 3) + 4', lines: ['-2x + 6 + 4', '-2x + 10'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'E18', group: 'expression', note: 'negative distributed with the wrong sign', problem: 'Simplify -2(x - 3) + 4', lines: ['-2x - 6 + 4', '-2x - 2'], expect: { firstWrong: 0, state: 'wrong', tags: ['distribute-negative'] } },

    // ---------------------------------------------------------------- quadratics
    { id: 'Q01', group: 'quadratic', note: 'factor and zero product', problem: 'Solve x^2 + 3x - 10 = 0', lines: ['(x + 5)(x - 2) = 0', 'x + 5 = 0 or x - 2 = 0', 'x = -5 or x = 2'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'Q02', group: 'quadratic', note: 'factor signs switched', problem: 'Solve x^2 + 3x - 10 = 0', lines: ['(x - 5)(x + 2) = 0', 'x = 5 or x = -2'], expect: { firstWrong: 0, state: 'wrong', tags: ['factoring'] } },
    { id: 'Q03', group: 'quadratic', note: 'two positive roots', problem: 'Solve x^2 - 9x + 20 = 0', lines: ['(x - 4)(x - 5) = 0', 'x = 4 or x = 5'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'Q04', group: 'quadratic', note: 'square root of both sides with ±', problem: 'Solve x^2 - 49 = 0', lines: ['x^2 = 49', 'x = ±7'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'Q05', group: 'quadratic', note: 'kept only the positive root', problem: 'Solve x^2 - 49 = 0', lines: ['x^2 = 49', 'x = 7'], expect: { firstWrong: 1, state: 'wrong', tags: ['lost-solution'] } },
    { id: 'Q06', group: 'quadratic', note: 'leading coefficient 2', problem: 'Solve 2x^2 + 5x - 3 = 0', lines: ['(2x - 1)(x + 3) = 0', '2x - 1 = 0 or x + 3 = 0', 'x = 1/2 or x = -3'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'Q07', group: 'quadratic', note: 'forgot to divide by 2', problem: 'Solve 2x^2 + 5x - 3 = 0', lines: ['(2x - 1)(x + 3) = 0', '2x - 1 = 0 or x + 3 = 0', 'x = 1 or x = -3'], expect: { firstWrong: 2, state: 'wrong' } },
    { id: 'Q08', group: 'quadratic', note: 'divided both sides by x', problem: 'Solve x^2 = 6x', lines: ['x = 6'], expect: { firstWrong: 0, state: 'wrong', tags: ['lost-solution'] } },
    { id: 'Q09', group: 'quadratic', note: 'factor out x (written x(x - 6))', problem: 'Solve x^2 = 6x', lines: ['x^2 - 6x = 0', 'x(x - 6) = 0', 'x = 0 or x = 6'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'Q10', group: 'quadratic', note: 'roots written with a comma', problem: 'Solve x^2 + 3x - 10 = 0', lines: ['(x + 5)(x - 2) = 0', 'x = -5, 2'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'Q11', group: 'quadratic', note: 'zero product with the signs flipped', problem: 'Solve (x - 3)(x + 4) = 0', lines: ['x = -3 or x = 4'], expect: { firstWrong: 0, state: 'wrong', tags: ['sign'] } },
    { id: 'Q12', group: 'quadratic', note: 'typed x²', problem: 'Solve x² - 5x + 6 = 0', lines: ['(x - 2)(x - 3) = 0', 'x = 2 or x = 3'], expect: { firstWrong: -1, state: 'complete' } },

    // ---------------------------------------------------------------- reading the problem and lines
    { id: 'P01', group: 'parsing', note: '"Solve for x:" prefix', problem: 'Solve for x: 2x + 3 = 7', lines: ['2x = 4', 'x = 2'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'P02', group: 'parsing', note: '"Simplify:" prefix', problem: 'Simplify: 2(x + 4) - x', lines: ['2x + 8 - x', 'x + 8'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'P03', group: 'parsing', note: '"for x" at the end', problem: 'solve 3x-7=11 for x', lines: ['3x = 18', 'x = 6'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'P04', group: 'parsing', note: '2/3x read as (2/3)x', problem: 'Solve 2/3x - 4 = 6', lines: ['2/3x = 10', 'x = 15'], expect: { firstWrong: -1, state: 'complete' } },
    { id: 'P05', group: 'parsing', note: 'line uses a different letter', problem: 'Solve 2(x + 3) = 14', lines: ['2x + 6 = 14', 'y = 4'], expect: { firstWrong: -1, firstUnreadable: 1, state: 'unreadable' } },
    { id: 'P06', group: 'parsing', note: 'missing right side', problem: 'Solve 2(x + 3) = 14', lines: ['2x + 6 = ', 'x = 4'], expect: { firstWrong: -1, firstUnreadable: 0, state: 'unreadable' } },
    { id: 'P07', group: 'parsing', note: 'x2 instead of x^2', problem: 'Solve x^2 = 9', lines: ['x2 = 9'], expect: { firstWrong: -1, firstUnreadable: 0, state: 'unreadable' } },
    { id: 'P08', group: 'parsing', note: 'blank lines are skipped', problem: 'Solve 2x = 8', lines: ['', 'x = 4', ''], expect: { firstWrong: -1, state: 'complete' } }
  ],

  leaks: [
    { id: 'G01', problem: 'Solve 2(x + 3) = 14', text: 'So x = 4.', leak: true },
    { id: 'G02', problem: 'Solve 2(x + 3) = 14', text: 'The answer is 4!', leak: true },
    { id: 'G03', problem: 'Solve 2(x + 3) = 14', text: 'What do you get when you multiply the 2 by each term inside the parentheses?', leak: false },
    { id: 'G04', problem: 'Solve 2(x + 3) = 14', text: 'Look at line 1. Did the 2 multiply both the x and the 3?', leak: false },
    { id: 'G05', problem: 'Solve -2x + 7 ≤ 15', text: 'You should end with x ≥ −4.', leak: true },
    { id: 'G06', problem: 'Solve -2x + 7 ≤ 15', text: 'When you divide both sides by a negative number, what happens to the inequality sign?', leak: false },
    { id: 'G07', problem: 'Solve x^2 + 3x - 10 = 0', text: 'The solutions are x = -5 and x = 2.', leak: true },
    { id: 'G08', problem: 'Solve x^2 + 3x - 10 = 0', text: 'Multiply (x - 5)(x + 2) back out. Do you get the middle term +3x?', leak: false },
    { id: 'G09', problem: 'Simplify 3(x - 4) + 2x', text: 'It should be 5x − 12.', leak: true },
    { id: 'G10', problem: 'Simplify 3(x - 4) + 2x', text: 'Which terms in line 2 are like terms that can be combined?', leak: false },
    { id: 'G11', problem: 'Solve 2x = 9', text: 'x = 4.5', leak: true },
    { id: 'G12', problem: 'Solve 2x = 9', text: 'So x would be 9/2.', leak: true },
    { id: 'G13', problem: 'Factor x^2 + 3x - 10', text: 'It factors as (x + 5)(x - 2).', leak: true }
  ],

  examples: [
    { id: 'V01', note: 'correct example, different numbers', student: 'Solve 2(x + 3) = 14', problem: 'Solve 3(x - 2) = 9', steps: ['3x - 6 = 9', '3x = 15', 'x = 5'], ok: true },
    { id: 'V02', note: 'example contains a mistake', student: 'Solve 2(x + 3) = 14', problem: 'Solve 3(x - 2) = 9', steps: ['3x - 2 = 9', '3x = 11', 'x = 11/3'], ok: false },
    { id: 'V03', note: 'example has the same answer as the student problem', student: 'Solve 2(x + 3) = 14', problem: 'Solve 3(x + 1) = 15', steps: ['3x + 3 = 15', '3x = 12', 'x = 4'], ok: false },
    { id: 'V04', note: 'example stops early', student: 'Solve 2(x + 3) = 14', problem: 'Solve 3(x - 2) = 9', steps: ['3x - 6 = 9'], ok: false },
    { id: 'V05', note: 'inequality example with a flip', student: 'Solve -2x + 7 ≤ 15', problem: 'Solve -3x + 1 > 10', steps: ['-3x > 9', 'x < -3'], ok: true }
  ]
};
