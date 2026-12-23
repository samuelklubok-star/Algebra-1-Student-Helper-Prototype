# The Learn lines, for a teacher to skim

Written by `node scripts/learn-review.js` from `data/learn.json` (ideas step 8); `npm test` fails while it is out of
date. In "Today's session", the Learn step shows a skill's 2 or 3 lines above its worked example, and nowhere else.
Each English line is followed by its Spanish line. Math is in `code`. `test/learn.js` holds every line to at most 12
words, no word like "wrong", math the engine reads (the same in both languages) and the leak guard against every
practice problem of the skill; a person still reads them for sense, tone and the Spanish, and checks that each
"word you can tap" opens a card that means what the line means (the page dots each word once in the list).

141 of 141 skills have their lines.

## Foundations (grades 6-8) (21 of 21)

**Add and subtract integers** (`found-integer-add-sub`)

- Adding a positive number moves right on the number line.
  <br>*En la recta numérica, sumar un positivo te mueve a la derecha.*
- Adding a negative number moves left.
  <br>*Sumar un negativo te mueve a la izquierda.*
- Subtracting a number is the same as adding its opposite.
  <br>*Restar un número es lo mismo que sumar su opuesto.*

**Multiply and divide integers** (`found-integer-mult-div`)

- First multiply or divide the numbers without their signs.
  <br>*Primero multiplica o divide los números sin sus signos.*
- Two signs that match give a positive answer.
  <br>*Dos signos iguales dan una respuesta positiva.*
- Two different signs give a negative answer.
  <br>*Dos signos distintos dan una respuesta negativa.*
- Words you can tap: signs. <br>*signos.*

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

- The greatest common factor is the biggest factor two numbers share.
  <br>*El máximo factor común es el mayor factor que comparten dos números.*
- Divide the top and bottom by it to simplify a fraction.
  <br>*Divide arriba y abajo entre él para simplificar una fracción.*
- Words you can tap: factor, simplify. <br>*factor, simplificar.*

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
- Words you can tap: Simplify, factor. <br>*Simplifica, factor.*

**Evaluate whole-number powers, including negative bases** (`found-powers`)

- A power is a short way to write repeated multiplying.
  <br>*Una potencia es una forma corta de escribir una multiplicación repetida.*
- The exponent says how many times to use the base.
  <br>*El exponente dice cuántas veces se usa la base.*
- `(−3)²` and `−3²` are not the same.
  <br>*`(−3)²` y `−3²` no son iguales.*
- Words you can tap: power. <br>*potencia.*

**Find square roots of perfect squares** (`found-perfect-square-roots`)

- A square root undoes squaring a number.
  <br>*La raíz cuadrada deshace elevar un número al cuadrado.*
- Ask which number times itself makes the number inside.
  <br>*Pregunta qué número por sí mismo da el número de adentro.*
- A perfect square has a whole number as its square root.
  <br>*Un cuadrado perfecto tiene un número entero como raíz cuadrada.*
- Words you can tap: square root. <br>*raíz cuadrada.*

**Classify a number as rational or irrational** (`found-classify-rational`)

- Rational numbers are fractions of integers, but irrational numbers are not.
  <br>*Los racionales son fracciones de enteros, pero los irracionales no.*
- Decimals that end or repeat are rational, and the rest are irrational.
  <br>*Decimales que terminan o se repiten son racionales, y los demás irracionales.*
- Square roots of perfect squares are rational, others are irrational.
  <br>*Las raíces de cuadrados perfectos son racionales, y las demás irracionales.*
- Words you can tap: Rational numbers, irrational numbers, Square roots. <br>*racionales, irracionales.*

**Use the order of operations on a numerical expression** (`found-order-of-operations`)

- Work inside parentheses first, then do powers.
  <br>*Primero resuelve lo que está dentro de los paréntesis, luego las potencias.*
- Next multiply and divide from left to right.
  <br>*Después multiplica y divide de izquierda a derecha.*
- Last, add and subtract from left to right.
  <br>*Al final, suma y resta de izquierda a derecha.*
- Words you can tap: parentheses, powers. <br>*paréntesis, potencias.*

**Evaluate an algebraic expression for given values** (`found-evaluate-expression`)

- To evaluate, put the number in place of the letter.
  <br>*Para evaluar, pon el número en lugar de la letra.*
- Put a negative number in parentheses so its sign stays with it.
  <br>*Pon un número negativo entre paréntesis para no perder su signo.*
- Then use the order of operations to find the value.
  <br>*Luego usa el orden de las operaciones para hallar el valor.*
- Words you can tap: evaluate, parentheses, sign. <br>*evaluar, paréntesis, signo.*

**Translate a verbal phrase into an algebraic expression** (`found-write-expression`)

- Give the unknown number a letter, like `n`.
  <br>*Dale una letra al número desconocido, como `n`.*
- Change words into math: “twice” means times two.
  <br>*Cambia las palabras a operaciones: «el doble» es por dos.*
- With “less than,” write the amount taken away last.
  <br>*Con «menos que», la cantidad que se quita va al final.*

**Read a term: 3x means 3 copies of x** (`found-term-meaning`)

- A term like `3a` means three copies of the letter `a`.
  <br>*Un término como `3a` significa tres copias de la letra `a`.*
- So `3a` is `a + a + a`, not `3 + a`.
  <br>*Así que `3a` es `a + a + a`, no `3 + a`.*
- The number in front, the coefficient, counts the copies.
  <br>*El número de adelante, el coeficiente, cuenta las copias.*
- Words you can tap: term, coefficient. <br>*término, coeficiente.*

**Combine like terms in a linear expression** (`found-combine-like-terms`)

- Like terms have the same letter with the same power.
  <br>*Los términos semejantes tienen la misma letra con la misma potencia.*
- Add their numbers in front and keep the letter part.
  <br>*Suma los números de adelante y deja igual la parte de letras.*
- Each term keeps its sign when you move it around.
  <br>*Cada término lleva su signo cuando lo cambias de lugar.*
- Words you can tap: Like terms, power, term, sign. <br>*términos semejantes, potencia, término, signo.*

**Distribute a positive number over a sum or difference** (`found-distribute`)

- The number outside the parentheses multiplies every term inside.
  <br>*El número de afuera multiplica a cada término de adentro.*
- Multiply it by the first term, then by the second.
  <br>*Multiplícalo por el primer término y luego por el segundo.*
- This works because you have that many copies of the whole group.
  <br>*Funciona porque tienes esa cantidad de copias del grupo entero.*
- Words you can tap: parentheses, term. <br>*término.*

**Distribute a negative number over a sum or difference** (`found-distribute-negative`)

- A negative outside the parentheses multiplies every term inside.
  <br>*Un negativo afuera de los paréntesis multiplica cada término de adentro.*
- Each sign inside flips: plus becomes minus, minus becomes plus.
  <br>*Cada signo de adentro cambia: más pasa a menos, menos a más.*
- A minus sign alone in front works like times negative one.
  <br>*Un signo menos solo, adelante, funciona como por menos uno.*
- Words you can tap: parentheses, term, sign. <br>*paréntesis, término, signo.*

**Solve a one-step linear equation** (`found-one-step-equation`)

- An equation is like a balance: both sides are equal.
  <br>*Una ecuación es como una balanza: los dos lados son iguales.*
- Undo what is done to `x` with the opposite operation.
  <br>*Deshaz lo que le hacen a `x` con la operación opuesta.*
- Do the same thing to both sides to keep it balanced.
  <br>*Haz lo mismo en los dos lados para mantener el equilibrio.*
- Words you can tap: equation. <br>*ecuación.*

**Find a unit rate from a ratio or a table** (`found-unit-rate`)

- A unit rate tells the amount for just one unit.
  <br>*Una tasa unitaria dice la cantidad para una sola unidad.*
- Divide the total by the number of units.
  <br>*Divide el total entre el número de unidades.*
- For price per pound, divide the cost by the pounds.
  <br>*Para el precio por libra, divide el costo entre las libras.*

**Find a percent of a number or the whole from a part** (`found-percent-of`)

- Percent means out of one hundred, so divide by one hundred.
  <br>*Por ciento es de cada cien, así que divide entre cien.*
- Then multiply that decimal by the whole to find the part.
  <br>*Luego multiplica ese decimal por el total para hallar la parte.*

**Apply a percent increase or decrease with a multiplier** (`found-percent-change`)

- A percent increase adds a part of the amount on top.
  <br>*Un aumento en porcentaje suma una parte de la cantidad.*
- Write the percent as a decimal `r`, then multiply by `1 + r`.
  <br>*Escribe el porcentaje como decimal `r` y multiplica por `1 + r`.*
- For a decrease, multiply by `1 − r` instead.
  <br>*Para una disminución, multiplica por `1 − r`.*

## Number and quantity (7 of 7)

**Convert units using conversion factors** (`num-unit-conversion`)

- A conversion factor is a fraction that equals one.
  <br>*Un factor de conversión es una fracción que vale uno.*
- Its top and bottom are the same amount in different units.
  <br>*Su numerador y su denominador son la misma cantidad en unidades distintas.*
- Multiplying by one changes the units but not the amount.
  <br>*Multiplicar por uno cambia las unidades, pero no la cantidad.*
- Words you can tap: factor. <br>*factor.*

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
- Words you can tap: factor. <br>*factor.*

**Add and subtract square roots** (`num-add-sub-radicals`)

- Roots with the same number inside are like terms.
  <br>*Las raíces con el mismo número adentro son términos semejantes.*
- Add or subtract the numbers in front, and keep the root.
  <br>*Suma o resta los números de adelante y deja igual la raíz.*
- Simplify each root first to see if they match.
  <br>*Simplifica cada raíz primero para ver si coinciden.*
- Words you can tap: like terms, Simplify. <br>*términos semejantes, Simplifica.*

**Multiply and divide square roots** (`num-mult-div-radicals`)

- To multiply or divide roots, work with the numbers inside.
  <br>*Para multiplicar o dividir raíces, opera con los números de adentro.*
- Do the same with the numbers in front of the roots.
  <br>*Haz lo mismo con los números de adelante de las raíces.*
- Then simplify the root that you get.
  <br>*Luego simplifica la raíz que te queda.*
- Words you can tap: simplify. <br>*simplifica.*

**Rationalize a denominator of the form a/√b** (`num-rationalize`)

- Rationalizing means clearing the root out of the denominator.
  <br>*Racionalizar es sacar la raíz del denominador.*
- Multiply the top and bottom by that same root.
  <br>*Multiplica arriba y abajo por esa misma raíz.*
- This is multiplying by one, so the value stays the same.
  <br>*Es multiplicar por uno, así que el valor no cambia.*

**Classify a sum or product of rational and irrational numbers** (`num-classify-sum-product`)

- Two rationals add to a rational, but rational plus irrational is irrational.
  <br>*Dos racionales suman un racional, pero racional más irracional es irracional.*
- Two rationals multiply to a rational, but rational times irrational is irrational.
  <br>*Dos racionales multiplicados dan un racional, pero racional por irracional es irracional.*
- But zero times an irrational number is zero, which is rational.
  <br>*Pero cero por un número irracional es cero, que es racional.*
- Words you can tap: rational, irrational. <br>*racionales, irracional.*

## Expressions and polynomials (16 of 16)

**Write a polynomial in standard form and name its parts** (`expr-poly-standard-form`)

- Standard form lists terms from the highest power to the lowest.
  <br>*La forma estándar va de la potencia mayor a la menor.*
- The degree is the highest power of the variable.
  <br>*El grado es la potencia más alta de la variable.*
- The leading coefficient is the number in front of that term.
  <br>*El coeficiente principal es el número delante de ese término.*
- Words you can tap: terms, power, variable, coefficient. <br>*potencia, variable, coeficiente, término.*

**Interpret the parts of an expression in a real-world context** (`expr-interpret-context`)

- Each number in an expression stands for something in the story.
  <br>*Cada número de la expresión representa algo de la historia.*
- A number times the variable is a rate, like per hour.
  <br>*Un número por la variable es una tasa, como por hora.*
- A number added alone is a one-time amount, like a fee.
  <br>*Un número sumado solo es una cantidad única, como una cuota.*
- Words you can tap: expression, variable. <br>*expresión, variable.*

**Add and subtract polynomials** (`expr-add-sub-poly`)

- To add polynomials, combine the like terms.
  <br>*Para sumar polinomios, combina los términos semejantes.*
- To subtract, change the sign of every term in the second one.
  <br>*Para restar, cambia el signo de cada término del segundo.*
- Then combine like terms, just like adding.
  <br>*Luego combina los términos semejantes, igual que al sumar.*
- Words you can tap: like terms, sign, term. <br>*términos semejantes, término.*

**Multiply monomials using the product rule** (`expr-mult-monomials`)

- Multiply the numbers in front first.
  <br>*Primero multiplica los números de adelante.*
- Then add the exponents of the same letter.
  <br>*Luego suma los exponentes de la misma letra.*
- This works because `x² · x³` means `x · x · x · x · x`.
  <br>*Funciona porque `x² · x³` es `x · x · x · x · x`.*
- Words you can tap: exponents. <br>*exponentes.*

**Raise a monomial to a power** (`expr-power-monomial`)

- A power outside parentheses applies to every factor inside.
  <br>*Una potencia afuera del paréntesis se aplica a cada factor de adentro.*
- Raise the number to the power, and multiply the exponents.
  <br>*Eleva el número a la potencia y multiplica los exponentes.*
- A negative number to an even power turns positive.
  <br>*Un número negativo a una potencia par se vuelve positivo.*
- Words you can tap: power, parentheses. <br>*potencia, paréntesis.*

**Divide monomials and use the zero exponent** (`expr-divide-monomials`)

- Divide the numbers in front first.
  <br>*Primero divide los números de adelante.*
- Then subtract the exponents of the same letter.
  <br>*Luego resta los exponentes de la misma letra.*
- Any nonzero number to the zero power equals one.
  <br>*Cualquier número distinto de cero elevado a cero vale uno.*
- Words you can tap: exponents. <br>*exponentes.*

**Multiply a polynomial by a monomial** (`expr-mono-times-poly`)

- Multiply the outside term by every term inside the parentheses.
  <br>*Multiplica el término de afuera por cada término de adentro.*
- Multiply the numbers, then add the exponents on `x`.
  <br>*Multiplica los números y luego suma los exponentes de `x`.*
- Keep the sign of each product.
  <br>*Cuida el signo de cada producto.*
- Words you can tap: term, parentheses, exponents, sign, product. <br>*término, exponentes, producto.*

**Multiply two binomials** (`expr-binomial-product`)

- Each term in the first binomial multiplies each term in the second.
  <br>*Cada término del primer binomio multiplica a cada término del segundo.*
- That gives four products in all.
  <br>*Eso da cuatro productos en total.*
- Then combine the like terms, usually the two in the middle.
  <br>*Luego combina los términos semejantes, casi siempre los dos del medio.*
- Words you can tap: term, products, like terms. <br>*término, productos, términos semejantes.*

**Square a binomial** (`expr-square-binomial`)

- Squaring means multiplying the binomial by itself.
  <br>*Elevar al cuadrado es multiplicar el binomio por sí mismo.*
- Write it twice, like `(x + a)(x + a)`, then multiply.
  <br>*Escríbelo dos veces, como `(x + a)(x + a)`, y multiplica.*
- Keep the middle term: do not just square each part.
  <br>*No olvides el término del medio: no basta elevar cada parte.*
- Words you can tap: term. <br>*término.*

**Multiply a binomial by a trinomial** (`expr-poly-product`)

- Each term of the binomial multiplies all three terms of the trinomial.
  <br>*Cada término del binomio multiplica los tres términos del trinomio.*
- That makes six products before you combine.
  <br>*Eso da seis productos antes de combinar.*
- Line up like terms, then add them carefully.
  <br>*Alinea los términos semejantes y luego súmalos con cuidado.*
- Words you can tap: term, products, like terms. <br>*término, productos, términos semejantes.*

**Factor out the greatest common factor** (`expr-factor-gcf`)

- Factoring is distributing backwards.
  <br>*Factorizar es distribuir al revés.*
- Find the biggest number and power of `x` in every term.
  <br>*Halla el mayor número y potencia de `x` en cada término.*
- Pull it out front, then multiply back to check.
  <br>*Sácalo adelante y luego multiplica para comprobar.*
- Words you can tap: Factoring, distributing, power, term. <br>*Factorizar, distribuir, potencia, término.*

**Factor a trinomial x² + bx + c** (`expr-factor-trinomial`)

- Look for two numbers that multiply to the last number.
  <br>*Busca dos números que multiplicados den el último número.*
- The same two numbers must add to the middle number.
  <br>*Esos mismos dos números deben sumar el número del medio.*
- Each number goes with `x` in its own parentheses.
  <br>*Cada número va con `x` en su propio paréntesis.*
- Words you can tap: parentheses. <br>*paréntesis.*

**Factor a difference of two squares** (`expr-factor-dos`)

- A difference of squares is one square minus another square.
  <br>*Una diferencia de cuadrados es un cuadrado menos otro cuadrado.*
- It factors as the sum times the difference of the square roots.
  <br>*Se factoriza como la suma por la diferencia de las raíces.*
- Both terms must be perfect squares, with a minus sign between them.
  <br>*Ambos términos deben ser cuadrados perfectos, con un signo menos en medio.*
- Words you can tap: difference, factors, sum, terms, sign. <br>*diferencia, factoriza, suma, términos, signo.*

**Factor completely: take out the GCF, then factor what is left** (`expr-factor-completely`)

- First pull out the greatest common factor.
  <br>*Primero saca el máximo factor común.*
- Then check if what is left factors again.
  <br>*Luego mira si lo que queda se factoriza otra vez.*
- Keep going until no part can be factored further.
  <br>*Sigue hasta que ninguna parte se pueda factorizar más.*
- Words you can tap: factor. <br>*factor.*

**Factor by treating x² (or another expression) as one quantity** (`expr-factor-structure`)

- Look for a pattern you know hiding inside.
  <br>*Busca un patrón que ya conoces escondido adentro.*
- Think of `x²` as one block, like a new letter.
  <br>*Piensa en `x²` como un solo bloque, como una letra nueva.*
- Factor it the usual way, then write `x²` back in.
  <br>*Factoriza como siempre y luego vuelve a escribir `x²`.*
- Words you can tap: Factor. <br>*Factoriza.*

**Rewrite an exponential expression using exponent rules** (`expr-exp-rewrite`)

- When bases match and you multiply, add the exponents.
  <br>*Si las bases son iguales y multiplicas, suma los exponentes.*
- A power of a power multiplies the exponents.
  <br>*Una potencia de una potencia multiplica los exponentes.*
- `a^(x + 3)` means `a^x` times `a^3`, not plus.
  <br>*`a^(x + 3)` es `a^x` por `a^3`, no más.*
- Words you can tap: exponents. <br>*exponentes.*

## Linear equations and inequalities (15 of 15)

**Solve a two-step linear equation** (`lin-two-step`)

- A two-step equation does two operations to `x`.
  <br>*Una ecuación de dos pasos le hace dos operaciones a `x`.*
- Undo them in reverse order: first the adding or subtracting.
  <br>*Deshazlas en orden inverso: primero la suma o la resta.*
- Then undo the multiplying or dividing to get `x` alone.
  <br>*Luego deshaz la multiplicación o la división para dejar sola a `x`.*
- Words you can tap: equation. <br>*ecuación, suma.*

**Solve a linear equation that needs like terms combined first** (`lin-combine-first`)

- First put like terms together on each side of the equation.
  <br>*Primero junta los términos semejantes en cada lado de la ecuación.*
- Each term takes the sign in front of it.
  <br>*Cada término lleva el signo que tiene delante.*
- Then solve the shorter equation, one step at a time.
  <br>*Luego resuelve la ecuación más corta, paso a paso.*
- Words you can tap: like terms, equation, term, solve. <br>*términos semejantes, ecuación, término, signo, resuelve.*

**Solve a linear equation that needs the distributive property** (`lin-distribute`)

- First multiply the number outside by each term in the parentheses.
  <br>*Primero multiplica el número de afuera por cada término del paréntesis.*
- Watch the signs, most of all with a negative outside.
  <br>*Cuida los signos, sobre todo con un negativo afuera.*
- Then combine like terms and solve as usual.
  <br>*Luego combina los términos semejantes y resuelve como siempre.*
- Words you can tap: term, parentheses, signs, like terms, solve. <br>*término, paréntesis, signos, términos semejantes, resuelve.*

**Solve a linear equation with variables on both sides** (`lin-vars-both-sides`)

- When `x` is on both sides, gather its terms on one side.
  <br>*Si `x` está en ambos lados, junta sus términos en un lado.*
- Add or subtract the same `x` term on both sides.
  <br>*Suma o resta el mismo término con `x` en los dos lados.*
- What is left is a two-step equation.
  <br>*Lo que queda es una ecuación de dos pasos.*
- Words you can tap: terms, equation. <br>*términos, ecuación.*

**Solve a linear equation with fraction or decimal coefficients** (`lin-fractions-decimals`)

- To clear fractions, multiply every term by the common denominator.
  <br>*Para quitar fracciones, multiplica cada término por el denominador común.*
- To clear decimals, multiply every term by ten or one hundred.
  <br>*Para quitar decimales, multiplica cada término por diez o por cien.*
- Then solve the new equation, which has whole numbers.
  <br>*Luego resuelve la nueva ecuación, que tiene números enteros.*
- Words you can tap: term, solve, equation. <br>*término, resuelve, ecuación.*

**Recognize a linear equation with no solution or infinitely many solutions** (`lin-special-cases`)

- Sometimes the `x` terms cancel and only numbers are left.
  <br>*A veces los términos con `x` se cancelan y solo quedan números.*
- Check if what is left, like `3 = 3` or `3 = 7`, is true.
  <br>*Revisa si lo que queda, como `3 = 3` o `3 = 7`, es verdad.*
- That statement tells you how many solutions the equation has.
  <br>*Esa igualdad te dice cuántas soluciones tiene la ecuación.*
- Words you can tap: terms, solutions, equation. <br>*términos, soluciones, ecuación.*

**Justify each step of solving an equation with a property** (`lin-justify-steps`)

- Each step of solving uses a rule called a property.
  <br>*Cada paso al resolver usa una regla llamada propiedad.*
- Adding to both sides uses the addition property of equality.
  <br>*Sumar en ambos lados usa la propiedad aditiva de la igualdad.*
- Multiplying out parentheses uses the distributive property.
  <br>*Multiplicar para quitar paréntesis usa la propiedad distributiva.*
- Words you can tap: solving, parentheses, distributive property. <br>*resolver, paréntesis, propiedad distributiva.*

**Write a one-variable linear equation for a real-world situation** (`lin-create-equation`)

- Let a letter stand for the number you do not know.
  <br>*Usa una letra para el número que no conoces.*
- Turn each phrase of the story into numbers and operations.
  <br>*Convierte cada frase de la historia en números y operaciones.*
- A rate goes with the letter, and a one-time amount stands alone.
  <br>*Una tasa va con la letra, y una cantidad única va sola.*

**Solve a two-step linear inequality** (`lin-ineq-two-step`)

- Solve an inequality with the same steps as an equation.
  <br>*Resuelve una desigualdad con los mismos pasos que una ecuación.*
- Adding, subtracting, or dividing by a positive keeps the sign the same.
  <br>*Sumar, restar o dividir entre un positivo no cambia el signo.*
- The answer is not one number but a whole set of numbers.
  <br>*La respuesta no es un número, sino todo un conjunto de números.*
- Words you can tap: inequality, equation, sign. <br>*desigualdad, ecuación, signo.*

**Solve a linear inequality that requires reversing the sign** (`lin-ineq-flip`)

- Multiplying or dividing by a negative number flips the inequality sign.
  <br>*Multiplicar o dividir por un número negativo invierte el signo de desigualdad.*
- For example, `2 < 5`, but `−2 > −5`.
  <br>*Por ejemplo, `2 < 5`, pero `−2 > −5`.*
- Adding or subtracting a number does not flip the sign.
  <br>*Sumar o restar un número no invierte el signo.*
- Words you can tap: inequality, sign. <br>*desigualdad, signo.*

**Write a one-variable linear inequality for a real-world situation** (`lin-ineq-create`)

- At least means that amount or more.
  <br>*Al menos quiere decir esa cantidad o más.*
- At most and no more than mean that amount or less.
  <br>*Como máximo y no más de quieren decir esa cantidad o menos.*
- Put the total on one side and the limit on the other.
  <br>*Pon el total de un lado y el límite del otro.*

**Interpret the solution of an equation or inequality in context** (`lin-interpret-solution`)

- After you solve, check that the answer fits the story.
  <br>*Después de resolver, revisa que la respuesta tenga sentido en la historia.*
- Some things come only in whole numbers, like tickets or people.
  <br>*Algunas cosas solo vienen en números enteros, como boletos o personas.*
- A time or a length cannot be negative.
  <br>*Un tiempo o una longitud no puede ser negativo.*
- Words you can tap: solve. <br>*resolver.*

**Rewrite a formula or a two-variable equation to solve for a given variable** (`lin-formula-rearrange`)

- To solve for one letter, treat the other letters like numbers.
  <br>*Para despejar una letra, trata las otras letras como números.*
- Undo each operation on that letter, doing the same to both sides.
  <br>*Deshaz cada operación sobre esa letra, igual en los dos lados.*
- When you divide, divide every term on the other side.
  <br>*Al dividir, divide cada término del otro lado.*
- Words you can tap: solve, term. <br>*término.*

**Solve a linear equation whose coefficients are letters** (`lin-literal-coef`)

- Letters like `a` and `b` stand for numbers you do not know.
  <br>*Letras como `a` y `b` son números que no conoces.*
- Solve for `x` with the same steps you use with numbers.
  <br>*Despeja `x` con los mismos pasos que usas con números.*
- If `x` is in two terms, factor it out, then divide.
  <br>*Si `x` está en dos términos, sácala como factor y luego divide.*
- Words you can tap: Solve, terms, factor. <br>*términos, factor.*

**Solve a compound inequality (and / or) [enrichment]** (`lin-ineq-compound`)

- When two inequalities are joined by and, both must be true.
  <br>*Si dos desigualdades se unen con y, las dos deben cumplirse.*
- When they are joined by or, at least one must be true.
  <br>*Si se unen con o, al menos una debe cumplirse.*
- For `1 < x + 2 < 6`, do each step to all three parts.
  <br>*Para `1 < x + 2 < 6`, haz cada paso en las tres partes.*
- Words you can tap: inequalities. <br>*desigualdades.*

## Functions (16 of 16)

**Decide whether a relation is a function** (`func-is-function`)

- Check that each input goes with just one output.
  <br>*Revisa que cada entrada tenga una sola salida.*
- An input that repeats with two different outputs breaks the rule.
  <br>*Una entrada que se repite con dos salidas distintas rompe la regla.*
- On a graph, a vertical line should cross it at most once.
  <br>*En una gráfica, cada recta vertical la corta una vez como máximo.*
- Words you can tap: input, output. <br>*entrada, salida.*

**Evaluate a function at a given input from a rule, table, or graph** (`func-evaluate`)

- The number inside the parentheses of `f` is the input.
  <br>*El número dentro de los paréntesis de `f` es la entrada.*
- Put that number in place of every `x`, using parentheses.
  <br>*Pon ese número en lugar de cada `x`, entre paréntesis.*
- Then use the order of operations to find the output.
  <br>*Luego usa el orden de las operaciones para hallar la salida.*
- Words you can tap: parentheses, input, output. <br>*paréntesis.*

**Interpret a function notation statement in context** (`func-interpret-notation`)

- In function notation, the number in parentheses is the input.
  <br>*En la notación de funciones, el número entre paréntesis es la entrada.*
- The number after the equal sign is the output.
  <br>*El número después del signo igual es la salida.*
- Say both in story words, with units like hours or miles.
  <br>*Dilos con palabras de la historia y sus unidades, como horas.*
- Words you can tap: function, parentheses, output. <br>*funciones, paréntesis.*

**State the domain and range from points, a table, or a graph** (`func-domain-range`)

- The domain is the inputs, the `x` values of the graph.
  <br>*El dominio son las entradas, los valores de `x` de la gráfica.*
- The range is the outputs, the `y` values of the graph.
  <br>*El rango son las salidas, los valores de `y` de la gráfica.*
- Closed dots keep the value and open dots leave it out.
  <br>*Un punto cerrado incluye su valor y uno abierto lo deja fuera.*
- Words you can tap: domain, inputs, range (`range-function`), outputs. <br>*dominio, rango (`range-function`).*

**Choose an appropriate domain for a function in context** (`func-domain-context`)

- The domain is the inputs that make sense in the story.
  <br>*El dominio son las entradas que tienen sentido en la historia.*
- Can the input really be negative, or a fraction?
  <br>*¿De verdad puede la entrada ser negativa, o una fracción?*
- Ask how big the input can get, like seats in a room.
  <br>*Pregúntate qué tan grande puede ser, como los asientos de una sala.*
- Words you can tap: domain, inputs. <br>*dominio.*

**Identify intercepts and where a function is positive or negative** (`func-intercepts-sign`)

- An x-intercept is where the graph meets the x-axis.
  <br>*Un intercepto con el eje x es donde la gráfica lo toca.*
- The y-intercept is where the graph meets the y-axis.
  <br>*El intercepto con el eje y es donde la gráfica lo toca.*
- The function is positive above the x-axis and negative below it.
  <br>*La función es positiva arriba del eje x y negativa debajo.*
- Words you can tap: x-intercept, y-intercept, function. <br>*intercepto con el eje x, intercepto con el eje y, función.*

**Identify where a function increases or decreases and its maximum or minimum** (`func-increase-decrease`)

- Read the graph from left to right, like a sentence.
  <br>*Lee la gráfica de izquierda a derecha, como una oración.*
- It increases where it goes up and decreases where it goes down.
  <br>*Es creciente donde sube y decreciente donde baja.*
- Give the `x` values where that happens, not the `y` values.
  <br>*Da los valores de `x` donde pasa eso, no los de `y`.*

**Sketch or choose a graph that matches a description of a situation** (`func-graph-story`)

- Match each part of the story to a piece of the graph.
  <br>*Relaciona cada parte de la historia con un tramo de la gráfica.*
- A flat piece means the amount is not changing.
  <br>*Un tramo plano quiere decir que la cantidad no cambia.*
- A steeper piece means the amount changes faster.
  <br>*Un tramo más empinado quiere decir que la cantidad cambia más rápido.*

**Calculate and interpret average rate of change over an interval** (`func-avg-rate`)

- Average rate of change tells how fast the output changes.
  <br>*La tasa de cambio promedio dice qué tan rápido cambia la salida.*
- Divide the change in output by the change in input.
  <br>*Divide el cambio en la salida entre el cambio en la entrada.*
- Subtract in the same order on the top and the bottom.
  <br>*Resta en el mismo orden arriba y abajo.*
- Words you can tap: output, input. <br>*salida, entrada.*

**Compare properties of two functions shown in different ways** (`func-compare`)

- Find the same feature for both functions before you compare.
  <br>*Busca la misma característica en las dos funciones antes de comparar.*
- The rate of change is how fast the output grows.
  <br>*La tasa de cambio dice qué tan rápido crece la salida.*
- The y-intercept is the value the function starts at.
  <br>*El intercepto con el eje y es el valor con que empieza.*
- Words you can tap: functions, output, y-intercept. <br>*funciones, intercepto con el eje y.*

**Graph absolute value and square root functions and show key features** (`func-graph-abs-sqrt`)

- Make a table of a few inputs, then plot the points.
  <br>*Haz una tabla con algunas entradas y luego ubica los puntos.*
- The graph of `y = |x|` is a V shape with one corner.
  <br>*La gráfica de `y = |x|` tiene forma de V con una esquina.*
- The graph of `y = √x` starts at an end point and slowly rises.
  <br>*La gráfica de `y = √x` empieza en un punto y sube despacio.*
- Words you can tap: inputs. <br>*ninguna.*

**Evaluate a piecewise function, including a step function** (`func-piecewise`)

- A piecewise function uses different rules for different inputs.
  <br>*Una función por partes usa reglas distintas para entradas distintas.*
- Find the one rule whose condition fits your input, then use it.
  <br>*Busca la regla cuya condición cumple tu entrada y úsala.*
- At an end number, see which rule's sign includes it.
  <br>*En un número del borde, mira qué regla lo incluye.*
- Words you can tap: function, inputs, sign. <br>*función, entradas.*

**Graph a piecewise function, including a step function** (`func-piecewise-graph`)

- Draw each piece only over the inputs its condition allows.
  <br>*Dibuja cada parte solo sobre las entradas que su condición permite.*
- Closed dots keep an end point and open dots leave it out.
  <br>*Un punto cerrado incluye el extremo y uno abierto lo deja fuera.*
- A step function is made of flat pieces, like stairs.
  <br>*Una función escalón está hecha de partes planas, como escalones.*
- Words you can tap: inputs, function. <br>*función.*

**Describe the effect of f(x) + k on a graph and find k** (`func-transform-vertical`)

- Adding `k` outside, like in `f(x) + k`, moves the whole graph.
  <br>*Sumar `k` afuera, como en `f(x) + k`, mueve toda la gráfica.*
- Positive `k` moves it up, and negative `k` moves it down.
  <br>*Un `k` positivo la sube y un `k` negativo la baja.*
- To write `g(x)`, add `k` to the whole rule for `f(x)`.
  <br>*Para escribir `g(x)`, suma `k` a toda la regla de `f(x)`.*

**Describe the effect of f(x + k) on a graph** (`func-transform-horizontal`)

- A number added inside, like in `f(x + k)`, slides the graph sideways.
  <br>*Un número sumado adentro, como en `f(x + k)`, mueve la gráfica de lado.*
- Inside, plus slides it left and minus slides it right.
  <br>*Adentro, sumar la mueve a la izquierda y restar a la derecha.*
- To write the new rule, put `(x + k)` in place of every `x`.
  <br>*Para escribir la nueva regla, pon `(x + k)` en lugar de cada `x`.*

**Describe the effect of k·f(x) on a graph** (`func-transform-stretch`)

- Multiplying the whole function by `k` multiplies every output by `k`.
  <br>*Multiplicar toda la función por `k` multiplica cada salida por `k`.*
- If `k > 1`, it stretches; if `0 < k < 1`, it shrinks.
  <br>*Si `k > 1`, se estira; si `0 < k < 1`, se encoge.*
- A negative `k` also flips the graph over the x-axis.
  <br>*Un `k` negativo además la voltea sobre el eje x.*
- Words you can tap: function, output. <br>*función, salida.*

## Linear functions (9 of 9)

**Find the slope of a line from its graph** (`linf-slope-graph`)

- Pick two points on the line that sit on grid corners.
  <br>*Elige dos puntos de la recta en esquinas de la cuadrícula.*
- Count the rise, up or down, then the run to the right.
  <br>*Cuenta la subida, arriba o abajo, y luego el avance.*
- Slope is rise over run, and a falling line has negative slope.
  <br>*La pendiente es subida entre avance; si la recta baja, es negativa.*
- Words you can tap: Slope. <br>*pendiente.*

**Find the slope (rate of change) from two points or a table** (`linf-slope-points`)

- Slope is the change in `y` divided by the change in `x`.
  <br>*La pendiente es el cambio en `y` entre el cambio en `x`.*
- Subtract the `y` values and the `x` values in the same order.
  <br>*Resta las `y` y las `x` en el mismo orden.*
- In a table, see if `x` jumps by more than one.
  <br>*En una tabla, mira si las `x` saltan más de uno.*
- Words you can tap: Slope. <br>*pendiente.*

**Graph a line from slope-intercept form** (`linf-graph-slope-intercept`)

- In `y = mx + b`, `b` is where the line crosses the y-axis.
  <br>*En `y = mx + b`, `b` es donde la recta cruza el eje y.*
- Plot that point first, then use the slope `m` to find more.
  <br>*Ubica ese punto y luego usa la pendiente `m` para hallar más.*
- Read the slope as rise over run to reach the next point.
  <br>*Lee la pendiente como subida entre avance para llegar al siguiente punto.*
- Words you can tap: slope. <br>*pendiente.*

**Recognize zero and undefined slope and graph horizontal and vertical lines** (`linf-horizontal-vertical`)

- On a horizontal line, every point has the same `y` value.
  <br>*En una recta horizontal, todos los puntos tienen la misma `y`.*
- A vertical line has no run, so its slope is undefined.
  <br>*Una recta vertical no avanza, así que su pendiente no está definida.*
- Lines like `y = 3` are horizontal, and lines like `x = 3` are vertical.
  <br>*Rectas como `y = 3` son horizontales, y como `x = 3` son verticales.*
- Words you can tap: slope. <br>*pendiente.*

**Check whether an ordered pair is a solution of an equation, an inequality, or a system** (`linf-point-on-line`)

- A point is a solution if it makes the statement true.
  <br>*Un punto es solución si hace verdadero el enunciado.*
- Replace `x` and `y` with the point's two numbers, in order.
  <br>*Cambia `x` y `y` por los dos números del punto, en orden.*
- For a system, the point must make every part true.
  <br>*En un sistema, el punto debe cumplir todas las partes.*
- Words you can tap: solution, system. <br>*solución, sistema.*

**Find the intercepts of a line and use them to graph it** (`linf-graph-intercepts`)

- To find the y-intercept, put zero in for `x` and solve.
  <br>*Para el intercepto en y, haz `x` igual a cero y resuelve.*
- To find the x-intercept, put zero in for `y` and solve.
  <br>*Para el intercepto en x, haz `y` igual a cero y resuelve.*
- Plot both points and draw the line through them.
  <br>*Ubica los dos puntos y traza la recta que pasa por ellos.*
- Words you can tap: y-intercept, solve, x-intercept. <br>*intercepto en y, resuelve, intercepto en x.*

**Write the equation of a line from its slope and a point, or from two points** (`linf-write-equation`)

- Start with `y = mx + b` and put in the slope for `m`.
  <br>*Empieza con `y = mx + b` y pon la pendiente en lugar de `m`.*
- Put the point's `x` and `y` in too, then solve for `b`.
  <br>*Pon también la `x` y la `y` del punto, y despeja `b`.*
- With two points, find the slope first.
  <br>*Con dos puntos, primero halla la pendiente.*
- Words you can tap: slope, solve. <br>*pendiente.*

**Interpret the slope and y-intercept of a linear function in context** (`linf-interpret`)

- The slope is the rate, the change for each unit of input.
  <br>*La pendiente es la tasa, el cambio por cada unidad de entrada.*
- The y-intercept is the starting value, when the input is zero.
  <br>*El intercepto en y es el valor inicial, con entrada cero.*
- Use the story's words and units, like dollars per hour.
  <br>*Usa las palabras y unidades de la historia, como dólares por hora.*
- Words you can tap: slope, input, y-intercept. <br>*pendiente, intercepto en y.*

**Write and use a linear function to model a situation** (`linf-model`)

- A linear model has a starting amount and a steady rate.
  <br>*Un modelo lineal tiene una cantidad inicial y una tasa constante.*
- Write it as start plus rate times the input, like `y = b + mx`.
  <br>*Escríbelo como inicio más tasa por la entrada, como `y = b + mx`.*
- Then put in a value or solve to answer the question.
  <br>*Luego sustituye un valor o resuelve para responder la pregunta.*
- Words you can tap: linear, input, solve. <br>*lineal, resuelve.*

## Systems (10 of 10)

**Solve a system of two linear equations by graphing** (`sys-graph-solve`)

- Each equation is a line, and the line shows all its solutions.
  <br>*Cada ecuación es una recta, y la recta muestra todas sus soluciones.*
- The point where the two lines cross works in both equations.
  <br>*El punto donde se cruzan las rectas cumple las dos ecuaciones.*
- Name the point with the `x` value first, then the `y` value.
  <br>*Escribe primero el valor de `x` y luego el de `y`.*
- Words you can tap: equation, solutions. <br>*ecuación, soluciones.*

**Solve a system of linear equations by substitution** (`sys-substitution`)

- Find an equation with one letter alone on one side.
  <br>*Busca una ecuación con una letra sola en un lado.*
- Put what that letter equals into the other equation, in parentheses.
  <br>*Pon lo que vale esa letra en la otra ecuación, entre paréntesis.*
- Solve for the letter that is left, then find the other one.
  <br>*Despeja la letra que queda y luego halla la otra.*
- Words you can tap: equation, parentheses, Solve. <br>*ecuación, paréntesis.*

**Solve a system of linear equations by elimination** (`sys-elimination`)

- Line up the equations so like terms sit in the same column.
  <br>*Alinea las ecuaciones para que los términos semejantes queden en columna.*
- Add or subtract them so one letter cancels out.
  <br>*Súmalas o réstalas para que una letra se cancele.*
- If no letter cancels yet, multiply an equation by a number first.
  <br>*Si ninguna se cancela, primero multiplica una ecuación por un número.*
- Words you can tap: equations, like terms. <br>*ecuaciones, términos semejantes.*

**Determine whether a linear system has one, no, or infinitely many solutions** (`sys-number-of-solutions`)

- Two lines can meet once, never meet, or match all the way.
  <br>*Dos rectas pueden cruzarse una vez, nunca, o coincidir en todo.*
- Compare their slopes and their y-intercepts to tell which one.
  <br>*Compara sus pendientes y sus interceptos en y para saberlo.*
- When solving, if the letters drop out, read what is left.
  <br>*Si al resolver se van las letras, mira lo que queda.*
- Words you can tap: slopes, y-intercepts, solving. <br>*pendientes, resolver.*

**Write a system of linear equations for a real-world situation** (`sys-create`)

- Use one letter for each unknown number in the story.
  <br>*Usa una letra para cada número desconocido de la historia.*
- Each fact in the story gives you one equation.
  <br>*Cada dato de la historia te da una ecuación.*
- Often one equation counts things and the other counts money.
  <br>*A menudo una ecuación cuenta cosas y la otra cuenta dinero.*
- Words you can tap: equation. <br>*ecuación.*

**Write a linear inequality or a system of linear inequalities in two variables for a real-world situation** (`sys-create-ineq`)

- Use a letter for each amount, like `x` and `y`.
  <br>*Usa una letra para cada cantidad, como `x` y `y`.*
- Multiply each price by its amount and add to get the total.
  <br>*Multiplica cada precio por su cantidad y suma para tener el total.*
- Phrases like at most or at least decide the sign.
  <br>*Frases como a lo sumo o al menos deciden el signo.*
- Words you can tap: sign. <br>*signo.*

**Graph a linear inequality in two variables** (`sys-ineq-graph`)

- First graph the boundary line as if it were an equation.
  <br>*Primero grafica la recta del borde como si fuera una ecuación.*
- Dashed means the line is left out, and solid means it counts.
  <br>*Punteada quiere decir que la recta no cuenta, y continua que sí.*
- Try a point like `(0, 0)` to see which side to shade.
  <br>*Usa un punto como `(0, 0)` para ver qué lado sombrear.*
- Words you can tap: equation. <br>*ecuación.*

**Graph a system of linear inequalities and identify its solution region** (`sys-ineq-system-graph`)

- Graph each inequality with its own boundary and shading.
  <br>*Grafica cada desigualdad con su borde y su sombreado.*
- The solution is where the two shaded parts overlap.
  <br>*La solución es donde se superponen las dos zonas sombreadas.*
- A point in that part works in both inequalities.
  <br>*Un punto de esa zona cumple las dos desigualdades.*
- Words you can tap: inequality, solution. <br>*desigualdad, solución.*

**Solve f(x) = g(x) using the intersection of two graphs or a table** (`sys-intersect-solve`)

- Where the graphs of `f` and `g` meet, the outputs match.
  <br>*Donde se cruzan las gráficas de `f` y `g`, las salidas coinciden.*
- The `x` value at that point solves `f(x) = g(x)`.
  <br>*El valor de `x` en ese punto resuelve `f(x) = g(x)`.*
- In a table, look for the input where both outputs match.
  <br>*En una tabla, busca la entrada donde las dos salidas son iguales.*
- Words you can tap: outputs, solves, input. <br>*resuelve, entrada, salidas.*

**Solve a linear-quadratic system algebraically** (`sys-linquad-solve`)

- Set the two expressions for `y` equal to each other.
  <br>*Iguala las dos expresiones de `y`.*
- Get every term on one side, with zero on the other.
  <br>*Pasa todos los términos a un lado, con cero en el otro.*
- Then solve that equation, often by factoring, to find `x`.
  <br>*Luego resuelve esa ecuación, muchas veces factorizando, para hallar `x`.*
- Words you can tap: expressions, term, equation, factoring. <br>*expresiones, términos, ecuación, factorizando.*

## Exponential functions (9 of 9)

**Decide whether a table shows a linear or an exponential function** (`exp-linear-or-exp-table`)

- Find how each output changes from the one before it.
  <br>*Mira cómo cambia cada salida respecto a la salida anterior.*
- Linear adds the same amount, and exponential multiplies by the same number.
  <br>*Lineal suma la misma cantidad, y exponencial multiplica por el mismo número.*
- Check every step, since the change must stay the same.
  <br>*Revisa cada paso, porque el cambio debe ser siempre igual.*
- Words you can tap: output, Linear, exponential. <br>*Lineal, exponencial.*

**Decide whether a situation is linear or exponential from its description** (`exp-linear-or-exp-context`)

- Ask how the amount changes each time in the story.
  <br>*Pregunta cómo cambia la cantidad cada vez en la historia.*
- Adding the same amount is linear, and the same percent is exponential.
  <br>*Sumar la misma cantidad es lineal, y el mismo porcentaje es exponencial.*
- Words like doubles or halves mean you multiply each time.
  <br>*Palabras como se duplica o la mitad indican que multiplicas cada vez.*
- Words you can tap: linear, exponential. <br>*lineal, exponencial.*

**Identify the starting amount, growth or decay factor, and percent rate in a(b)^x** (`exp-interpret-params`)

- In `a(b)^x`, `a` is the starting amount.
  <br>*En `a(b)^x`, `a` es la cantidad inicial.*
- If `b > 1` it grows, and if `b < 1` it shrinks.
  <br>*Si `b > 1` crece, y si `b < 1` disminuye.*
- The rate is the gap between `b` and `1`, as a percent.
  <br>*La tasa es la diferencia entre `b` y `1`, escrita como porcentaje.*
- Words you can tap: none. <br>*diferencia.*

**Evaluate an exponential function or model for a given input** (`exp-evaluate`)

- Put the number in place of the letter in the exponent.
  <br>*Pon el número en lugar de la letra del exponente.*
- Do the power first, then multiply by the number in front.
  <br>*Primero calcula la potencia y luego multiplica por el número de adelante.*
- Round only at the end, if the problem asks.
  <br>*Redondea solo al final, si el problema lo pide.*
- Words you can tap: exponent. <br>*exponente.*

**Write an exponential function from a description** (`exp-write-context`)

- Write it as `y = a(b)^x`, with `a` the starting amount.
  <br>*Escríbela como `y = a(b)^x`, con `a` la cantidad inicial.*
- For `b`, use `1 + r` to grow or `1 − r` to shrink.
  <br>*Para `b`, usa `1 + r` si crece o `1 − r` si disminuye.*
- Write the rate `r` as a decimal before you use it.
  <br>*Escribe la tasa `r` como decimal antes de usarla.*

**Graph an exponential function and identify its key features** (`exp-graph`)

- Make a table using negative inputs, zero, and positive inputs.
  <br>*Haz una tabla con entradas negativas, cero y positivas.*
- The curve crosses the y-axis at the starting amount `a`.
  <br>*La curva corta el eje y en la cantidad inicial `a`.*
- If `b > 1` it rises to the right, and if `b < 1` it falls.
  <br>*Si `b > 1` sube hacia la derecha, y si `b < 1` baja.*
- Words you can tap: inputs. <br>*ninguna.*

**Write an exponential function from a table, a graph, or two points** (`exp-write-points`)

- Divide an output by the one before it to find `b`.
  <br>*Divide una salida entre la salida anterior para hallar `b`.*
- If inputs are two apart, take the square root of that ratio.
  <br>*Con entradas de dos en dos, saca la raíz de esa razón.*
- The output at `x = 0` is the starting amount `a`.
  <br>*La salida en `x = 0` es la cantidad inicial `a`.*
- Words you can tap: output, inputs, square root. <br>*ninguna.*

**Solve an exponential equation in context using a table or graph** (`exp-solve-table-graph`)

- Make a table of outputs for inputs that go up by one.
  <br>*Haz una tabla de salidas con entradas de uno en uno.*
- Find the input where the output first reaches the goal.
  <br>*Busca la entrada donde la salida llega primero a la meta.*
- On a graph, look where the curve reaches the goal.
  <br>*En la gráfica, mira dónde la curva alcanza la meta.*
- Words you can tap: outputs, inputs. <br>*salidas, entradas.*

**Show that exponential growth eventually exceeds linear and quadratic growth** (`exp-compare-growth`)

- Look far out in the table, not only at the first values.
  <br>*Mira lejos en la tabla, no solo los primeros valores.*
- Multiplying grows slowly at first, then faster and faster.
  <br>*Multiplicar crece despacio al principio y luego cada vez más rápido.*
- In time, exponential growth passes linear and quadratic growth.
  <br>*Con el tiempo, lo exponencial supera a lo lineal y lo cuadrático.*
- Words you can tap: exponential, linear. <br>*exponencial, lineal.*

## Sequences (6 of 6)

**Read subscript notation and identify an arithmetic or geometric sequence** (`seq-identify-type`)

- The small number next to `a` tells which term it is.
  <br>*El número pequeño junto a la `a` dice qué término es.*
- Arithmetic sequences add the same number, and geometric ones multiply by it.
  <br>*La aritmética suma el mismo número, y la geométrica multiplica por él.*
- Subtract or divide two terms in a row to find that number.
  <br>*Resta o divide dos términos seguidos para hallar ese número.*
- Words you can tap: term, sequences. <br>*término.*

**Find a term of an arithmetic sequence from its explicit formula** (`seq-arith-term`)

- Use `a + (n − 1)d`, where `a` is the first term.
  <br>*Usa `a + (n − 1)d`, donde `a` es el primer término.*
- `d` is the common difference, the amount added each time.
  <br>*`d` es la diferencia común, lo que se suma cada vez.*
- Multiply by `n − 1`, not `n`, since the first term adds nothing.
  <br>*Multiplica por `n − 1`, no por `n`, porque el primero no suma nada.*
- Words you can tap: term, difference. <br>*término, diferencia.*

**Write an explicit formula for an arithmetic sequence** (`seq-arith-write`)

- Find the first term and the common difference `d`.
  <br>*Halla el primer término y la diferencia común `d`.*
- If the terms go down, `d` is negative.
  <br>*Si los términos bajan, `d` es negativa.*
- Put them into `a + (n − 1)d`, then simplify.
  <br>*Ponlos en `a + (n − 1)d` y luego simplifica.*
- Words you can tap: term, difference, simplify. <br>*término, diferencia, simplifica.*

**Find the term number of a given value in an arithmetic sequence** (`seq-arith-find-n`)

- Set the formula equal to the value you were given.
  <br>*Iguala la fórmula al valor que te dan.*
- Undo the adding, then the multiplying, then solve for `n`.
  <br>*Deshaz la suma, luego la multiplicación, y despeja `n`.*
- `n` tells the term's place, so it is a counting number.
  <br>*`n` dice el lugar del término, así que es un número natural.*
- Words you can tap: solve, term. <br>*suma, término.*

**Find a term of a geometric sequence from its explicit formula** (`seq-geom-term`)

- Use `a(r)^(n − 1)`, where `a` is the first term.
  <br>*Usa `a(r)^(n − 1)`, donde `a` es el primer término.*
- `r` is the common ratio, the number you multiply by each time.
  <br>*`r` es la razón común, el número por el que multiplicas siempre.*
- Do the power first, then multiply by `a`.
  <br>*Primero calcula la potencia y luego multiplica por `a`.*
- Words you can tap: term, power. <br>*término, potencia.*

**Write an explicit formula for a geometric sequence** (`seq-geom-write`)

- Divide a term by the one before to find the ratio `r`.
  <br>*Divide un término entre el anterior para hallar la razón `r`.*
- Write `a(r)^(n − 1)`, with `a` as the first term.
  <br>*Escribe `a(r)^(n − 1)`, con `a` como primer término.*
- The exponent is `n − 1` because the first term is not multiplied yet.
  <br>*El exponente es `n − 1` porque el primer término aún no se multiplica.*
- Words you can tap: term, exponent. <br>*término, exponente.*

## Quadratics (18 of 18)

**Solve a factored quadratic equation using the zero product property** (`quad-zero-product`)

- If `a·b = 0`, then `a = 0` or `b = 0`.
  <br>*Si `a·b = 0`, entonces `a = 0` o `b = 0`.*
- Set each factor equal to zero and solve each one.
  <br>*Iguala cada factor a cero y resuelve cada uno.*
- Keep both answers, one from each factor.
  <br>*Guarda las dos respuestas, una de cada factor.*
- Words you can tap: factor, solve. <br>*factor, resuelve.*

**Solve x² + bx + c = 0 by factoring** (`quad-factor-solve`)

- For `x² + b·x + c`, find two numbers with product `c` and sum `b`.
  <br>*Para `x² + b·x + c`, halla dos números con producto `c` y suma `b`.*
- Use them to write the left side as two factors.
  <br>*Úsalos para escribir el lado izquierdo como dos factores.*
- Set each factor equal to zero and solve.
  <br>*Iguala cada factor a cero y resuelve.*
- Words you can tap: product, sum, factors, solve. <br>*producto, factores, resuelve.*

**Solve a quadratic by factoring after moving all terms to one side** (`quad-factor-rearrange`)

- Move every term to one side so the other side is zero.
  <br>*Primero pasa todo a un lado, para que el otro sea cero.*
- Never divide both sides by `x`, or you lose an answer.
  <br>*No dividas ambos lados entre `x`, o pierdes una respuesta.*
- Then factor and set each factor equal to zero.
  <br>*Luego factoriza e iguala cada factor a cero.*
- Words you can tap: term, factor. <br>*factoriza.*

**Solve a quadratic by factoring out a common factor first** (`quad-factor-gcf`)

- First take out the greatest common factor of all the terms.
  <br>*Primero saca el máximo factor común de todos los términos.*
- Then factor what is left inside the parentheses.
  <br>*Luego factoriza lo que queda dentro del paréntesis.*
- A number factor is never zero, so it gives no answer.
  <br>*Un número como factor nunca es cero, así que no da respuesta.*
- Words you can tap: factor, terms, parentheses. <br>*factor, términos, paréntesis.*

**Factor and solve ax² + bx + c = 0 when a is not 1 and there is no common factor [enrichment]** (`quad-factor-a-not-1`)

- Try factor pairs of the first term and of the last term.
  <br>*Intenta con pares de factores del primer término y del último.*
- Multiply the binomials back out to check the middle term.
  <br>*Multiplica los binomios para comprobar el término del medio.*
- To solve each factor, divide by the number in front of `x`.
  <br>*Al resolver cada factor, divide entre el número delante de `x`.*
- Words you can tap: factor, term, solve. <br>*factores, término, resolver.*

**Connect zeros, factors, and x-intercepts of a quadratic function** (`quad-zeros-factors`)

- The zeros are where the graph meets the x-axis.
  <br>*Los ceros son donde la gráfica toca el eje x.*
- A factor `x − p` gives the zero `x = p`.
  <br>*Un factor `x − p` da el cero `x = p`.*
- The zero has the opposite sign of the number in the factor.
  <br>*El cero tiene el signo opuesto al número del factor.*
- Words you can tap: zeros, factor, sign. <br>*ceros, factor, signo.*

**Solve x² = k by taking square roots (±)** (`quad-sqrt-solve`)

- Get `x²` alone on one side first.
  <br>*Primero deja `x²` solo en un lado.*
- Then take the square root of both sides.
  <br>*Luego saca la raíz cuadrada de ambos lados.*
- If `x² = k` and `k > 0`, then `x = ±√k`.
  <br>*Si `x² = k` y `k > 0`, entonces `x = ±√k`.*
- Words you can tap: square root. <br>*raíz cuadrada.*

**Solve (x − p)² = q by taking square roots** (`quad-sqrt-binomial`)

- Get the squared part alone on one side.
  <br>*Deja sola la parte al cuadrado en un lado.*
- If `(x − p)² = q`, then `x − p = ±√q`.
  <br>*Si `(x − p)² = q`, entonces `x − p = ±√q`.*
- Then undo the number inside the parentheses to get two answers.
  <br>*Luego deshaz el número del paréntesis para obtener dos respuestas.*
- Words you can tap: parentheses. <br>*paréntesis.*

**Solve a quadratic equation by completing the square** (`quad-complete-square`)

- Get the `x²` and `x` terms alone on one side.
  <br>*Deja solos los términos con `x²` y con `x` en un lado.*
- Add `(b/2)²` to both sides, where `b` is the coefficient of `x`.
  <br>*Suma `(b/2)²` a ambos lados, donde `b` es el coeficiente de `x`.*
- Write the left side as a square, then take square roots.
  <br>*Escribe el lado izquierdo como un cuadrado y saca raíces cuadradas.*
- Words you can tap: terms, coefficient, square roots. <br>*términos, coeficiente, raíces cuadradas.*

**Identify a, b, and c and solve with the quadratic formula when the answers are rational** (`quad-formula-rational`)

- Write the equation as `a·x² + b·x + c = 0` first.
  <br>*Primero escribe la ecuación como `a·x² + b·x + c = 0`.*
- Read `a`, `b` and `c`, keeping each sign.
  <br>*Lee `a`, `b` y `c` con su signo.*
- Put them into `x = (−b ± √(b² − 4a·c))/(2a)` and simplify.
  <br>*Ponlos en `x = (−b ± √(b² − 4a·c))/(2a)` y simplifica.*
- Words you can tap: equation, sign, simplify. <br>*ecuación, signo, simplifica.*

**Solve with the quadratic formula when the answers are irrational** (`quad-formula-irrational`)

- Find `a`, `b` and `c`, then use the quadratic formula.
  <br>*Halla `a`, `b` y `c`, y usa la fórmula cuadrática.*
- Simplify the square root, then divide the whole top by `2a`.
  <br>*Simplifica la raíz y luego divide todo el numerador entre `2a`.*
- Round only at the end, and only if the problem asks.
  <br>*Redondea solo al final, y solo si el problema lo pide.*
- Words you can tap: quadratic, Simplify, square root. <br>*cuadrática, Simplifica.*

**Use the discriminant to find the number of real solutions** (`quad-discriminant`)

- The discriminant `b² − 4a·c` tells how many real solutions there are.
  <br>*El discriminante `b² − 4a·c` dice cuántas soluciones reales hay.*
- Positive gives two real solutions, zero gives one, negative gives none.
  <br>*Positivo da dos soluciones reales, cero da una y negativo ninguna.*
- Remember `b²` is never negative, even when `b` is.
  <br>*Recuerda que `b²` nunca es negativo, aunque `b` lo sea.*
- Words you can tap: solutions. <br>*soluciones.*

**Find the axis of symmetry and the vertex from standard form** (`quad-axis-vertex`)

- The axis of symmetry is the line `x = −b/(2a)`.
  <br>*El eje de simetría es la recta `x = −b/(2a)`.*
- Watch the sign: if `b` is negative, `−b` is positive.
  <br>*Cuidado con el signo: si `b` es negativo, `−b` es positivo.*
- Put that `x` into the function to find the vertex's y-value.
  <br>*Pon esa `x` en la función para hallar la y del vértice.*
- Words you can tap: sign, function, vertex. <br>*signo, función, vértice.*

**Read the vertex and whether it is a maximum or minimum from vertex form** (`quad-vertex-form-read`)

- In `y = a(x − h)² + k`, the vertex is at `x = h` and `y = k`.
  <br>*En `y = a(x − h)² + k`, el vértice está en `x = h` y `y = k`.*
- Read `h` with the opposite sign of the number inside.
  <br>*Lee `h` con el signo opuesto al del número de adentro.*
- If `a > 0` the vertex is a minimum, and if `a < 0` a maximum.
  <br>*Si `a > 0` el vértice es un mínimo, y si `a < 0` un máximo.*
- Words you can tap: vertex, sign. <br>*vértice, signo.*

**Rewrite a quadratic function in vertex form by completing the square** (`quad-vertex-form-convert`)

- If `x²` has a number in front, factor it out first.
  <br>*Si `x²` tiene un número delante, sácalo primero como factor.*
- Take half the `x` coefficient, square it, then add and subtract it.
  <br>*Eleva al cuadrado la mitad del coeficiente de `x`; súmalo y réstalo.*
- Write the first three terms as a square, then combine the rest.
  <br>*Escribe los tres primeros términos como un cuadrado y combina el resto.*
- Words you can tap: factor, coefficient, terms. <br>*factor, coeficiente, términos.*

**Graph a quadratic function and label its key features** (`quad-graph-features`)

- Find the vertex first, since the axis of symmetry passes through it.
  <br>*Halla primero el vértice, porque el eje de simetría pasa por él.*
- The zeros are where the curve crosses the x-axis.
  <br>*Los ceros son donde la curva cruza el eje x.*
- Draw a smooth U, the same on each side of the axis.
  <br>*Dibuja una U suave, igual a ambos lados del eje.*
- Words you can tap: vertex, zeros. <br>*vértice, ceros.*

**Interpret the vertex, zeros and y-intercept of a quadratic model in context** (`quad-interpret-context`)

- The vertex shows the highest or lowest value and when it happens.
  <br>*El vértice da el valor mayor o menor, y cuándo ocurre.*
- The y-intercept gives the starting value, when the input is zero.
  <br>*El intercepto en y es el valor cuando la entrada es cero.*
- A zero is the input that makes the amount zero.
  <br>*Un cero es la entrada que hace que la cantidad valga cero.*
- Words you can tap: vertex, y-intercept, input, zero. <br>*vértice, intercepto en y, cero.*

**Write a quadratic equation or function for a real-world situation** (`quad-create-equation`)

- Name the unknown with a letter, like `x` for the width.
  <br>*Nombra lo desconocido con una letra, como `x` para el ancho.*
- Write the other lengths using that same letter.
  <br>*Escribe las otras medidas con esa misma letra.*
- Then use the story's rule, like area equals length times width.
  <br>*Usa la regla de la historia, como área es largo por ancho.*

## Statistics (14 of 14)

**Make and read a dot plot or histogram** (`stat-dot-plot-histogram`)

- A dot plot shows each value as a dot above its number.
  <br>*Un diagrama de puntos dibuja cada valor como un punto.*
- A histogram counts how many values fall in each interval.
  <br>*Un histograma cuenta cuántos valores caen en cada intervalo.*
- Bar heights are counts, not the data values themselves.
  <br>*La altura de una barra es un conteo, no un dato.*

**Find the mean and median of a data set** (`stat-mean-median`)

- To find the mean, add the values and divide by how many.
  <br>*Para la media, suma los valores y divide entre cuántos son.*
- To find the median, put the values in order first.
  <br>*Para la mediana, primero ordena los valores.*
- The median is the middle, or the mean of the middle two.
  <br>*La mediana es el centro, o la media de los dos centrales.*
- Words you can tap: mean, median. <br>*media, mediana.*

**Find the five-number summary and interquartile range** (`stat-five-number-iqr`)

- Order the values, then find the lowest, highest and median.
  <br>*Ordena los valores y halla el menor, el mayor y la mediana.*
- Each quartile is the median of one half, without the middle value.
  <br>*Cada cuartil es la mediana de una mitad, sin el valor central.*
- The IQR is the third quartile minus the first quartile.
  <br>*El rango intercuartil es el tercer cuartil menos el primer cuartil.*
- Words you can tap: median, IQR. <br>*mediana, rango intercuartil.*

**Make and read a box plot** (`stat-box-plot`)

- A box plot is drawn from the five-number summary.
  <br>*Un diagrama de caja se dibuja con el resumen de cinco números.*
- The box goes from quartile to quartile, with the median inside.
  <br>*La caja va de cuartil a cuartil, con la mediana dentro.*
- The whiskers reach out to the lowest and highest values.
  <br>*Los bigotes llegan hasta el valor menor y el mayor.*
- Words you can tap: median. <br>*mediana.*

**Find and interpret sample standard deviation with technology** (`stat-std-dev`)

- Standard deviation tells how spread out the values are from the mean.
  <br>*La desviación estándar mide cuánto se alejan los valores de la media.*
- Use a calculator, and pick sample or population as the problem asks.
  <br>*Usa la calculadora y elige muestra o población, según el problema.*
- Round only at the end, to the place the problem asks.
  <br>*Redondea solo al final, al lugar que pide el problema.*
- Words you can tap: Standard deviation, mean. <br>*desviación estándar, media.*

**Choose center and spread based on shape and outliers** (`stat-shape-center`)

- An outlier or a long tail makes the data lopsided.
  <br>*Un valor atípico o una cola larga vuelve los datos sesgados.*
- Balanced data fits the mean, and lopsided data fits the median.
  <br>*Datos parejos usan la media, y datos sesgados usan la mediana.*
- The median goes with the IQR, and the mean with standard deviation.
  <br>*La mediana usa el rango intercuartil, y la media, la desviación estándar.*
- Words you can tap: outlier, mean, median, IQR, standard deviation. <br>*valor atípico, media, mediana, rango intercuartil, desviación estándar.*

**Compare two data distributions in context** (`stat-compare-distributions`)

- Compare the centers, like the means or the medians.
  <br>*Compara los centros, como las medias o las medianas.*
- Then compare the spreads, like the ranges or the IQRs.
  <br>*Luego compara las dispersiones, como los rangos o los rangos intercuartiles.*
- Use the same kind of measure for both groups.
  <br>*Usa el mismo tipo de medida para los dos grupos.*
- Words you can tap: medians, ranges (`range-data`). <br>*medianas, rangos (`range-data`), rangos intercuartiles.*

**Complete a two-way table and find joint and marginal relative frequencies** (`stat-two-way-table`)

- Each row and column of a two-way table has a total.
  <br>*Cada fila y cada columna de la tabla tiene un total.*
- Use the totals to fill in any missing numbers.
  <br>*Usa los totales para llenar los números que faltan.*
- A relative frequency is a count divided by the grand total.
  <br>*Una frecuencia relativa es un conteo dividido entre el total general.*

**Find conditional relative frequencies and identify an association** (`stat-conditional-association`)

- A conditional frequency uses the total of just one row or column.
  <br>*Una frecuencia condicional usa el total de una sola fila o columna.*
- Divide each count by the total of its row or column.
  <br>*Divide cada conteo entre el total de su fila o columna.*
- If the rows give very different parts, the two seem linked.
  <br>*Si las filas dan partes muy distintas, las dos cosas parecen ligadas.*

**Make a scatter plot and describe the association** (`stat-scatter-association`)

- Plot each pair as a point, with the first number across.
  <br>*Marca cada par como un punto, con el primer número en horizontal.*
- If points trend up, the association is positive, and if down, negative.
  <br>*Si los puntos suben, la asociación es positiva, y si bajan, negativa.*
- Tight points mean a strong link, and loose points a weak one.
  <br>*Puntos juntos indican un vínculo fuerte, y puntos sueltos uno débil.*
- Words you can tap: association. <br>*asociación.*

**Find a linear regression line with technology and use it to predict** (`stat-regression-line`)

- Use a calculator to find the linear regression line.
  <br>*Usa la calculadora para hallar la recta de regresión lineal.*
- Round the slope and the intercept the way the problem asks.
  <br>*Redondea la pendiente y el intercepto como pide el problema.*
- To predict, put the given `x` into the equation to find `y`.
  <br>*Para predecir, pon la `x` dada en la ecuación y halla `y`.*
- Words you can tap: linear, slope, equation. <br>*lineal, pendiente, ecuación.*

**Interpret the slope and intercept of a linear model in context** (`stat-interpret-slope-intercept`)

- The slope is how much `y` changes per one unit of `x`.
  <br>*La pendiente es cuánto cambia `y` por cada unidad de `x`.*
- The intercept is the value of `y` when `x` is zero.
  <br>*El intercepto es el valor de `y` cuando `x` vale cero.*
- Say both in the story's words, with units.
  <br>*Di ambos con las palabras de la historia y con unidades.*
- Words you can tap: slope. <br>*pendiente.*

**Find and interpret the correlation coefficient** (`stat-correlation-r`)

- Use a calculator to find `r` from the data pairs.
  <br>*Usa la calculadora para hallar `r` con los pares de datos.*
- The sign of `r` shows whether the trend goes up or down.
  <br>*El signo de `r` muestra si la tendencia sube o baja.*
- Near `1` or `−1` means strong, and near `0` means weak.
  <br>*Cerca de `1` o `−1` es fuerte, y cerca de `0`, débil.*
- Words you can tap: sign. <br>*ninguna.*

**Distinguish correlation from causation** (`stat-correlation-causation`)

- A correlation means two amounts change together.
  <br>*Una correlación significa que dos cantidades cambian juntas.*
- Ask if a third thing, like the weather, could change both.
  <br>*Pregúntate si una tercera cosa, como el clima, podría cambiar las dos.*
- Words you can tap: correlation. <br>*correlación.*
