# Readability of what students read

Written by `node scripts/readability.js --md` (build step 9); `npm test` fails while it is out of date. Rule 5 asks for
about a grade 6 reading level. Each text is scored with a grade-level formula: Flesch-Kincaid in English, Crawford
in Spanish. Math reads as one short word, and the course's own math words (the glossary, "parentheses",
"inequality", ...) count as short words. The formulas are rough on one or two sentences, so they are a screen, not a
verdict: `test/readability.js` holds every text of 8 words or more to grade 8 or below, and the
average of each kind of text (weighted by words) to grade 6 or below, in both languages.

| Kind of text | Language | Texts | Words | Average grade | Over grade 8 |
| --- | --- | ---: | ---: | ---: | ---: |
| checker messages | English | 143 | 2307 | 2.1 | 0 |
| checker messages | Spanish | 143 | 2301 | 2.7 | 0 |
| glossary | English | 92 | 1172 | 2.7 | 0 |
| glossary | Spanish | 92 | 1160 | 1.4 | 0 |
| hints | English | 162 | 2812 | 2.2 | 0 |
| hints | Spanish | 162 | 2718 | 2.0 | 0 |
| learn lines | English | 44 | 1250 | 2.0 | 0 |
| learn lines | Spanish | 44 | 1262 | 2.1 | 0 |
| page words | English | 1936 | 13791 | 1.2 | 0 |
| page words | Spanish | 1935 | 13693 | 1.6 | 0 |
| stories (Regents practice) | English | 422 | 6108 | 1.5 | 0 |
| stories (Regents practice) | Spanish | 422 | 6069 | 1.6 | 0 |
| stories (check-up) | English | 120 | 2994 | 1.4 | 0 |
| stories (check-up) | Spanish | 120 | 2972 | 2.1 | 0 |
| stories (generated practice) | English | 534 | 13035 | 1.6 | 0 |
| stories (generated practice) | Spanish | 534 | 13077 | 2.2 | 0 |
| stories (hand-written practice) | English | 8 | 239 | 1.6 | 0 |
| stories (hand-written practice) | Spanish | 8 | 227 | 2.0 | 0 |
| stories (warm-ups) | English | 24 | 505 | 0.5 | 0 |
| stories (warm-ups) | Spanish | 24 | 505 | 2.3 | 0 |
| stories (worked examples) | English | 21 | 301 | 1.4 | 0 |
| stories (worked examples) | Spanish | 21 | 296 | 2.3 | 0 |

## The hardest texts of each kind

The three highest scores among the texts of 8 words or more, for a person to read and judge.

**checker messages, English**

- 6.9 (`err-graph-line-ineq`): Describe each boundary, like “dashed line y = mx + b, shaded above” or “solid line …, shaded below”.
- 5.5 (`problem-many-variables`): This prototype checks problems with one variable, like x, or a system of two equations in x and y.
- 5.1 (`in-nudge-center-only`): A full comparison talks about the middle and the spread. Does that choice say something about both?

**checker messages, Spanish**

- 7.6 (`err-graph-line-ineq`): Describe cada borde, como «línea discontinua y = mx + b, sombreado arriba» o «línea continua …, sombreado abajo».
- 5.1 (`problem-graph-config`): Esta página no puede revisar problemas de gráficas.
- 4.9 (`err-func-phrase`): Escribe cómo cambia la gráfica, como “arriba 3”, “izquierda 2” o “estirada por 2”.

**glossary, English**

- 7.2 (`factor meaning`): A factor is a number or expression you multiply by another, and to factor is to write something as a product of factors.
- 7.2 (`irrational meaning`): An irrational number is a number you cannot write as a fraction of two whole numbers, so its decimal never ends or repeats.
- 6.7 (`correlation meaning`): Correlation tells how closely two sets of data move together along a line.

**glossary, Spanish**

- 4.3 (`linear meaning`): Lineal quiere decir que cambia la misma cantidad en cada paso, por eso su gráfica es una línea recta.
- 3.8 (`expression meaning`): Una expresión es una frase de matemáticas con números, letras y signos como más y menos, sin signo igual.
- 3.7 (`function meaning`): Una función es una regla que da exactamente una salida para cada entrada.

**hints, English**

- 7.3 (`exp-division-reversed nudge`): In {n}, the ratio is a value divided by the value just before it, not the other way around.
- 6.7 (`distribute-negative question`): When you multiply a group by a negative number, or subtract a whole group, what happens to the sign of each term inside?
- 6.7 (`extra-solution nudge`): Plug each value from {n} into the original problem and see which ones work.

**hints, Spanish**

- 5.2 (`square-binomial question`): ¿Qué significa (a + b)² si lo escribes como una multiplicación?
- 4.8 (`extra-solution nudge`): Sustituye cada valor de {n} en el problema original y mira cuáles funcionan.
- 4.8 (`special-case-mixup nudge`): Mira la línea donde desaparecieron las letras. Algo falso como 4 = 8 significa que no tiene solución; algo verdadero como 4 = 4 significa infinitas soluciones.

**learn lines, English**

- 4.4 (`found-distribute`): The number outside the parentheses multiplies every term inside. Multiply it by the first term, then by the second. This works because you have that many copies of the whole group.
- 4.2 (`found-distribute-negative`): A negative outside the parentheses multiplies every term inside. Each sign inside flips: plus becomes minus, minus becomes plus. A minus sign alone in front works like times negative one.
- 4.1 (`expr-poly-product`): Each term of the binomial multiplies all three terms of the trinomial. That makes six products before you combine. Line up like terms, then add them carefully.

**learn lines, Spanish**

- 3.8 (`found-percent-change`): Un aumento en porcentaje suma una parte de la cantidad. Para aumentar, multiplica por uno más el porcentaje en decimal. Para una disminución, multiplica por uno menos el porcentaje.
- 3.4 (`found-fraction-add-sub`): Solo puedes sumar fracciones cuando los denominadores son iguales. Primero escribe cada fracción con un denominador común. Luego suma o resta los numeradores y deja el denominador.
- 3.4 (`found-fraction-mult-div`): Para multiplicar fracciones, multiplica los numeradores y los denominadores. Dividir entre una fracción es igual que multiplicar por su inversa. Simplifica el resultado si arriba y abajo comparten un factor.

**page words, English**

- 6.9 (`cl-r-skewed`): The average, {m}, is pulled away from the middle value, {md}, so the data is lopsided.
- 6.8 (`cl-r-mean-every-value`): Using every value is always best, even one far from the rest.
- 6.8 (`tree-need-spaced`): One more solve later in this visit, after {others} problems of other skills, finishes this.

**page words, Spanish**

- 5.8 (`find-ch-square-binomial`): Elevó al cuadrado una suma elevando cada parte por separado
- 5.8 (`ss-close-code`): Anota este código o cópialo. La próxima vez, escríbelo en la pestaña Árbol de habilidades para recuperar tu progreso.
- 5.8 (`ss-exit-empty`): Primero escribe tu trabajo y luego presiona Revisar mi trabajo.

**stories (Regents practice), English**

- 5.3 (`rg-1-graph-story-1`): A candle measures 8 centimeters and loses 2 centimeters each hour it burns. Which graph shows its size, y, after x hours?
- 5.3 (`rg-1-graph-story-3`): A candle measures 15 centimeters and loses 5 centimeters each hour it burns. Which graph shows its size, y, after x hours?
- 5.2 (`rg-1-arith-find-n-1`): In the arithmetic sequence 6, 12, 18, …, which term number n has the value 120?

**stories (Regents practice), Spanish**

- 5.2 (`rg-4-w6-two-plans-1`): Un helecho mide 5 pulgadas y crece 1 pulgada cada semana. Una enredadera mide 3 pulgadas y crece 2 pulgadas cada semana.
- 5.2 (`rg-4-w6-two-plans-2`): Un helecho mide 3 pulgadas y crece 1 pulgada cada semana. Una enredadera mide 1 pulgada y crece 2 pulgadas cada semana.
- 5.2 (`rg-4-w6-two-plans-3`): Un helecho mide 7 pulgadas y crece 1 pulgada cada semana. Una enredadera mide 3 pulgadas y crece 3 pulgadas cada semana.

**stories (check-up), English**

- 4.9 (`linf-model 516`): A tank holds 200 liters and drains 8 liters a minute, so it holds 200 − 8t liters after t minutes. How much is left after 8 minutes?
- 4.6 (`seq-arith-write 570`): A sequence is 9, 16, 23, 30, … Write a formula for the nth term, starting from 9 + (n − 1)(7), and simplify it.
- 4.6 (`seq-arith-write 571`): A sequence is 37, 34, 31, 28, … Write a formula for the nth term, starting from 37 + (n − 1)(−3), and simplify it.

**stories (check-up), Spanish**

- 4.4 (`seq-arith-write 574`): Jo tiene $25 después de la semana 1 y agrega $6 cada semana. Escribe una fórmula para la cantidad después de la semana n, empezando por 25 + (n − 1)(6), y simplifícala.
- 4.4 (`sys-create-ineq 816`): Un autobús lleva 47 estudiantes y una camioneta lleva 14 estudiantes. Sea x el número de autobuses y sea y el número de camionetas. La escuela necesita asientos para al menos 340 estudiantes. Escribe una desigualdad para los asientos.
- 4.2 (`seq-arith-write 572`): La primera fila de un teatro tiene 19 asientos y cada fila tiene 2 más que la fila de delante. Escribe una fórmula para los asientos de la fila n, empezando por 19 + (n − 1)(2), y simplifícala.

**stories (generated practice), English**

- 6.4 (`pool-lin-distribute-4`): A rectangle is w centimeters wide and its length is 6 centimeters more than its width. Its perimeter is 40 centimeters. Find w.
- 6.2 (`pool-stat-two-way-table-4`): In a table of 40 students, the pizza column has 17 ninth graders and 8 tenth graders. Find the marginal relative frequency of pizza: the column total out of 40, in lowest terms.
- 6.1 (`pool-expr-add-sub-poly-1`): One garden has an area of 3x² + x square meters and another 3x² + 6x + 9. Write their total area as one polynomial.

**stories (generated practice), Spanish**

- 5.1 (`pool-found-one-step-equation-7`): Una maestra compra 8 paquetes de bolígrafos, con p bolígrafos cada uno, y recibe 72 bolígrafos en total. ¿Cuántos bolígrafos hay en un paquete?
- 4.8 (`pool-found-plot-points-1`): Al amanecer la temperatura es de 2 grados bajo cero. Ubica la temperatura en una recta numérica.
- 4.7 (`pool-found-integer-mult-div-7`): Un submarino desciende 7 m cada minuto durante 8 minutos. Escribe su cambio de profundidad como número con signo.

**stories (hand-written practice), English**

- 2.8 (`word-5`): A lab starts with 100 bacteria. The number doubles every hour. Let h be the number of hours. After how many hours will there be 3,200 bacteria?
- 2.7 (`word-2`): A tank holds 600 gallons of water. It drains 15 gallons each minute. Let m be the number of minutes. After how many minutes will 150 gallons be left?
- 1.9 (`word-6`): A town has 2,000 people. Its population grows by 10% each year. Let t be the number of years. After how many years will it have 2,420 people?

**stories (hand-written practice), Spanish**

- 2.5 (`word-2`): Un tanque tiene 600 galones de agua. Pierde 15 galones cada minuto. Sea m el número de minutos. ¿Después de cuántos minutos quedarán 150 galones?
- 2.3 (`word-7`): El gimnasio A cuesta $40 para inscribirse más $10 al mes. El gimnasio B cuesta $15 al mes y nada para inscribirse. Sea m el número de meses. ¿Después de cuántos meses cuestan lo mismo los dos gimnasios?
- 2.1 (`word-5`): Un laboratorio empieza con 100 bacterias. El número se duplica cada hora. Sea h el número de horas. ¿Después de cuántas horas habrá 3,200 bacterias?

**stories (warm-ups), English**

- 3.2 (`setup-wrong-operation 1`): A phone battery is at 80% and gains 5% each minute, m, while charging. Write an equation for when it reaches 100%.
- 2.0 (`setup-wrong-operation 0`): A tank has 300 liters and leaks 12 liters an hour, h. Write an equation for when 120 liters are left.
- 2.0 (`setup-wrong-operation 2`): A hiker is at 2,400 feet and climbs down 150 feet an hour, h. Write an equation for when the hiker is at 1,500 feet.

**stories (warm-ups), Spanish**

- 3.7 (`setup-wrong-operation 1`): La batería de un teléfono está al 80% y sube 5% cada minuto, m, mientras se carga. Escribe una ecuación para cuando llegue al 100%.
- 3.7 (`word-setup 0`): Una caja tiene 4 bolígrafos. Lee compra p paquetes más de 10 bolígrafos cada uno y luego tiene 34 bolígrafos. Escribe una ecuación para p.
- 3.3 (`add-vs-multiply 3`): Un frasco de ahorros tiene $30 y recibe $8 cada semana, w. Escribe una ecuación para cuando tenga $86.

**stories (worked examples), English**

- 3.3 (`lin-interpret-solution 2`): A phone has 120 minutes of battery and uses 15 an hour. For how many hours (h) does it keep at least 30 minutes?
- 3.0 (`lin-create-equation 2`): A rectangle is k wide and 4 more than that long, and its perimeter is 26. Find k.
- 2.7 (`lin-ineq-create 2`): A tank holds 50 gallons and loses 3 gallons a day. For how many days (d) does it keep at least 20 gallons?

**stories (worked examples), Spanish**

- 4.4 (`sys-create-ineq 1`): Una panadera vende panecillos a $2 y pasteles a $9 (m panecillos y p pasteles). Quiere ganar al menos $180.
- 4.3 (`sys-create-ineq 0`): En una feria, cada juego mecánico cuesta $3 y cada juego de premios $2 (r juegos mecánicos y g juegos de premios). Lena puede gastar como máximo $24.
- 4.2 (`lin-interpret-solution 2`): Un teléfono tiene 120 minutos de batería y gasta 15 por hora. ¿Durante cuántas horas (h) conserva al menos 30 minutos?

## Rewritten in build step 9

Six texts were over grade 8 and were made shorter or split: the hint question of
`extra-solution`, the hint nudge of `square-binomial`, the checker message `err-graph-line-numline` and the page words
`thinking-example` (each in both languages), and the English meanings of "factor" and "irrational" in the glossary. No story was
over the limit, so no story or template was changed.
