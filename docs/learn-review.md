# The Learn lines, for a teacher to skim

Written by `node scripts/learn-review.js` from `data/learn.json` (ideas step 8); `npm test` fails while it is out of
date. In "Today's session", the Learn step shows a skill's 2 or 3 lines above its worked example, and nowhere else.
Each English line is followed by its Spanish line. Math is in `code`. `test/learn.js` holds every line to at most 12
words, no word like "wrong", math the engine reads (the same in both languages) and the leak guard against every
practice problem of the skill; a person still reads them for sense, tone and the Spanish.

44 of 141 skills have their lines (the rest are marked "No lines yet").

## Foundations (grades 6-8) (21 of 21)

**Add and subtract integers** (`found-integer-add-sub`)

- Adding a positive number moves right on the number line.
  <br>*Sumar un positivo mueve a la derecha en la recta numérica.*
- Adding a negative number moves left.
  <br>*Sumar un número negativo mueve a la izquierda.*
- Subtracting a number is the same as adding its opposite.
  <br>*Restar un número es lo mismo que sumar su opuesto.*

**Multiply and divide integers** (`found-integer-mult-div`)

- First multiply or divide the numbers without their signs.
  <br>*Primero multiplica o divide los números sin sus signos.*
- Two signs that match give a positive answer.
  <br>*Dos signos iguales dan una respuesta positiva.*
- Two different signs give a negative answer.
  <br>*Dos signos distintos dan una respuesta negativa.*

**Plot and read points on a number line and the coordinate plane** (`found-plot-points`)

- Negative numbers sit left of zero on a number line.
  <br>*Los negativos van a la izquierda del cero en la recta numérica.*
- A point on a grid has two numbers in order.
  <br>*Un punto en la cuadrícula tiene dos números en orden.*
- Move across by the first, then up or down by the second.
  <br>*Avanza de lado con el primero; sube o baja con el segundo.*

**Use inequality symbols and graph a simple inequality on a number line** (`found-inequality-graph`)

- The open side of the symbol faces the bigger number.
  <br>*El lado abierto del símbolo mira hacia el número mayor.*
- An open dot leaves the number out; a closed dot keeps it.
  <br>*Un punto abierto deja fuera el número; uno cerrado lo incluye.*
- The arrow shows all the other numbers that work.
  <br>*La flecha muestra todos los otros números que funcionan.*

**Find the greatest common factor and use it to simplify a fraction** (`found-gcf`)

- A factor divides a number with nothing left over.
  <br>*Un factor divide a un número sin que sobre nada.*
- The greatest common factor is the biggest factor two numbers share.
  <br>*El máximo común divisor es el mayor factor que comparten dos números.*
- Divide the top and bottom by it to simplify a fraction.
  <br>*Divide arriba y abajo entre él para simplificar una fracción.*

**Add and subtract fractions with unlike denominators** (`found-fraction-add-sub`)

- You can add fractions only when their denominators match.
  <br>*Solo puedes sumar fracciones cuando los denominadores son iguales.*
- Rename each fraction so they share a common denominator.
  <br>*Primero escribe cada fracción con un denominador común.*
- Then add or subtract the numerators and keep the denominator.
  <br>*Luego suma o resta los numeradores y deja el denominador.*

**Multiply and divide fractions** (`found-fraction-mult-div`)

- To multiply fractions, multiply the numerators and multiply the denominators.
  <br>*Para multiplicar fracciones, multiplica los numeradores y los denominadores.*
- Dividing by a fraction is the same as multiplying by its flip.
  <br>*Dividir entre una fracción es igual que multiplicar por su inversa.*
- Simplify the result if the top and bottom share a factor.
  <br>*Simplifica el resultado si arriba y abajo comparten un factor.*

**Evaluate whole-number powers, including negative bases** (`found-powers`)

- A power is a short way to write repeated multiplying.
  <br>*Una potencia es una forma corta de escribir una multiplicación repetida.*
- The exponent says how many times to use the base.
  <br>*El exponente dice cuántas veces se usa la base.*
- `(−3)²` and `−3²` are not the same.
  <br>*`(−3)²` y `−3²` no son iguales.*

**Find square roots of perfect squares** (`found-perfect-square-roots`)

- A square root undoes squaring a number.
  <br>*La raíz cuadrada deshace elevar un número al cuadrado.*
- Ask which number times itself makes the number inside.
  <br>*Pregunta qué número por sí mismo da el número de adentro.*
- A perfect square has a whole number as its square root.
  <br>*Un cuadrado perfecto tiene un número entero como raíz cuadrada.*

**Classify a number as rational or irrational** (`found-classify-rational`)

- Rational numbers are fractions of integers, but irrational numbers are not.
  <br>*Los racionales son fracciones de enteros, pero los irracionales no.*
- Decimals that end or repeat are rational, and the rest are irrational.
  <br>*Decimales que terminan o se repiten son racionales, y los demás irracionales.*
- Square roots of perfect squares are rational, others are irrational.
  <br>*Las raíces de cuadrados perfectos son racionales, y las demás irracionales.*

**Use the order of operations on a numerical expression** (`found-order-of-operations`)

- Work inside parentheses first, then do powers.
  <br>*Primero resuelve lo que está dentro de los paréntesis, luego las potencias.*
- Next multiply and divide from left to right.
  <br>*Después multiplica y divide de izquierda a derecha.*
- Last, add and subtract from left to right.
  <br>*Al final, suma y resta de izquierda a derecha.*

**Evaluate an algebraic expression for given values** (`found-evaluate-expression`)

- To evaluate, put the number in place of the letter.
  <br>*Para evaluar, pon el número en lugar de la letra.*
- Write the number in parentheses, most of all when it is negative.
  <br>*Escribe el número entre paréntesis, sobre todo si es negativo.*
- Then use the order of operations to find the value.
  <br>*Luego usa el orden de las operaciones para hallar el valor.*

**Translate a verbal phrase into an algebraic expression** (`found-write-expression`)

- Give the unknown number a letter, like `n`.
  <br>*Dale una letra al número desconocido, como `n`.*
- Turn each phrase into an operation, like twice into times two.
  <br>*Convierte cada frase en una operación, como el doble en por dos.*
- In less than, the amount taken away is written last.
  <br>*En menos que, la cantidad que se quita va al final.*

**Read a term: 3x means 3 copies of x** (`found-term-meaning`)

- A term like `3a` means three copies of `a`.
  <br>*Un término como `3a` significa tres copias de `a`.*
- So `3a` is `a + a + a`, not `3 + a`.
  <br>*Así que `3a` es `a + a + a`, no `3 + a`.*
- The number in front, the coefficient, counts the copies.
  <br>*El número de adelante, el coeficiente, cuenta las copias.*

**Combine like terms in a linear expression** (`found-combine-like-terms`)

- Like terms have the same letter with the same power.
  <br>*Los términos semejantes tienen la misma letra con la misma potencia.*
- Add their numbers in front and keep the letter part.
  <br>*Suma los números de adelante y deja igual la parte de letras.*
- Each term keeps its sign when you move it around.
  <br>*Cada término lleva su signo cuando lo cambias de lugar.*

**Distribute a positive number over a sum or difference** (`found-distribute`)

- The number outside the parentheses multiplies every term inside.
  <br>*El número de afuera multiplica a cada término de adentro.*
- Multiply it by the first term, then by the second.
  <br>*Multiplícalo por el primer término y luego por el segundo.*
- This works because you have that many copies of the whole group.
  <br>*Funciona porque tienes esa cantidad de copias del grupo entero.*

**Distribute a negative number over a sum or difference** (`found-distribute-negative`)

- A negative outside the parentheses multiplies every term inside.
  <br>*Un negativo afuera de los paréntesis multiplica cada término de adentro.*
- Each sign inside flips: plus becomes minus, minus becomes plus.
  <br>*Cada signo de adentro cambia: más pasa a menos, menos a más.*
- A minus sign alone in front works like times negative one.
  <br>*Un signo menos solo, adelante, funciona como por menos uno.*

**Solve a one-step linear equation** (`found-one-step-equation`)

- An equation is like a balance: both sides are equal.
  <br>*Una ecuación es como una balanza: los dos lados son iguales.*
- Undo what is done to `x` with the opposite operation.
  <br>*Deshaz lo que le hacen a `x` con la operación opuesta.*
- Do the same thing to both sides to keep it balanced.
  <br>*Haz lo mismo en los dos lados para mantener el equilibrio.*

**Find a unit rate from a ratio or a table** (`found-unit-rate`)

- A unit rate tells the amount for just one unit.
  <br>*Una tasa unitaria dice la cantidad para una sola unidad.*
- Divide the total by the number of units.
  <br>*Divide el total entre el número de unidades.*
- For price per pound, divide the cost by the pounds.
  <br>*Para el precio por libra, divide el costo entre las libras.*

**Find a percent of a number or the whole from a part** (`found-percent-of`)

- Percent means out of one hundred.
  <br>*Por ciento quiere decir de cada cien.*
- Write the percent as a decimal: divide it by one hundred.
  <br>*Escribe el porcentaje como decimal: divídelo entre cien.*
- Then multiply the decimal by the whole to find the part.
  <br>*Luego multiplica el decimal por el total para hallar la parte.*

**Apply a percent increase or decrease with a multiplier** (`found-percent-change`)

- A percent increase adds a part of the amount on top.
  <br>*Un aumento en porcentaje suma una parte de la cantidad.*
- Multiply by one plus the percent as a decimal to grow it.
  <br>*Para aumentar, multiplica por uno más el porcentaje en decimal.*
- For a decrease, multiply by one minus the percent instead.
  <br>*Para una disminución, multiplica por uno menos el porcentaje.*

## Number and quantity (7 of 7)

**Convert units using conversion factors** (`num-unit-conversion`)

- A conversion factor is a fraction that equals one.
  <br>*Un factor de conversión es una fracción que vale uno.*
- Its top and bottom are the same amount in different units.
  <br>*Su numerador y su denominador son la misma cantidad en unidades distintas.*
- Multiplying by one changes the units but not the amount.
  <br>*Multiplicar por uno cambia las unidades, pero no la cantidad.*

**Choose a sensible level of accuracy when reporting an answer** (`num-accuracy`)

- Round your answer to a place that fits the situation.
  <br>*Redondea tu respuesta a un lugar que tenga sentido.*
- Money usually goes to the nearest cent.
  <br>*El dinero casi siempre va al centavo más cercano.*
- Look at the next digit: five or more rounds up.
  <br>*Mira el dígito que sigue: cinco o más redondea hacia arriba.*

**Simplify the square root of a whole number** (`num-simplify-sqrt`)

- Look for a perfect square factor inside the root.
  <br>*Busca un factor que sea cuadrado perfecto dentro de la raíz.*
- Split the root into two roots, one for each factor.
  <br>*Separa la raíz en dos raíces, una para cada factor.*
- The perfect square's root comes out front as a whole number.
  <br>*La raíz del cuadrado perfecto sale adelante como número entero.*

**Add and subtract square roots** (`num-add-sub-radicals`)

- Roots with the same number inside are like terms.
  <br>*Las raíces con el mismo número adentro son términos semejantes.*
- Add or subtract the numbers in front, and keep the root.
  <br>*Suma o resta los números de adelante y deja igual la raíz.*
- Simplify each root first to see if they match.
  <br>*Simplifica cada raíz primero para ver si coinciden.*

**Multiply and divide square roots** (`num-mult-div-radicals`)

- To multiply or divide roots, work with the numbers inside.
  <br>*Para multiplicar o dividir raíces, opera con los números de adentro.*
- Numbers in front of the roots go together on their own.
  <br>*Los números de adelante de las raíces se operan aparte.*
- Then simplify the root that you get.
  <br>*Luego simplifica la raíz que te queda.*

**Rationalize a denominator of the form a/√b** (`num-rationalize`)

- Rationalizing means clearing the root out of the denominator.
  <br>*Racionalizar es sacar la raíz del denominador.*
- Multiply the top and bottom by that same root.
  <br>*Multiplica arriba y abajo por esa misma raíz.*
- This is multiplying by one, so the value stays the same.
  <br>*Es multiplicar por uno, así que el valor no cambia.*

**Classify a sum or product of rational and irrational numbers** (`num-classify-sum-product`)

- Rational plus rational is rational, but rational plus irrational is irrational.
  <br>*Racional más racional es racional, pero racional más irracional es irracional.*
- Rational times rational is rational, and rational times irrational is irrational.
  <br>*Racional por racional es racional, y racional por irracional es irracional.*
- But zero times an irrational number is zero, which is rational.
  <br>*Pero cero por un número irracional es cero, que es racional.*

## Expressions and polynomials (16 of 16)

**Write a polynomial in standard form and name its parts** (`expr-poly-standard-form`)

- Standard form lists terms from the highest power to the lowest.
  <br>*La forma estándar va de la potencia mayor a la menor.*
- The degree is the highest power of the variable.
  <br>*El grado es la potencia más alta de la variable.*
- The leading coefficient is the number in front of that term.
  <br>*El coeficiente principal es el número delante de ese término.*

**Interpret the parts of an expression in a real-world context** (`expr-interpret-context`)

- Each number in an expression stands for something in the story.
  <br>*Cada número de la expresión representa algo de la historia.*
- A number times the variable is a rate, like per hour.
  <br>*Un número por la variable es una tasa, como por hora.*
- A number added alone is a one-time amount, like a fee.
  <br>*Un número sumado solo es una cantidad única, como una cuota.*

**Add and subtract polynomials** (`expr-add-sub-poly`)

- To add polynomials, combine the like terms.
  <br>*Para sumar polinomios, combina los términos semejantes.*
- To subtract, change the sign of every term in the second one.
  <br>*Para restar, cambia el signo de cada término del segundo.*
- Then combine like terms, just like adding.
  <br>*Luego combina los términos semejantes, igual que al sumar.*

**Multiply monomials using the product rule** (`expr-mult-monomials`)

- Multiply the numbers in front first.
  <br>*Primero multiplica los números de adelante.*
- Then add the exponents of the same letter.
  <br>*Luego suma los exponentes de la misma letra.*
- This works because `x² · x³` means `x · x · x · x · x`.
  <br>*Funciona porque `x² · x³` es `x · x · x · x · x`.*

**Raise a monomial to a power** (`expr-power-monomial`)

- A power outside parentheses applies to every factor inside.
  <br>*Una potencia afuera del paréntesis se aplica a cada factor de adentro.*
- Raise the number to the power, and multiply the exponents.
  <br>*Eleva el número a la potencia y multiplica los exponentes.*
- A negative number to an even power turns positive.
  <br>*Un número negativo a una potencia par se vuelve positivo.*

**Divide monomials and use the zero exponent** (`expr-divide-monomials`)

- Divide the numbers in front first.
  <br>*Primero divide los números de adelante.*
- Then subtract the exponents of the same letter.
  <br>*Luego resta los exponentes de la misma letra.*
- Any nonzero number to the zero power equals one.
  <br>*Cualquier número distinto de cero elevado a cero vale uno.*

**Multiply a polynomial by a monomial** (`expr-mono-times-poly`)

- Multiply the outside term by every term inside the parentheses.
  <br>*Multiplica el término de afuera por cada término de adentro.*
- Multiply the numbers, then add the exponents on `x`.
  <br>*Multiplica los números y luego suma los exponentes de `x`.*
- Keep the sign of each product.
  <br>*Cuida el signo de cada producto.*

**Multiply two binomials** (`expr-binomial-product`)

- Each term in the first binomial multiplies each term in the second.
  <br>*Cada término del primer binomio multiplica a cada término del segundo.*
- That gives four products in all.
  <br>*Eso da cuatro productos en total.*
- Then combine the like terms, usually the two in the middle.
  <br>*Luego combina los términos semejantes, casi siempre los dos del medio.*

**Square a binomial** (`expr-square-binomial`)

- Squaring means multiplying the binomial by itself.
  <br>*Elevar al cuadrado es multiplicar el binomio por sí mismo.*
- Write it twice, like `(x + a)(x + a)`, then multiply.
  <br>*Escríbelo dos veces, como `(x + a)(x + a)`, y multiplica.*
- Keep the middle term: squaring is more than squaring each part.
  <br>*No olvides el término del medio: no basta elevar cada parte.*

**Multiply a binomial by a trinomial** (`expr-poly-product`)

- Each term of the binomial multiplies all three terms of the trinomial.
  <br>*Cada término del binomio multiplica los tres términos del trinomio.*
- That makes six products before you combine.
  <br>*Eso da seis productos antes de combinar.*
- Line up like terms, then add them carefully.
  <br>*Alinea los términos semejantes y luego súmalos con cuidado.*

**Factor out the greatest common factor** (`expr-factor-gcf`)

- Factoring is distributing backwards.
  <br>*Factorizar es distribuir al revés.*
- Find the biggest number and power of `x` in every term.
  <br>*Halla el mayor número y potencia de `x` en cada término.*
- Pull it out front, then multiply back to check.
  <br>*Sácalo adelante y luego multiplica para comprobar.*

**Factor a trinomial x² + bx + c** (`expr-factor-trinomial`)

- Look for two numbers that multiply to the last number.
  <br>*Busca dos números que multiplicados den el último número.*
- The same two numbers must add to the middle number.
  <br>*Esos mismos dos números deben sumar el número del medio.*
- Each number goes with `x` in its own parentheses.
  <br>*Cada número va con `x` en su propio paréntesis.*

**Factor a difference of two squares** (`expr-factor-dos`)

- A difference of squares is one square minus another square.
  <br>*Una diferencia de cuadrados es un cuadrado menos otro cuadrado.*
- It factors as the sum times the difference of the square roots.
  <br>*Se factoriza como la suma por la diferencia de las raíces.*
- Both terms must be perfect squares, with a minus sign between them.
  <br>*Ambos términos deben ser cuadrados perfectos, con un signo menos en medio.*

**Factor completely: take out the GCF, then factor what is left** (`expr-factor-completely`)

- First pull out the greatest common factor.
  <br>*Primero saca el máximo factor común.*
- Then check if what is left factors again.
  <br>*Luego mira si lo que queda se factoriza otra vez.*
- Keep going until no part can be factored further.
  <br>*Sigue hasta que ninguna parte se pueda factorizar más.*

**Factor by treating x² (or another expression) as one quantity** (`expr-factor-structure`)

- Look for a pattern you know hiding inside.
  <br>*Busca un patrón que ya conoces escondido adentro.*
- Think of `x²` as one block, like a new letter.
  <br>*Piensa en `x²` como un solo bloque, como una letra nueva.*
- Factor it the usual way, then write `x²` back in.
  <br>*Factoriza como siempre y luego vuelve a escribir `x²`.*

**Rewrite an exponential expression using exponent rules** (`expr-exp-rewrite`)

- When bases match and you multiply, add the exponents.
  <br>*Si las bases son iguales y multiplicas, suma los exponentes.*
- A power of a power multiplies the exponents.
  <br>*Una potencia de una potencia multiplica los exponentes.*
- `a^(x + 3)` means `a^x` times `a^3`, not plus.
  <br>*`a^(x + 3)` es `a^x` por `a^3`, no más.*

## Linear equations and inequalities (0 of 15)

**Solve a two-step linear equation** (`lin-two-step`)

- No lines yet.

**Solve a linear equation that needs like terms combined first** (`lin-combine-first`)

- No lines yet.

**Solve a linear equation that needs the distributive property** (`lin-distribute`)

- No lines yet.

**Solve a linear equation with variables on both sides** (`lin-vars-both-sides`)

- No lines yet.

**Solve a linear equation with fraction or decimal coefficients** (`lin-fractions-decimals`)

- No lines yet.

**Recognize a linear equation with no solution or infinitely many solutions** (`lin-special-cases`)

- No lines yet.

**Justify each step of solving an equation with a property** (`lin-justify-steps`)

- No lines yet.

**Write a one-variable linear equation for a real-world situation** (`lin-create-equation`)

- No lines yet.

**Solve a two-step linear inequality** (`lin-ineq-two-step`)

- No lines yet.

**Solve a linear inequality that requires reversing the sign** (`lin-ineq-flip`)

- No lines yet.

**Write a one-variable linear inequality for a real-world situation** (`lin-ineq-create`)

- No lines yet.

**Interpret the solution of an equation or inequality in context** (`lin-interpret-solution`)

- No lines yet.

**Rewrite a formula or a two-variable equation to solve for a given variable** (`lin-formula-rearrange`)

- No lines yet.

**Solve a linear equation whose coefficients are letters** (`lin-literal-coef`)

- No lines yet.

**Solve a compound inequality (and / or) [enrichment]** (`lin-ineq-compound`)

- No lines yet.

## Functions (0 of 16)

**Decide whether a relation is a function** (`func-is-function`)

- No lines yet.

**Evaluate a function at a given input from a rule, table, or graph** (`func-evaluate`)

- No lines yet.

**Interpret a function notation statement in context** (`func-interpret-notation`)

- No lines yet.

**State the domain and range from points, a table, or a graph** (`func-domain-range`)

- No lines yet.

**Choose an appropriate domain for a function in context** (`func-domain-context`)

- No lines yet.

**Identify intercepts and where a function is positive or negative** (`func-intercepts-sign`)

- No lines yet.

**Identify where a function increases or decreases and its maximum or minimum** (`func-increase-decrease`)

- No lines yet.

**Sketch or choose a graph that matches a description of a situation** (`func-graph-story`)

- No lines yet.

**Calculate and interpret average rate of change over an interval** (`func-avg-rate`)

- No lines yet.

**Compare properties of two functions shown in different ways** (`func-compare`)

- No lines yet.

**Graph absolute value and square root functions and show key features** (`func-graph-abs-sqrt`)

- No lines yet.

**Evaluate a piecewise function, including a step function** (`func-piecewise`)

- No lines yet.

**Graph a piecewise function, including a step function** (`func-piecewise-graph`)

- No lines yet.

**Describe the effect of f(x) + k on a graph and find k** (`func-transform-vertical`)

- No lines yet.

**Describe the effect of f(x + k) on a graph** (`func-transform-horizontal`)

- No lines yet.

**Describe the effect of k·f(x) on a graph** (`func-transform-stretch`)

- No lines yet.

## Linear functions (0 of 9)

**Find the slope of a line from its graph** (`linf-slope-graph`)

- No lines yet.

**Find the slope (rate of change) from two points or a table** (`linf-slope-points`)

- No lines yet.

**Graph a line from slope-intercept form** (`linf-graph-slope-intercept`)

- No lines yet.

**Recognize zero and undefined slope and graph horizontal and vertical lines** (`linf-horizontal-vertical`)

- No lines yet.

**Check whether an ordered pair is a solution of an equation, an inequality, or a system** (`linf-point-on-line`)

- No lines yet.

**Find the intercepts of a line and use them to graph it** (`linf-graph-intercepts`)

- No lines yet.

**Write the equation of a line from its slope and a point, or from two points** (`linf-write-equation`)

- No lines yet.

**Interpret the slope and y-intercept of a linear function in context** (`linf-interpret`)

- No lines yet.

**Write and use a linear function to model a situation** (`linf-model`)

- No lines yet.

## Systems (0 of 10)

**Solve a system of two linear equations by graphing** (`sys-graph-solve`)

- No lines yet.

**Solve a system of linear equations by substitution** (`sys-substitution`)

- No lines yet.

**Solve a system of linear equations by elimination** (`sys-elimination`)

- No lines yet.

**Determine whether a linear system has one, no, or infinitely many solutions** (`sys-number-of-solutions`)

- No lines yet.

**Write a system of linear equations for a real-world situation** (`sys-create`)

- No lines yet.

**Write a linear inequality or a system of linear inequalities in two variables for a real-world situation** (`sys-create-ineq`)

- No lines yet.

**Graph a linear inequality in two variables** (`sys-ineq-graph`)

- No lines yet.

**Graph a system of linear inequalities and identify its solution region** (`sys-ineq-system-graph`)

- No lines yet.

**Solve f(x) = g(x) using the intersection of two graphs or a table** (`sys-intersect-solve`)

- No lines yet.

**Solve a linear-quadratic system algebraically** (`sys-linquad-solve`)

- No lines yet.

## Exponential functions (0 of 9)

**Decide whether a table shows a linear or an exponential function** (`exp-linear-or-exp-table`)

- No lines yet.

**Decide whether a situation is linear or exponential from its description** (`exp-linear-or-exp-context`)

- No lines yet.

**Identify the starting amount, growth or decay factor, and percent rate in a(b)^x** (`exp-interpret-params`)

- No lines yet.

**Evaluate an exponential function or model for a given input** (`exp-evaluate`)

- No lines yet.

**Write an exponential function from a description** (`exp-write-context`)

- No lines yet.

**Graph an exponential function and identify its key features** (`exp-graph`)

- No lines yet.

**Write an exponential function from a table, a graph, or two points** (`exp-write-points`)

- No lines yet.

**Solve an exponential equation in context using a table or graph** (`exp-solve-table-graph`)

- No lines yet.

**Show that exponential growth eventually exceeds linear and quadratic growth** (`exp-compare-growth`)

- No lines yet.

## Sequences (0 of 6)

**Read subscript notation and identify an arithmetic or geometric sequence** (`seq-identify-type`)

- No lines yet.

**Find a term of an arithmetic sequence from its explicit formula** (`seq-arith-term`)

- No lines yet.

**Write an explicit formula for an arithmetic sequence** (`seq-arith-write`)

- No lines yet.

**Find the term number of a given value in an arithmetic sequence** (`seq-arith-find-n`)

- No lines yet.

**Find a term of a geometric sequence from its explicit formula** (`seq-geom-term`)

- No lines yet.

**Write an explicit formula for a geometric sequence** (`seq-geom-write`)

- No lines yet.

## Quadratics (0 of 18)

**Solve a factored quadratic equation using the zero product property** (`quad-zero-product`)

- No lines yet.

**Solve x² + bx + c = 0 by factoring** (`quad-factor-solve`)

- No lines yet.

**Solve a quadratic by factoring after moving all terms to one side** (`quad-factor-rearrange`)

- No lines yet.

**Solve a quadratic by factoring out a common factor first** (`quad-factor-gcf`)

- No lines yet.

**Factor and solve ax² + bx + c = 0 when a is not 1 and there is no common factor [enrichment]** (`quad-factor-a-not-1`)

- No lines yet.

**Connect zeros, factors, and x-intercepts of a quadratic function** (`quad-zeros-factors`)

- No lines yet.

**Solve x² = k by taking square roots (±)** (`quad-sqrt-solve`)

- No lines yet.

**Solve (x − p)² = q by taking square roots** (`quad-sqrt-binomial`)

- No lines yet.

**Solve a quadratic equation by completing the square** (`quad-complete-square`)

- No lines yet.

**Identify a, b, and c and solve with the quadratic formula when the answers are rational** (`quad-formula-rational`)

- No lines yet.

**Solve with the quadratic formula when the answers are irrational** (`quad-formula-irrational`)

- No lines yet.

**Use the discriminant to find the number of real solutions** (`quad-discriminant`)

- No lines yet.

**Find the axis of symmetry and the vertex from standard form** (`quad-axis-vertex`)

- No lines yet.

**Read the vertex and whether it is a maximum or minimum from vertex form** (`quad-vertex-form-read`)

- No lines yet.

**Rewrite a quadratic function in vertex form by completing the square** (`quad-vertex-form-convert`)

- No lines yet.

**Graph a quadratic function and label its key features** (`quad-graph-features`)

- No lines yet.

**Interpret the vertex, zeros and y-intercept of a quadratic model in context** (`quad-interpret-context`)

- No lines yet.

**Write a quadratic equation or function for a real-world situation** (`quad-create-equation`)

- No lines yet.

## Statistics (0 of 14)

**Make and read a dot plot or histogram** (`stat-dot-plot-histogram`)

- No lines yet.

**Find the mean and median of a data set** (`stat-mean-median`)

- No lines yet.

**Find the five-number summary and interquartile range** (`stat-five-number-iqr`)

- No lines yet.

**Make and read a box plot** (`stat-box-plot`)

- No lines yet.

**Find and interpret sample standard deviation with technology** (`stat-std-dev`)

- No lines yet.

**Choose center and spread based on shape and outliers** (`stat-shape-center`)

- No lines yet.

**Compare two data distributions in context** (`stat-compare-distributions`)

- No lines yet.

**Complete a two-way table and find joint and marginal relative frequencies** (`stat-two-way-table`)

- No lines yet.

**Find conditional relative frequencies and identify an association** (`stat-conditional-association`)

- No lines yet.

**Make a scatter plot and describe the association** (`stat-scatter-association`)

- No lines yet.

**Find a linear regression line with technology and use it to predict** (`stat-regression-line`)

- No lines yet.

**Interpret the slope and intercept of a linear model in context** (`stat-interpret-slope-intercept`)

- No lines yet.

**Find and interpret the correlation coefficient** (`stat-correlation-r`)

- No lines yet.

**Distinguish correlation from causation** (`stat-correlation-causation`)

- No lines yet.
