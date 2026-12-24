/*
 * Tests for src/speak.js, "reading math as words" for Read aloud (six improvements, Part 1, item 1).
 *  1. A table of cases in English and a table in Spanish (more than 80 each): the exact words say() gives.
 *  2. Every symbol the engine reads (the character lists in src/engine.js normalize) and every key of the math
 *     keyboard (KEYS in src/app.js) is read, and each spelling of a symbol is read the same way.
 *  3. Every text of the app goes through say() in its language: every bank and pool problem (text, story, title, the
 *     sample and solution lines), every hint of the mistake catalog, every string of src/strings.js, every worked
 *     example line and reason (data/examples.json, data/examples-pool.json), every check-up item and every warm-up.
 *     It never throws, never gives an empty answer, never leaves a raw math symbol, never needs its last-resort path,
 *     and says only words that are in the text or in its own short word list, and only digits that are in the text
 *     (so it cannot say anything that is not on the screen).
 *  4. Random strings of symbols, letters and digits: the same promises.
 *  5. pickVoice: only a voice on the device, in the order of the config; null when there is none.
 *  6. parts(), the config section, ES5, no DOM, storage, network or clock.
 * Run: node test/speak.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/speak.js');
const D = require('../src/problems.js');
const STR = require('../src/strings.js');
const CFG = require('../src/steps-config.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
function eq(got, want, what) { return ok(got === want, what + '\n      got:  ' + JSON.stringify(got) + '\n      want: ' + JSON.stringify(want)); }

// ------------------------------------------------------------------ 1. the tables
const EN = [
  // the owner's examples
  ['3x² − 5 ≤ 7', '3 x squared minus 5 is less than or equal to 7'],
  ['−4', 'negative 4'],
  ['x − 4', 'x minus 4'],
  ['3/4', '3 over 4'],
  ['2(x + 1)', '2 times the quantity x plus 1'],
  ['√49', 'the square root of 49'],
  ['f(x)', 'f of x'],
  ['(2, 3)', 'the point 2, 3'],
  // the same math typed on a plain keyboard
  ['3x^2 - 5 <= 7', '3 x squared minus 5 is less than or equal to 7'],
  ['sqrt(49)', 'the square root of 49'],
  ['x >= 2', 'x is greater than or equal to 2'],
  ['x**2', 'x squared'],
  ['x != 2', 'x is not equal to 2'],
  ['x = +/-3', 'x equals plus or minus 3'],
  ['abs(x − 2)', 'the absolute value of x minus 2'],
  // operations
  ['2 + 3', '2 plus 3'],
  ['3 × 4', '3 times 4'],
  ['3 · 4', '3 times 4'],
  ['3 * 4', '3 times 4'],
  ['12 ÷ 4', '12 divided by 4'],
  ['5 + 2 × 3 = 11', '5 plus 2 times 3 equals 11'],
  ['(20x⁴) ÷ (5x)', '20 x to the fourth power divided by 5 x'],
  // equals and inequalities, read both ways
  ['x = 5', 'x equals 5'],
  ['x < 5', 'x is less than 5'],
  ['x > 5', 'x is greater than 5'],
  ['5 > x', '5 is greater than x'],
  ['5 ≥ x', '5 is greater than or equal to x'],
  ['x ≤ 4', 'x is less than or equal to 4'],
  ['−x > 4', 'negative x is greater than 4'],
  ['1 < x ≤ 7', '1 is less than x, and x is less than or equal to 7'],
  ['3 > x ≥ −2', '3 is greater than x, and x is greater than or equal to negative 2'],
  ['Solve 4 < 3x − 5 ≤ 13', 'Solve 4 is less than 3 x minus 5, and 3 x minus 5 is less than or equal to 13'],
  ['x ≠ 2', 'x is not equal to 2'],
  ['x ≈ 3.34', 'x is about 3 point 3 4'],
  ['x = ±3', 'x equals plus or minus 3'],
  // "or", and systems with "and"
  ['x = 2 or x = −11', 'x equals 2 or x equals negative 11'],
  ['y = 2x + 1 and y = −x + 4', 'y equals 2 x plus 1 and y equals negative x plus 4'],
  ['x > 3 and x < 10', 'x is greater than 3 and x is less than 10'],
  ['Graph the system x + y ≤ 20 and 2x + y ≥ 48.', 'Graph the system x plus y is less than or equal to 20 and 2 x plus y is greater than or equal to 48.'],
  // negative or minus
  ['x = -7', 'x equals negative 7'],
  ['3n − -3 = 36', '3 n minus negative 3 equals 36'],
  ['Simplify −11 + 8', 'Simplify negative 11 plus 8'],
  ['2 − (−6)', '2 minus negative 6'],
  ['−(x + 4)', 'negative the quantity x plus 4'],
  ['5 − (x + 2)', '5 minus the quantity x plus 2'],
  ['+5', 'positive 5'],
  ['a − 4 and a −4 change', 'a minus 4 and a negative 4 change'],
  // multiplying with parentheses
  ['2(x + 1) = 8', '2 times the quantity x plus 1, equals 8'],
  ['(x + 2)(x − 3) = 0', 'the quantity x plus 2, times the quantity x minus 3, equals 0'],
  ['x(x + 1) = 12', 'x times the quantity x plus 1, equals 12'],
  ['(−6)(3)', 'negative 6 times 3'],
  ['3(4)', '3 times 4'],
  ['Simplify 4x(4x + 6)', 'Simplify 4 x times the quantity 4 x plus 6'],
  ['(1/2)(24)', '1 over 2 times 24'],
  // exponents
  ['x³', 'x cubed'],
  ['x⁴', 'x to the fourth power'],
  ['x^n', 'x to the power n'],
  ['2^x', '2 to the power x'],
  ['x^12', 'x to the power 12'],
  ['x^(−2)', 'x to the power negative 2'],
  ['x⁻¹', 'x to the power negative 1'],
  ['(x + 3)² = 16', 'the quantity x plus 3, squared equals 16'],
  ['(−3)²', 'the quantity negative 3, squared'],
  ['−3²', 'negative 3 squared'],
  ['(2x)³', 'the quantity 2 x, cubed'],
  ['100(2)^h = 3200', '100 times 2 to the power h equals 3200'],
  ['a_n = 3(4)^(n − 1)', 'a sub n equals 3 times 4 to the power the quantity n minus 1'],
  // a sum in an exponent is one quantity: 2^(x + 3) and 2^x + 3 are different functions and are read differently
  ['2^(x + 3)', '2 to the power the quantity x plus 3'],
  ['2^x + 3', '2 to the power x plus 3'],
  ['y = 20(1/2)^x + 3', 'y equals 20 times the quantity 1 over 2, to the power x plus 3'],
  ['3(3)^(5 − 1)', '3 times 3 to the power the quantity 5 minus 1'],
  ['2^(3x) + 1', '2 to the power 3 x, plus 1'],
  // letters multiplied after a fraction in parentheses: "times", and each letter by itself
  ['V = (1/3)Bh', 'V equals 1 over 3 times B h'],
  ['3V = Bh', '3 V equals B h'],
  ['Rewrite A = (1/2)bh for b', 'Rewrite A equals 1 over 2 times b h for b'],
  ['d = rt', 'd equals r t'],
  ['Is −4 a solution?', 'Is negative 4 a solution?'],
  ['x² + 7x − 1 = 0', 'x squared plus 7 x minus 1 equals 0'],
  // roots
  ['√(x + 1)', 'the square root of the quantity x plus 1'],
  ['√x', 'the square root of x'],
  ['2√3', '2 times the square root of 3'],
  ['x = (−1 ± √(1² − 4(2)(−2)))/(2(2))', 'x equals the quantity negative 1 plus or minus the square root of the quantity 1 squared minus 4 times 2 times negative 2, over 2 times 2'],
  // absolute value
  ['|x − 3|', 'the absolute value of x minus 3'],
  ['y = |x − 3| + 1', 'y equals the absolute value of x minus 3, plus 1'],
  ['3|x − 4|', '3 times the absolute value of x minus 4'],
  ['f(x) = −|x − 3| + 2', 'f of x equals negative the absolute value of x minus 3, plus 2'],
  // subscripts
  ['a₁ = 9', 'a sub 1 equals 9'],
  ['x₁ + x₂', 'x sub 1 plus x sub 2'],
  ['a_n = a_(n − 1) − 32', 'a sub n equals a sub n minus 1, minus 32'],
  // decimals, percents, money, degrees, units
  ['0.5', '0 point 5'],
  ['3.14', '3 point 1 4'],
  ['20%', '20 percent'],
  ['$25', '25 dollars'],
  ['$1', '1 dollar'],
  ['$2.50', '2 dollars and 50 cents'],
  ['$0.75', '75 cents'],
  ['A $20 game is 20% off.', 'A 20 dollar game is 20 percent off.'],
  ['−8°F', 'negative 8 degrees Fahrenheit'],
  ['25 °C', '25 degrees Celsius'],
  ['6 cm', '6 centimeters'],
  ['1 cm', '1 centimeter'],
  ['3 ft', '3 feet'],
  ['A diver is at −20 m.', 'A diver is at negative 20 meters.'],
  ['60 km/h', '60 kilometers per hour'],
  ['5 m²', '5 square meters'],
  ['2,000 people', '2000 people'],
  // fractions, with letters too
  ['x/2', 'x over 2'],
  ['(x + 1)/2', 'the quantity x plus 1, over 2'],
  ['3x/4 = 6', '3 x over 4 equals 6'],
  ['(x + 1)/(x − 2)', 'the quantity x plus 1, over the quantity x minus 2'],
  ['2 1/2', '2 and 1 over 2'],
  ['½', '1 over 2'],
  ['π is exactly 22/7.', 'pi is exactly 22 over 7.'],
  // functions
  ['g(x) = 3x + 4', 'g of x equals 3 x plus 4'],
  ['f(4)', 'f of 4'],
  ['h(−4)', 'h of negative 4'],
  ['f(x + 1)', 'f of the quantity x plus 1'],
  ['f(x) = g(x)', 'f of x equals g of x'],
  ['h(t) = −16t(t − 1)', 'h of t equals negative 16 t times the quantity t minus 1'],
  ['What does w(0) = 33 mean?', 'What does w of 0 equals 33 mean?'],
  ['R(n) = 3n', 'R of n equals 3 n'],
  ['x → f(x)', 'x goes to f of x'],
  // points and ordered pairs
  ['(−1, −4)', 'the point negative 1, negative 4'],
  ['(x, y)', 'the point x, y'],
  ['the point (2, 3)', 'the point 2, 3'],
  ['The vertex is (4, 263).', 'The vertex is the point 4, 263.'],
  ['Plot the points (1, 2), (3, 4) and (5, 6).', 'Plot the points 1, 2; 3, 4 and 5, 6.'],
  ['Make a scatter plot of (2, 7), (4, 11), (6, 9).', 'Make a scatter plot of the points 2, 7; 4, 11; 6, 9.'],
  ['A line goes through (0, −3) and (5, −3).', 'A line goes through the point 0, negative 3 and the point 5, negative 3.'],
  ['zeros (−3, 0), (1, 0); y-intercept (0, −3)', 'zeros the points negative 3, 0; 1, 0; y-intercept the point 0, negative 3'],
  // intervals and sets
  ['(−∞, 3)', 'the interval from negative infinity to 3, not including 3'],
  ['[2, 5]', 'the interval from 2 to 5, including 2 and 5'],
  ['(2, 5]', 'the interval from 2 to 5, including 5 but not 2'],
  ['[2, ∞)', 'the interval from 2 to infinity, including 2'],
  ['the interval (2, 5)', 'the interval from 2 to 5, not including 2 or 5'],
  ['domain: [−1, 2]; range: {−4, −2, 1, 3}', 'domain: the interval from negative 1 to 2, including negative 1 and 2; range: the set negative 4, negative 2, 1, 3'],
  ['intervals 10–19 and 20–29', 'intervals 10 to 19 and 20 to 29'],
  // sequences
  ['1, 4, 7, 10, …', '1, 4, 7, 10, and so on'],
  ['A sequence is 2, 8, 32, … Each term is multiplied by 4.', 'A sequence is 2, 8, 32, and so on. Each term is multiplied by 4.'],
  ['Classify 0.222... as rational or irrational', 'Classify 0 point 2 2 2 and so on, as rational or irrational'],
  // letters multiplied, hyphens, words left alone
  ['b² − 4ac', 'b squared minus 4 a c'],
  ['y = mx + b', 'y equals m x plus b'],
  ['A = lw', 'A equals l w'],
  ['the y-intercept and the x-axis', 'the y-intercept and the x-axis'],
  ['A 10-pound mix', 'A 10-pound mix'],
  ['Find the 12th term.', 'Find the 12th term.'],
  ['Q3 − Q1', 'Q3 minus Q1'],
  ['σ ≈ 5.7', 'sigma is about 5 point 7'],
  ['7π', '7 pi'],
  ['∞', 'infinity'],
  // sentences around the math
  ['Maya has $25 saved. She adds $8 every week. After how many weeks will she have $89?', 'Maya has 25 dollars saved. She adds 8 dollars every week. After how many weeks will she have 89 dollars?'],
  ['What does 58 mean? (A) the fee (B) the months', 'What does 58 mean? A, the fee. B, the months'],
  ['Join the a terms (4a − a = 3a).', 'Join the a terms, 4 a minus a equals 3 a.'],
  ['Each pair is (temperature in °C, cups sold).', 'Each pair is, temperature in degrees Celsius, cups sold.'],
  ['In {n}, check the sign.', 'In n, check the sign.'],
  ['one with + and one with −. Write ± so you keep both.', 'one with plus and one with minus. Write plus or minus so you keep both.'],
  ['“More than” leaves 200 out, so use >.', '“More than” leaves 200 out, so use the greater than sign.'],
  ['x: 1, −1, −3; y: 4, 4, −2', 'x: 1, negative 1, negative 3; y: 4, 4, negative 2'],
  ['2x + 6 = 14\n2x = 8\nx = 4', '2 x plus 6 equals 14. 2 x equals 8. x equals 4'],
  ['=> x = 4', 'x equals 4'],
  ['Thinking…', 'Thinking'],
  ['← World map', 'World map'],
  ['Like 0H58-04W8-0S00', 'Like 0 H 5 8, 0 4 W 8, 0 S 0 0'],
  ['Like 1H58-04W8', 'Like 1 H 5 8, 0 4 W 8'],   // (step C2: the example under the box, a version 2 code's length)
  ['**Hint:** look at `2x` again.', 'Hint: look at 2 x again.']
];

const ES = [
  // los ejemplos del dueño
  ['3x² − 5 ≤ 7', '3 x al cuadrado menos 5 es menor o igual que 7'],
  ['−4', 'menos 4'],
  ['x − 4', 'x menos 4'],
  ['3/4', '3 sobre 4'],
  ['2(x + 1)', '2 por la cantidad x más 1'],
  ['√49', 'la raíz cuadrada de 49'],
  ['f(x)', 'f de x'],
  ['(2, 3)', 'el punto 2, 3'],
  // lo mismo escrito con un teclado común
  ['3x^2 - 5 <= 7', '3 x al cuadrado menos 5 es menor o igual que 7'],
  ['sqrt(49)', 'la raíz cuadrada de 49'],
  ['x >= 2', 'x es mayor o igual que 2'],
  ['x**2', 'x al cuadrado'],
  ['x != 2', 'x no es igual a 2'],
  ['x = +/-3', 'x es igual a más menos 3'],
  ['abs(x − 2)', 'el valor absoluto de x menos 2'],
  // operaciones
  ['2 + 3', '2 más 3'],
  ['3 × 4', '3 por 4'],
  ['3 · 4', '3 por 4'],
  ['3 * 4', '3 por 4'],
  ['12 ÷ 4', '12 dividido entre 4'],
  ['5 + 2 × 3 = 11', '5 más 2 por 3 es igual a 11'],
  ['(20x⁴) ÷ (5x)', '20 x a la cuarta potencia dividido entre 5 x'],
  // igual y desigualdades, en los dos sentidos
  ['x = 5', 'x es igual a 5'],
  ['x < 5', 'x es menor que 5'],
  ['x > 5', 'x es mayor que 5'],
  ['5 > x', '5 es mayor que x'],
  ['5 ≥ x', '5 es mayor o igual que x'],
  ['x ≤ 4', 'x es menor o igual que 4'],
  ['−x > 4', 'menos x es mayor que 4'],
  ['1 < x ≤ 7', '1 es menor que x, y x es menor o igual que 7'],
  ['3 > x ≥ −2', '3 es mayor que x, y x es mayor o igual que menos 2'],
  ['Resuelve 4 < 3x − 5 ≤ 13', 'Resuelve 4 es menor que 3 x menos 5, y 3 x menos 5 es menor o igual que 13'],
  ['x ≠ 2', 'x no es igual a 2'],
  ['x ≈ 3.34', 'x es aproximadamente 3 punto 34'],
  ['x = ±3', 'x es igual a más menos 3'],
  // "or" y sistemas con "y"
  ['x = 2 or x = −11', 'x es igual a 2 o x es igual a menos 11'],
  ['x = 2 o x = −11', 'x es igual a 2 o x es igual a menos 11'],
  ['y = 2x + 1 and y = −x + 4', 'i griega es igual a 2 x más 1 y i griega es igual a menos x más 4'],
  ['3x + 2y = 12 y x − y = 1', '3 x más 2 i griega es igual a 12 y x menos i griega es igual a 1'],
  ['x = 3 y y = 5', 'x es igual a 3 y i griega es igual a 5'],
  ['Grafica el sistema x + y ≤ 20 y 2x + y ≥ 48.', 'Grafica el sistema x más i griega es menor o igual que 20 y 2 x más i griega es mayor o igual que 48.'],
  // negativo o resta
  ['x = -7', 'x es igual a menos 7'],
  ['3n − -3 = 36', '3 n menos menos 3 es igual a 36'],
  ['Simplifica −11 + 8', 'Simplifica menos 11 más 8'],
  ['2 − (−6)', '2 menos menos 6'],
  ['−(x + 4)', 'menos la cantidad x más 4'],
  ['5 − (x + 2)', '5 menos la cantidad x más 2'],
  // multiplicar con paréntesis
  ['2(x + 1) = 8', '2 por la cantidad x más 1, es igual a 8'],
  ['(x + 2)(x − 3) = 0', 'la cantidad x más 2, por la cantidad x menos 3, es igual a 0'],
  ['x(x + 1) = 12', 'x por la cantidad x más 1, es igual a 12'],
  ['(−6)(3)', 'menos 6 por 3'],
  ['3(4)', '3 por 4'],
  ['(1/2)(24)', '1 sobre 2 por 24'],
  // potencias
  ['x³', 'x al cubo'],
  ['x⁴', 'x a la cuarta potencia'],
  ['x^n', 'x elevado a n'],
  ['2^x', '2 elevado a x'],
  ['2^y', '2 elevado a i griega'],
  ['x^12', 'x elevado a 12'],
  ['x^(−2)', 'x elevado a menos 2'],
  ['(x + 3)² = 16', 'la cantidad x más 3, al cuadrado es igual a 16'],
  ['(−3)²', 'la cantidad menos 3, al cuadrado'],
  ['(2x)³', 'la cantidad 2 x, al cubo'],
  ['y = 700(2)^h', 'i griega es igual a 700 por 2 elevado a h'],
  ['a_n = 3(4)^(n − 1)', 'a sub n es igual a 3 por 4 elevado a la cantidad n menos 1'],
  // una suma en un exponente es una sola cantidad: 2^(x + 3) no es 2^x + 3
  ['2^(x + 3)', '2 elevado a la cantidad x más 3'],
  ['2^x + 3', '2 elevado a x más 3'],
  // letras multiplicadas después de una fracción entre paréntesis
  ['V = (1/3)Bh', 'V es igual a 1 sobre 3 por B h'],
  ['3V = Bh', '3 V es igual a B h'],
  // la letra y y la palabra "y" en la misma oración
  ['Iguala las dos expresiones de y y halla cada x.', 'Iguala las dos expresiones de i griega y halla cada x.'],
  ['Dos números x y y suman 19, y x menos y es 7.', 'Dos números x y i griega suman 19, y x menos i griega es 7.'],
  ['Trata a la y como un número.', 'Trata a la i griega como un número.'],
  ['cuestan $6 cada una y las de pimiento', 'cuestan 6 dólares cada una y las de pimiento'],
  ['x² + 7x − 1 = 0', 'x al cuadrado más 7 x menos 1 es igual a 0'],
  // raíces
  ['√(x + 1)', 'la raíz cuadrada de la cantidad x más 1'],
  ['√x', 'la raíz cuadrada de x'],
  ['2√3', '2 por la raíz cuadrada de 3'],
  ['Dos lados miden √3 y √7.', 'Dos lados miden la raíz cuadrada de 3 y la raíz cuadrada de 7.'],
  ['x = (8 ± 2√3)/2', 'x es igual a la cantidad 8 más menos 2 por la raíz cuadrada de 3, sobre 2'],
  // valor absoluto
  ['|x − 3|', 'el valor absoluto de x menos 3'],
  ['y = |x − 3| + 1', 'i griega es igual al valor absoluto de x menos 3, más 1'],
  ['3|x − 4|', '3 por el valor absoluto de x menos 4'],
  // subíndices
  ['a₁ = 9', 'a sub 1 es igual a 9'],
  ['x₁ + x₂', 'x sub 1 más x sub 2'],
  ['a_n = a_(n − 1) − 32', 'a sub n es igual a a sub n menos 1, menos 32'],
  // decimales, porcentajes, dinero, grados, unidades
  ['0.5', '0 punto 5'],
  ['3.14', '3 punto 14'],
  ['0.05', '0 punto 0 5'],
  ['20%', '20 por ciento'],
  ['$25', '25 dólares'],
  ['$1', '1 dólar'],
  ['$2.50', '2 dólares con 50 centavos'],
  ['Un juego de $20 tiene 20% de descuento.', 'Un juego de 20 dólares tiene 20 por ciento de descuento.'],
  ['−8 °F', 'menos 8 grados Fahrenheit'],
  ['25 °C', '25 grados Celsius'],
  ['6 cm', '6 centímetros'],
  ['1 cm', '1 centímetro'],
  ['Un buzo está a −20 m.', 'Un buzo está a menos 20 metros.'],
  ['60 km/h', '60 kilómetros por hora'],
  ['5 m²', '5 metros cuadrados'],
  ['2,000 personas', '2000 personas'],
  // fracciones, también con letras
  ['x/2', 'x sobre 2'],
  ['(x + 1)/2', 'la cantidad x más 1, sobre 2'],
  ['3x/4 = 6', '3 x sobre 4 es igual a 6'],
  ['(x + 1)/(x − 2)', 'la cantidad x más 1, sobre la cantidad x menos 2'],
  ['2 1/2', '2 y 1 sobre 2'],
  ['π es exactamente la fracción 22/7.', 'pi es exactamente la fracción 22 sobre 7.'],
  // funciones
  ['g(x) = 3x + 4', 'g de x es igual a 3 x más 4'],
  ['f(4)', 'f de 4'],
  ['h(−4)', 'h de menos 4'],
  ['f(x + 1)', 'f de la cantidad x más 1'],
  ['f(x) = g(x)', 'f de x es igual a g de x'],
  ['h(t) = −16t(t − 1)', 'h de t es igual a menos 16 t por la cantidad t menos 1'],
  ['¿Qué significa w(0) = 33?', '¿Qué significa w de 0 es igual a 33?'],
  // puntos y pares ordenados
  ['(−1, −4)', 'el punto menos 1, menos 4'],
  ['(x, y)', 'el punto x, i griega'],
  ['el punto (2, 3)', 'el punto 2, 3'],
  ['El vértice es (4, 263).', 'El vértice es el punto 4, 263.'],
  ['Una recta pasa por (0, −3) y (5, −3).', 'Una recta pasa por el punto 0, menos 3 y el punto 5, menos 3.'],
  ['Marca los puntos (1, 2), (3, 4) y (5, 6).', 'Marca los puntos 1, 2; 3, 4 y 5, 6.'],
  ['Haz un diagrama de dispersión de (2, 7), (4, 11), (6, 9).', 'Haz un diagrama de dispersión de los puntos 2, 7; 4, 11; 6, 9.'],
  // intervalos y conjuntos
  ['(−∞, 3)', 'el intervalo desde menos infinito hasta 3, sin incluir 3'],
  ['[2, 5]', 'el intervalo desde 2 hasta 5, incluyendo 2 y 5'],
  ['(2, 5]', 'el intervalo desde 2 hasta 5, incluyendo 5 pero no 2'],
  ['[2, ∞)', 'el intervalo desde 2 hasta infinito, incluyendo 2'],
  ['el intervalo (2, 5)', 'el intervalo desde 2 hasta 5, sin incluir 2 ni 5'],
  ['dominio: {1, 3, 4, 5}', 'dominio: el conjunto 1, 3, 4, 5'],
  ['intervalos 10–19 y 20–29', 'intervalos 10 a 19 y 20 a 29'],
  // sucesiones
  ['1, 4, 7, 10, …', '1, 4, 7, 10, y así sucesivamente'],
  ['Una sucesión es 2, 8, 32, … Cada término se multiplica por 4.', 'Una sucesión es 2, 8, 32, y así sucesivamente. Cada término se multiplica por 4.'],
  // letras multiplicadas y palabras que no cambian
  ['b² − 4ac', 'b al cuadrado menos 4 a c'],
  ['y = mx + b', 'i griega es igual a m x más b'],
  ['Halla el término 12.', 'Halla el término 12.'],
  ['σ ≈ 5.7', 'sigma es aproximadamente 5 punto 7'],
  ['7π', '7 pi'],
  ['∞', 'infinito'],
  // la letra y, o la palabra "y"
  ['Busca la misma letra y la misma potencia.', 'Busca la misma letra y la misma potencia.'],
  ['Sea x los céspedes y sea y los autos.', 'Sea x los céspedes y sea i griega los autos.'],
  ['el intercepto con el eje y', 'el intercepto con el eje i griega'],
  ['Predice y cuando x = 8.', 'Predice i griega cuando x es igual a 8.'],
  ['con x y y en pies', 'con x y i griega en pies'],
  ['¿Cuál es el vértice, y es un máximo o un mínimo?', '¿Cuál es el vértice, y es un máximo o un mínimo?'],
  // oraciones alrededor de las matemáticas
  ['Maya tiene $25 ahorrados. Ahorra $8 más cada semana. ¿Después de cuántas semanas tendrá $89?', 'Maya tiene 25 dólares ahorrados. Ahorra 8 dólares más cada semana. ¿Después de cuántas semanas tendrá 89 dólares?'],
  ['¿Qué significa 58? (A) la cuota (B) los meses', '¿Qué significa 58? A, la cuota. B, los meses'],
  ['Junta los términos con a (4a − a = 3a).', 'Junta los términos con a, 4 a menos a es igual a 3 a.'],
  ['En {n}, revisa el signo.', 'En n, revisa el signo.'],
  ['Solo puedo revisar +, −, ×, ÷, potencias y raíces cuadradas.', 'Solo puedo revisar más, menos, por, dividido entre, potencias y raíces cuadradas.'],
  ['"Más de $200" deja fuera el 200, así que usa >.', '"Más de 200 dólares" deja fuera el 200, así que usa el signo mayor que.'],
  ['x: 1, −1, −3; y: 4, 4, −2', 'x: 1, menos 1, menos 3; i griega: 4, 4, menos 2'],
  ['2x + 6 = 14\n2x = 8\nx = 4', '2 x más 6 es igual a 14. 2 x es igual a 8. x es igual a 4'],
  ['Pensando…', 'Pensando'],
  ['Álgebra 1 · Prototipo', 'Álgebra 1, Prototipo']
];

EN.forEach(([text, want]) => eq(S.say(text, 'en'), want, 'en: ' + JSON.stringify(text)));
ES.forEach(([text, want]) => eq(S.say(text, 'es'), want, 'es: ' + JSON.stringify(text)));
ok(EN.length >= 80 && ES.length >= 80, 'at least 80 cases in each language (' + EN.length + ', ' + ES.length + ')');
ok(new Set(EN.map((c) => c[0])).size === EN.length && new Set(ES.map((c) => c[0])).size === ES.length, 'no case is listed twice');
eq(S.say('3x² − 5 ≤ 7'), S.say('3x² − 5 ≤ 7', 'en'), 'no language given: English');
eq(S.say('3x² − 5 ≤ 7', 'es-MX'), S.say('3x² − 5 ≤ 7', 'es'), 'a full language tag works (es-MX)');
eq(S.say('', 'en'), '', 'nothing to read: an empty answer');
eq(S.say(null, 'es'), '', 'null: an empty answer');
eq(S.say('   \n ', 'en'), '', 'only spaces: an empty answer');
eq(S.say(42, 'en'), '42', 'a number, not a string');

// ------------------------------------------------------------------ 2. every symbol
const RAW = S.RAW;
function rawLeft(out) { for (const ch of out) if (RAW.indexOf(ch) >= 0) return ch; return ''; }
// the symbols the brief names: each is in a case of both tables, and each is read on its own and inside a line
const NAMED = ['²', '^', '(', ')', '−', '×', '÷', '/', '=', '<', '>', '≤', '≥', '±', '√', '|', '₁', '_', '.', '%', '$', '°', '…', '³', '⁴', '∞', '[', ']', '{', '}', '·', '*', '+', '≠', '≈', 'π', 'σ', '–'];
NAMED.forEach((ch) => {
  ok(EN.some((c) => c[0].indexOf(ch) >= 0), 'the English table has a case with ' + ch);
  ok(ES.some((c) => c[0].indexOf(ch) >= 0), 'the Spanish table has a case with ' + ch);
});
[' or ', ' and ', 'f(x)', 'g(x)', 'x³', 'x^n', '2^x', ' cm', 'km/h'].forEach((piece) => ok(EN.some((c) => c[0].indexOf(piece) >= 0) && (ES.some((c) => c[0].indexOf(piece) >= 0) || piece === ' and '), 'both tables have a case with "' + piece.trim() + '"'));
// the character lists of the engine's normalize(): every spelling the engine accepts is read, and read like the main one
const engineSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'engine.js'), 'utf8');
const normBody = engineSrc.slice(engineSrc.indexOf('function normalize(raw'), engineSrc.indexOf('// --------------------------------------------------------------- parsing'));
ok(normBody.length > 500, 'found normalize() in src/engine.js');
const classes = [];
normBody.replace(/replace\(\/\[([^\]\\]+)\]\/g, '([^']*)'\)/g, (m, chars, to) => { classes.push([Array.from(chars), to]); return m; });
// the dashes normalize() reads as a minus live in DASH_RE (shared with dlFlat and grFlat), named just above it
const dashes = /var DASH_RE = \/\[([^\]\\]+)\]\/g;/.exec(engineSrc);
if (dashes && /replace\(DASH_RE, '-'\)/.test(normBody)) classes.push([Array.from(dashes[1]), '-']);
ok(classes.length >= 6, 'read the character lists of normalize() (' + classes.length + ')');
const MAIN = { '-': '−', '*': '·', '/': '/', '<=': '≤', '>=': '≥', '(': '(', ')': ')', ' ': ' ' };
let spellings = 0;
classes.forEach(([chars, to]) => {
  chars.forEach((ch) => {
    spellings++;
    ['en', 'es'].forEach((lang) => {
      const line = to === '(' ? '2' + ch + 'x + 1)' : to === ')' ? '2(x + 1' + ch : to === ' ' ? 'x = 4 ' + ch : 'x ' + ch + ' 4';
      const out = S._strict(line, lang);
      ok(out && !rawLeft(out) && out.indexOf(ch) < 0, lang + ': the engine reads ' + JSON.stringify(ch) + ' and so does say(): ' + JSON.stringify(out));
      if (has(MAIN, to) && to !== '(' && to !== ')' && to !== ' ' && ch !== '–' && ch !== '—' && ch !== '―' && ch !== '÷') eq(out, S._strict('x ' + MAIN[to] + ' 4', lang), lang + ': ' + JSON.stringify(ch) + ' is read like ' + MAIN[to]);
    });
  });
});
function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
[['x ≠ 4', 'x != 4'], ['x²', 'x^2'], ['x²', 'x**2'], ['x ± 4', 'x +/- 4'], ['x ± 4', 'x ∓ 4'], ['(1/2)x', '½x'], ['√(x)', 'sqrt(x)'], ['√5', 'sqrt(5)'],
  ['2(x + 1)', '2[x + 1]'], ['x ≤ 4', 'x =< 4'], ['x ≥ 4', 'x => 4'], ['x = 4', 'x == 4'], ['x ≤ 4', 'x ⩽ 4'], ['x ≥ 4', 'x ⩾ 4'], ['1000', '1,000']].forEach(([a, b]) => {
  eq(S.say(b, 'en'), S.say(a, 'en'), 'en: ' + b + ' is read like ' + a);
  eq(S.say(b, 'es'), S.say(a, 'es'), 'es: ' + b + ' is read like ' + a);
});
'⁰¹²³⁴⁵⁶⁷⁸⁹'.split('').forEach((ch, i) => ['en', 'es'].forEach((lang) => eq(S.say('x' + ch, lang), S.say('x^' + i, lang), lang + ': x' + ch + ' is read like x^' + i)));
eq(S.say('x⁻²', 'en'), S.say('x^(−2)', 'en'), 'a raised minus sign');
// the keys of the math keyboard (src/app.js KEYS): what each key types is read, alone and in a line
const appSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
const keysBody = (/var KEYS = \[([\s\S]*?)\];/.exec(appSrc) || [])[1] || '';
const KEYS = [];
keysBody.replace(/\['([^']*)',\s*'([^']*)'\]/g, (m, label, types) => { KEYS.push([label, types]); return m; });
ok(KEYS.length >= 18, 'read the keyboard keys from src/app.js (' + KEYS.length + ')');
KEYS.forEach(([label, types]) => ['en', 'es'].forEach((lang) => {
  const alone = S._strict(types, lang), inLine = S._strict('3x' + types + '2', lang), shown = label === 'key-or' ? 'or' : label;
  ok(alone && !rawLeft(alone), lang + ': the key ' + label + ' is read on its own: ' + JSON.stringify(alone));
  ok(inLine && !rawLeft(inLine) && /^3 x\b/.test(inLine), lang + ': the key ' + label + ' is read in a line: ' + JSON.stringify(inLine));
  ok(S._strict(shown, lang) && !rawLeft(S._strict(shown, lang)), lang + ': the label of the key ' + label + ' is read');
}));

// ------------------------------------------------------------------ 3. every text of the app
const corpus = [];
function add(text, lang, where) { if (typeof text === 'string' && /\S/.test(text)) corpus.push({ text, lang, where }); }
function walk(v, lang, where) {
  if (typeof v === 'string') add(v, lang, where);
  else if (Array.isArray(v)) v.forEach((x, i) => walk(x, lang, where + '[' + i + ']'));
  else if (v && typeof v === 'object') Object.keys(v).forEach((k) => walk(v[k], lang, where + '.' + k));
}
let nProblems = 0;
D.problems.forEach((p) => {
  nProblems++;
  ['text', 'story', 'title', 'target'].forEach((k) => { add(p[k], 'en', p.id + '.' + k); add(p[k + 'Es'], 'es', p.id + '.' + k + 'Es'); });
  const es = (STR.es.problems || {})[p.id];
  if (es) walk(es, 'es', 'strings.es.problems.' + p.id);
  ['sample', 'solution'].forEach((k) => (p[k] || []).forEach((line, i) => { add(line, 'en', p.id + '.' + k + i); add(line, 'es', p.id + '.' + k + i); }));
  (p.likely || []).forEach((l, i) => (l.lines || []).forEach((line) => { add(line, 'en', p.id + '.likely' + i); add(line, 'es', p.id + '.likely' + i); }));
});
ok(nProblems === D.base.length + D.pool.length && D.pool.length > 1000, 'the bank and the pool: ' + nProblems + ' problems');
D.mistakes.forEach((m) => ['label', 'question', 'nudge'].forEach((k) => add(m[k], 'en', 'mistake.' + m.id + '.' + k)));
ok(Object.keys(STR.es.mistakes).length >= D.mistakes.length - 2, 'the Spanish mistake hints are in src/strings.js');
walk(STR.en, 'en', 'strings.en');
walk(STR.es, 'es', 'strings.es');
let nExamples = 0;
['examples.json', 'examples-pool.json'].forEach((file) => {
  const E = require('../data/' + file);
  Object.keys(E.skills).forEach((skill) => E.skills[skill].forEach((ex, i) => {
    nExamples++;
    const where = file + ':' + skill + '#' + i;
    Object.keys(ex).forEach((k) => { if (typeof ex[k] === 'string' && k !== 'level' && k !== 'check') { add(ex[k], /Es$/.test(k) ? 'es' : 'en', where + '.' + k); if (k === 'problem') add(ex[k], 'es', where + '.' + k); } });
    (ex.steps || []).forEach((st, j) => Object.keys(st).forEach((k) => {
      if (typeof st[k] !== 'string' || k === 'move') return;
      add(st[k], /Es$/.test(k) ? 'es' : 'en', where + '.step' + j + '.' + k);
      if (k === 'line') add(st[k], 'es', where + '.step' + j + '.line');   // a line with no Spanish form is shown as it is
    }));
  }));
});
const items = require('../data/diagnostic-items.json').items;
items.forEach((it, i) => Object.keys(it).forEach((k) => { if (typeof it[k] === 'string' && k !== 'skill') { add(it[k], /Es$/.test(k) ? 'es' : 'en', 'checkup#' + i + '.' + k); if (!/Es$/.test(k)) add(it[k], 'es', 'checkup#' + i + '.' + k); } }));
const warm = require('../data/warmups.json');
let nWarm = 0;
Object.keys(warm).forEach((m) => { if (m === '_about') return; warm[m].forEach((it, i) => { nWarm++; Object.keys(it).forEach((k) => { if (typeof it[k] === 'string') { add(it[k], /Es$/.test(k) ? 'es' : 'en', 'warmup.' + m + '#' + i + '.' + k); if (!/Es$/.test(k)) add(it[k], 'es', 'warmup.' + m + '#' + i + '.' + k); } }); }); });
ok(nExamples > 300 && items.length > 500 && nWarm > 100, 'examples, check-up items and warm-ups were read (' + nExamples + ', ' + items.length + ', ' + nWarm + ')');
// the Learn lines of "Today's session" (ideas step 8), as the page shows them (the math without its backticks)
const LEARN = require('../data/learn.json').skills;
Object.keys(LEARN).forEach((id) => ['en', 'es'].forEach((lg) => (LEARN[id][lg] || []).forEach((line, i) => add(line.replace(/`/g, ''), lg, 'learn.' + id + '.' + lg + (i + 1)))));

const VOCAB = { en: S.words('en'), es: S.words('es') };
const seen = new Set();
let read = 0, lastResort = 0;
corpus.forEach(({ text, lang, where }) => {
  const key = lang + '\u0000' + text;
  if (seen.has(key)) return;
  seen.add(key); read++;
  let strict = null, out;
  try { strict = S._strict(text, lang); } catch (e) { ok(false, where + ': say() threw on ' + JSON.stringify(text) + ': ' + e.message); }
  out = S.say(text, lang);
  if (strict !== out) lastResort++;
  ok(typeof out === 'string' && /\S/.test(out), where + ': an empty answer for ' + JSON.stringify(text));
  const left = rawLeft(out);
  ok(!left, where + ': a raw ' + left + ' is left in ' + JSON.stringify(out) + ' (from ' + JSON.stringify(text) + ')');
  ok(out === out.trim() && !/\s{2,}/.test(out) && !/\s[,.;:?!]/.test(out) && !/,,|,\.|\.\./.test(out), where + ': tidy spacing and punctuation in ' + JSON.stringify(out));
  // only words that are in the text, or in the module's own list
  const words = out.match(/[A-Za-zÀ-ÖØ-öø-ÿ]+/g) || [];
  const strange = words.filter((w) => text.indexOf(w) < 0 && !has(VOCAB[lang], w));
  ok(!strange.length, where + ': says a word that is not in the text: ' + strange.join(', ') + ' (' + JSON.stringify(text) + ' -> ' + JSON.stringify(out) + ')');
  // only numbers that are in the text (a fraction sign and cents aside): every run of digits said is in the text
  if (!/[½¼¾⅓⅔⅕⅛]|\$\s?\d*\.\d/.test(text)) {
    const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹', SUBS = '₀₁₂₃₄₅₆₇₈₉';
    const plainText = Array.from(text).map((ch) => SUPS.indexOf(ch) >= 0 ? String(SUPS.indexOf(ch)) : SUBS.indexOf(ch) >= 0 ? String(SUBS.indexOf(ch)) : ch).join('').replace(/(\d),(?=\d{3})/g, '$1');
    const extra = (out.match(/\d+/g) || []).filter((run) => plainText.indexOf(run) < 0);
    ok(!extra.length, where + ': says a number that is not in the text: ' + extra.join(', ') + ' (' + JSON.stringify(text) + ' -> ' + JSON.stringify(out) + ')');
  }
});
ok(read > 15000, 'texts read: ' + read);
ok(lastResort === 0, 'the last-resort path was never needed (' + lastResort + ')');

// ------------------------------------------------------------------ 4. random strings
let seed = 20261111;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
const ALPHABET = ['x', 'y', 'a', 'n', 'f', 'g', '2', '3', '10', '0.5', ' ', ' ', ' ', '+', '−', '-', '–', '—', '×', '·', '*', '÷', '/', '=', '<', '>', '≤', '≥', '≠', '≈', '±', '√', '^', '²', '³', '⁴', '₁', '_',
  '(', ')', '[', ']', '{', '}', '|', ',', '.', ';', ':', '?', '%', '$', '°', '…', '∞', 'π', 'σ', '½', ' or ', ' and ', ' y ', ' o ', 'sqrt', 'abs', 'the ', 'cm', 'F', '→', '←', '"', '“', '”', '¿', '\n', '<=', '>=', '!=', '+/-', '**', '...', "'", '#', '&', '~', '@', '\\', '\t'];
const RANDOM = 20000;
for (let i = 0; i < RANDOM; i++) {
  let text = '';
  const len = 1 + Math.floor(rnd() * 14);
  for (let j = 0; j < len; j++) text += ALPHABET[Math.floor(rnd() * ALPHABET.length)];
  const lang = i % 2 ? 'es' : 'en';
  let out = null;
  try { out = S._strict(text, lang); } catch (e) { ok(false, 'random: say() threw on ' + JSON.stringify(text) + ': ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')); continue; }
  ok(typeof out === 'string' && !rawLeft(out), 'random: a raw ' + rawLeft(out || '') + ' is left in ' + JSON.stringify(out) + ' (from ' + JSON.stringify(text) + ')');
  if (/[A-Za-z0-9]/.test(text)) ok(/\S/.test(out), 'random: an empty answer for ' + JSON.stringify(text));
  ok(S.say(text, lang) === out || !out, 'random: say() and its checked path agree on ' + JSON.stringify(text));
}
// the last resort itself: every symbol still becomes a word
RAW.split('').forEach((ch) => ['en', 'es'].forEach((lang) => ok(!rawLeft(S._plain('x ' + ch + ' 4', lang)) && /\S/.test(S._plain(ch, lang)), lang + ': the last-resort path reads ' + ch)));

// ------------------------------------------------------------------ 5. voices
const V = (name, lang, local, def) => ({ name, lang, localService: local, default: !!def, voiceURI: name });
const enLocal = V('Samantha', 'en-US', true), enGB = V('Daniel', 'en-GB', true), enCloud = V('Google US English', 'en-US', false, true);
const esUS = V('Paulina US', 'es-US', true), esMX = V('Paulina', 'es-MX', true), esES = V('Mónica', 'es-ES', true), esCloud = V('Google español de Estados Unidos', 'es-US', false);
eq(S.pickVoice([enGB, enLocal, esMX], 'en'), enLocal, 'English: en-US before another English voice');
eq(S.pickVoice([enGB, esMX], 'en'), enGB, 'English: any English voice when there is no en-US');
eq(S.pickVoice([esES, esMX, esUS], 'es'), esUS, 'Spanish: es-US first');
eq(S.pickVoice([esES, esMX], 'es'), esMX, 'Spanish: then es-MX');
eq(S.pickVoice([enLocal, esES], 'es'), esES, 'Spanish: then any Spanish voice');
eq(S.pickVoice([enCloud, enLocal], 'en'), enLocal, 'the default voice is a cloud voice: the device voice is used, never the default');
eq(S.pickVoice([enCloud], 'en'), null, 'only a cloud voice: none');
eq(S.pickVoice([enCloud, esCloud, enLocal], 'es'), null, 'no device voice for Spanish: none (an English voice never reads Spanish)');
eq(S.pickVoice([esUS, esMX], 'en'), null, 'no English voice: none');
eq(S.pickVoice([], 'en'), null, 'an empty list: none');
eq(S.pickVoice(null, 'en'), null, 'no list: none');
eq(S.pickVoice(undefined, 'es'), null, 'no list: none (Spanish)');
eq(S.pickVoice([V('a', 'en-US', undefined), V('b', 'en-US', 'true'), V('c', 'en-US', 1), V('d', 'en-US', null)], 'en'), null, 'localService must be exactly true');
eq(S.pickVoice([V('Android', 'en_US', true)], 'en').name, 'Android', 'a tag with an underscore (en_US)');
eq(S.pickVoice([V('up', 'ES-MX', true)], 'es').name, 'up', 'a tag in capitals');
eq(S.pickVoice([V('first', 'en-US', true), V('second', 'en-US', true, true)], 'en').name, 'second', 'two device voices of the same language: the device default first');
eq(S.pickVoice([V('first', 'en-US', true), V('second', 'en-US', true)], 'en').name, 'first', '... else the first in the list');
eq(S.pickVoice([enLocal, enGB], 'en', { en: ['en-GB', 'en'] }), enGB, 'the order comes from the config given');
eq(S.pickVoice([enLocal, enGB], 'en', ['en-GB']), enGB, 'a plain list works too');
eq(S.pickVoice([enLocal, esMX], 'es', { es: ['en-US', 'es'] }), esMX, 'a tag of another language in the list is skipped');
eq(S.pickVoice([V('est', 'est', true), V('eng', 'eng-x', true)], 'es'), null, 'a tag that only starts like the language is not a match');
eq(S.pickVoice({ length: 2, 0: enCloud, 1: enLocal }, 'en'), enLocal, 'an array-like list (what getVoices returns in some browsers)');
eq(S.pickVoice([enLocal], 'en-US'), enLocal, 'the page language may be a full tag');
// a seeded mix of lists: never a cloud voice, never another language, null only when nothing fits
const LANGS = ['en-US', 'en-GB', 'en_AU', 'es-US', 'es-MX', 'es-ES', 'es_419', 'fr-FR', 'de-DE', 'pt-BR', ''];
for (let i = 0; i < 3000; i++) {
  const list = [];
  const n = Math.floor(rnd() * 7);
  for (let j = 0; j < n; j++) list.push(V('v' + j, LANGS[Math.floor(rnd() * LANGS.length)], rnd() < 0.5 ? true : (rnd() < 0.5 ? false : undefined), rnd() < 0.2));
  ['en', 'es'].forEach((lang) => {
    const v = S.pickVoice(list, lang);
    const fits = list.filter((x) => x.localService === true && x.lang.toLowerCase().replace('_', '-').split('-')[0] === lang);
    if (v) ok(v.localService === true && fits.indexOf(v) >= 0, 'random voices: the pick is on the device and of the language');
    else ok(fits.length === 0, 'random voices: none only when no device voice fits');
    ok(S.canSpeak({ speak() {}, cancel() {} }, list, lang) === !!v, 'canSpeak agrees with pickVoice');
  });
}
ok(S.isLocal(enLocal) && !S.isLocal(enCloud) && !S.isLocal(null) && !S.isLocal({ localService: 'true' }), 'isLocal: exactly true');
ok(!S.canSpeak(null, [enLocal], 'en') && !S.canSpeak({}, [enLocal], 'en') && !S.canSpeak({ speak() {} }, [enLocal], 'en'), 'canSpeak: no speechSynthesis, no button');

// one press of the button, as data: a device voice or nothing at all
const pl = S.plan('Solve 3x² − 5 ≤ 7', 'en', [enCloud, enGB, enLocal]);
ok(pl && pl.voice === enLocal && pl.lang === 'en-US' && pl.rate === 0.9 && pl.pieces.join(' ') === 'Solve 3 x squared minus 5 is less than or equal to 7', 'plan(): the device voice, its language, the rate and the words');
eq(S.plan('Solve 3x² − 5 ≤ 7', 'en', [enCloud]), null, 'plan(): the only voice is a cloud voice (and the default): nothing is spoken');
eq(S.plan('Resuelve 3x² − 5 ≤ 7', 'es', [enCloud, enLocal, esCloud]), null, 'plan(): no device voice for Spanish: nothing is spoken');
eq(S.plan('Solve x = 4', 'en', []), null, 'plan(): no voices yet: nothing is spoken');
eq(S.plan('   ', 'en', [enLocal]), null, 'plan(): nothing to read: nothing is spoken');
eq(S.plan('x = 4', 'es', [V('Android', 'es_US', true)]).lang, 'es-US', 'plan(): the language tag of the voice, with a hyphen');

// ------------------------------------------------------------------ 6. pieces, config, code
const long = 'Maya has $25 saved. She adds $8 every week. Let w be the number of weeks. After how many weeks will she have $89? Write an equation, 25 + 8w = 89, and solve it. Then check your answer in the story: is 3.5 weeks a sensible answer here?';
const pieces = S.parts(long, 'en', 80);
eq(pieces.join(' '), S.say(long, 'en'), 'parts(): the pieces joined are the whole text');
ok(pieces.length >= 3 && pieces.every((p) => p.length <= 120 && /\S/.test(p)), 'parts(): short pieces (' + pieces.map((p) => p.length).join(', ') + ')');
ok(pieces.slice(0, -1).every((p) => /[.?!;]$/.test(p)), 'parts(): every cut is at the end of a sentence');
ok(S.parts(long, 'en').length < pieces.length, 'parts(): the piece size comes from the config when none is given');
eq(S.parts('', 'en').length, 0, 'parts(): nothing to read, no pieces');
eq(S.parts('x = 4', 'es').join(' '), 'x es igual a 4', 'parts(): a short text is one piece');
corpus.slice(0, 4000).forEach(({ text, lang }) => { if (S.parts(text, lang).join(' ') !== S.say(text, lang)) ok(false, 'parts() loses or changes words in ' + JSON.stringify(text)); });
checks++;

// ------------------------------------------------------------------ 6b. spot(): the look-again spot in words (Simplify review, K22)
[['-', 'en', '2x ', 'the minus sign'], ['−', 'es', '', 'el signo menos'], ['+', 'en', '3x ', 'the plus sign'], ['+', 'es', '', 'el signo más'],
  ['- 4', 'en', '2x ', 'minus 4'], ['− 4', 'es', '2x ', 'menos 4'], ['+ 5', 'en', '3x ', 'plus 5'], ['+ 5', 'es', '3x ', 'más 5'],
  ['- 4', 'en', '(', 'negative 4'], ['-4', 'en', '= ', 'negative 4'], ['+ 5', 'en', '= ', 'positive 5'], ['- 3', 'en', '(x + 2) ', 'minus 3'],
  ['- 1', 'en', 'x² ', 'minus 1'],
  ['2', 'en', 'x = ', '2'], ['16', 'es', 'x = ', '16'], ['3x', 'en', '2 + ', '3 x'], ['x^2', 'en', '', 'x squared'], ['x^2', 'es', '', 'x al cuadrado'],
  ['=', 'en', '2x ', 'the equals sign'],
  ['(', 'en', '2', ''], [')', 'es', '2(x', ''], ['|', 'en', '', ''], [',', 'en', '(2', ''], ['sqrt', 'en', '', ''], ['abs', 'es', '', ''], ['', 'en', '', ''], ['  ', 'es', '', '']
].forEach(([part, lg, before, want]) => eq(S.spot(part, lg, before), want, `spot(${JSON.stringify(part)}, ${lg}, ${JSON.stringify(before)})`));
// only words of the file's own list, or digits and letters from the part
['en', 'es'].forEach((lg) => {
  const W = S.words(lg);
  ['-', '+', '- 4', '+ 5', '3x', 'x^2', '2(x + 1)', '-x', '=', '≤'].forEach((part) => ['', '2x ', '('].forEach((before) => {
    const out = S.spot(part, lg, before);
    ok(out.split(/\s+/).filter(Boolean).every((w) => W[w] || part.indexOf(w) >= 0 || /^[0-9.]+$/.test(w)), `spot() says only its own words and the part's (${lg}, ${JSON.stringify(part)}): ${out}`);
  }));
});

const sp = CFG.speech;
ok(sp && sp.rate === 0.9, 'config: speech.rate is 0.9');
ok(sp && typeof sp.voiceWaitMs === 'number' && sp.voiceWaitMs >= 250 && sp.voiceWaitMs <= 5000, 'config: speech.voiceWaitMs is a sensible wait');
ok(sp && JSON.stringify(sp.prefer.en) === '["en-US","en"]' && JSON.stringify(sp.prefer.es) === '["es-US","es-MX","es"]', 'config: the voice languages in order');
ok(S.settings().rate === 0.9 && S.settings().voiceWaitMs === sp.voiceWaitMs, 'settings(): from the config');
ok(S.settings({ rate: 9 }).rate === 2 && S.settings({ rate: 0 }).rate === 0.5 && S.settings({ rate: NaN }).rate === 0.9, 'settings(): the rate stays inside what browsers accept');

const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'speak.js'), 'utf8');
const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`|\.\.\.[A-Za-z_\[]|\bclass\b|\basync\b/.test(code.replace(/'(?:[^'\\\n]|\\.)*'/g, "''").replace(/\/(?:[^\/\\\n]|\\.)+\/[gimuy]*/g, '0')), 'speak.js is plain ES5');
ok(!/document|window\.|navigator|speechSynthesis|SpeechSynthesisUtterance|localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon|Date\.now|new Date|setTimeout|setInterval|Math\.random/.test(code), 'speak.js: no DOM, speech, storage, network, clock or chance');
ok(/root\.StepCheckSpeak = factory/.test(src) && /module\.exports = factory/.test(src), 'speak.js is UMD (window.StepCheckSpeak)');
const cfgSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'steps-config.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`/.test(cfgSrc), 'steps-config.js is still plain ES5');

fails.slice(0, 40).forEach((f) => console.log('FAIL speak: ' + f));
console.log(`Reading math as words: ${EN.length} English and ${ES.length} Spanish cases; ${spellings} engine spellings and ${KEYS.length} keyboard keys read; ${read} texts of the app read in their language (never thrown, empty or with a raw symbol; only words and digits from the text); ${RANDOM} random strings; voices: device only; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
