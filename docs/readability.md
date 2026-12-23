# Readability of what students read

Written by `node scripts/readability.js --md` (build step 9); `npm test` fails while it is out of date. Rule 5 asks for
about a grade 6 reading level. Each text is scored with a grade-level formula: Flesch-Kincaid in English, Crawford
in Spanish. Math reads as one short word, and the course's own math words (the glossary, "parentheses",
"inequality", ...) count as short words. The formulas are rough on one or two sentences, so they are a screen, not a
verdict: `test/readability.js` holds every text of 8 words or more to grade 8 or below, and the
average of each kind of text (weighted by words) to grade 6 or below, in both languages.

| Kind of text | Language | Texts | Words | Average grade | Over grade 8 |
| --- | --- | ---: | ---: | ---: | ---: |
| checker messages | English | 155 | 2448 | 2.1 | 0 |
| checker messages | Spanish | 155 | 2437 | 2.7 | 0 |
| glossary | English | 96 | 1232 | 2.6 | 0 |
| glossary | Spanish | 96 | 1214 | 1.4 | 0 |
| hints | English | 170 | 2704 | 1.4 | 0 |
| hints | Spanish | 170 | 2518 | 1.5 | 0 |
| learn lines | English | 141 | 4253 | 2.1 | 0 |
| learn lines | Spanish | 141 | 4224 | 2.2 | 0 |
| moves said another way | English | 30 | 629 | 1.6 | 0 |
| moves said another way | Spanish | 30 | 615 | 2.3 | 0 |
| page words | English | 2380 | 16471 | 1.1 | 0 |
| page words | Spanish | 2380 | 16387 | 1.5 | 0 |
| stories (Regents practice) | English | 422 | 6108 | 1.5 | 0 |
| stories (Regents practice) | Spanish | 422 | 6069 | 1.6 | 0 |
| stories (check-up) | English | 197 | 4659 | 1.4 | 0 |
| stories (check-up) | Spanish | 197 | 4568 | 2.0 | 0 |
| stories (generated practice) | English | 617 | 14766 | 1.6 | 0 |
| stories (generated practice) | Spanish | 617 | 14742 | 2.1 | 0 |
| stories (hand-written practice) | English | 8 | 239 | 1.6 | 0 |
| stories (hand-written practice) | Spanish | 8 | 227 | 2.0 | 0 |
| stories (warm-ups) | English | 24 | 505 | 0.5 | 0 |
| stories (warm-ups) | Spanish | 24 | 505 | 2.3 | 0 |
| stories (worked examples) | English | 44 | 705 | 1.2 | 0 |
| stories (worked examples) | Spanish | 44 | 678 | 2.0 | 0 |

## The hardest texts of each kind

The three highest scores among the texts of 8 words or more, for a person to read and judge.

**checker messages, English**

- 6.9 (`err-graph-line-ineq`): Describe each boundary, like “dashed line y = mx + b, shaded above” or “solid line …, shaded below”.
- 5.5 (`problem-many-variables`): This prototype checks problems with one variable, like x, or a system of two equations in x and y.
- 5.1 (`in-nudge-center-only`): A full comparison talks about the middle and the spread. Does that choice say something about both?

**checker messages, Spanish**

- 7.6 (`err-graph-line-ineq`): Describe cada borde, como «línea discontinua y = mx + b, sombreado arriba» o «línea continua …, sombreado abajo».
- 5.2 (`cl-fin-sequence`): Todas las líneas están bien hasta ahora. Ahora escribe tu respuesta con una palabra: aritmética, geométrica o ninguna.
- 5.1 (`problem-graph-config`): Esta página no puede revisar problemas de gráficas.

**glossary, English**

- 7.2 (`factor meaning`): A factor is a number or expression you multiply by another, and to factor is to write something as a product of factors.
- 7.2 (`irrational meaning`): An irrational number is a number you cannot write as a fraction of two whole numbers, so its decimal never ends or repeats.
- 6.7 (`correlation meaning`): Correlation tells how closely two sets of data move together along a line.

**glossary, Spanish**

- 4.4 (`association meaning`): Dos cosas tienen una asociación cuando saber una ayuda a adivinar la otra.
- 4.3 (`linear meaning`): Lineal quiere decir que cambia la misma cantidad en cada paso, por eso su gráfica es una línea recta.
- 3.7 (`function meaning`): Una función es una regla que da exactamente una salida para cada entrada.

**hints, English**

- 5.8 (`mean-median-mixup question`): Does it ask for the middle value, or the total shared equally?
- 5.2 (`non-viable-answer question`): Could that value really happen in the story?
- 4.8 (`center-only question`): What does the question ask you to compare besides the middle?

**hints, Spanish**

- 5.2 (`square-binomial question`): ¿Qué significa (a + b)² si lo escribes como una multiplicación?
- 4.8 (`special-case-mixup nudge`): Una línea falsa como 4 = 8 significa que no tiene solución. Una verdadera como 4 = 4 significa infinitas soluciones.
- 4.2 (`rounding-precision nudge`): En {n}, conserva todos los dígitos hasta la última línea. Luego redondea una sola vez, al lugar que pide el problema.

**learn lines, English**

- 5.9 (`linf-horizontal-vertical`): On a horizontal line, every point has the same y value. A vertical line has no run, so its slope is undefined. Lines like y = 3 are horizontal, and lines like x = 3 are vertical.
- 5.5 (`stat-five-number-iqr`): Order the values, then find the lowest, highest and median. Each quartile is the median of one half, without the middle value. The IQR is the third quartile minus the first quartile.
- 4.8 (`func-piecewise`): A piecewise function uses different rules for different inputs. Find the one rule whose condition fits your input, then use it. At an end number, see which rule's sign includes it.

**learn lines, Spanish**

- 4.6 (`stat-correlation-causation`): Una correlación significa que dos cantidades cambian juntas. Pregúntate si una tercera cosa, como el clima, podría cambiar las dos.
- 4.5 (`func-piecewise-graph`): Dibuja cada parte solo sobre las entradas que su condición permite. Un punto cerrado incluye el extremo y uno abierto lo deja fuera. Una función escalón está hecha de partes planas, como escalones.
- 4.1 (`linf-horizontal-vertical`): En una recta horizontal, todos los puntos tienen la misma y. Una recta vertical no avanza, así que su pendiente no está definida. Rectas como y = 3 son horizontales, y como x = 3 son verticales.

**moves said another way, English**

- 3.8 (`write-equation`): Find what the story says is equal, and use a letter for what you do not know. Each part of the story becomes a part of the equation.
- 3.1 (`distribute`): The number outside the parentheses goes to every term inside, one at a time. Then the parentheses can go away.
- 2.8 (`read-table`): Look at how each row changes from the row before it. See if it grows by adding the same amount or by multiplying by the same number.

**moves said another way, Spanish**

- 4.3 (`graph`): Busca algunos puntos que cumplan, márcalos y únelos. Para leer una gráfica, mira dónde cruza y dónde sube o baja.
- 4.3 (`power`): El número pequeño de arriba dice cuántas veces usar la base. Escribe la base esas veces, multiplicando.
- 4.0 (`add-equations`): Pon una ecuación debajo de la otra y súmalas o réstalas. Elige la forma que hace desaparecer una letra.

**page words, English**

- 6.9 (`cl-r-skewed`): The average, {m}, is pulled away from the middle value, {md}, so the data is lopsided.
- 6.9 (`mk-loopback`): This page runs on this computer only, so a whole link would not open for students.
- 6.8 (`cl-r-mean-every-value`): Using every value is always best, even one far from the rest.

**page words, Spanish**

- 6.9 (`mk-loopback`): Esta página funciona solo en esta computadora, así que un enlace completo no abriría para los estudiantes.
- 6.3 (`door-unknown-end`): Todavía no puedo nombrar el siguiente movimiento para esta línea.
- 5.9 (`door-unknown`): Todavía no puedo nombrar el siguiente movimiento para esta línea. Un ejemplo parecido puede ayudar.

**stories (Regents practice), English**

- 5.3 (`rg-1-graph-story-1`): A candle measures 8 centimeters and loses 2 centimeters each hour it burns. Which graph shows its size, y, after x hours?
- 5.3 (`rg-1-graph-story-3`): A candle measures 15 centimeters and loses 5 centimeters each hour it burns. Which graph shows its size, y, after x hours?
- 5.2 (`rg-1-arith-find-n-1`): In the arithmetic sequence 6, 12, 18, …, which term number n has the value 120?

**stories (Regents practice), Spanish**

- 5.2 (`rg-4-w6-two-plans-1`): Un helecho mide 5 pulgadas y crece 1 pulgada cada semana. Una enredadera mide 3 pulgadas y crece 2 pulgadas cada semana.
- 5.2 (`rg-4-w6-two-plans-2`): Un helecho mide 3 pulgadas y crece 1 pulgada cada semana. Una enredadera mide 1 pulgada y crece 2 pulgadas cada semana.
- 5.2 (`rg-4-w6-two-plans-3`): Un helecho mide 7 pulgadas y crece 1 pulgada cada semana. Una enredadera mide 3 pulgadas y crece 3 pulgadas cada semana.

**stories (check-up), English**

- 5.7 (`func-avg-rate 464`): A hiker is 2 miles from camp after 2 hours and 10 miles from camp after 6 hours. On average, how many miles per hour does the hiker go in between?
- 5.7 (`seq-identify-type 560`): A candle is 29 cm tall after 1 hour, 26 cm after 2 hours, 23 cm after 3 hours and 20 cm after 4 hours. If the pattern goes on, how tall is it after 6 hours?
- 4.9 (`linf-model 516`): A tank holds 200 liters and drains 8 liters a minute, so it holds 200 − 8t liters after t minutes. How much is left after 8 minutes?

**stories (check-up), Spanish**

- 4.4 (`seq-arith-write 577`): Jo tiene $25 después de la semana 1 y agrega $6 cada semana. Escribe una fórmula para la cantidad después de la semana n, empezando por 25 + (n − 1)(6), y simplifícala.
- 4.4 (`sys-create-ineq 807`): Un autobús lleva 47 estudiantes y una camioneta lleva 14 estudiantes. Sea x el número de autobuses y sea y el número de camionetas. La escuela necesita asientos para al menos 340 estudiantes. Escribe una desigualdad para los asientos.
- 4.2 (`func-avg-rate 464`): Una excursionista está a 2 millas del campamento después de 2 horas y a 10 millas después de 6 horas. En promedio, ¿cuántas millas por hora avanza entre esos dos momentos?

**stories (generated practice), English**

- 5.7 (`pool-func-avg-rate-11`): A hiker is 1 mile from camp after 2 hours and 5 miles from camp after 4 hours. On average, how many miles per hour does the hiker go in between?
- 5.7 (`pool-seq-identify-type-18`): A candle is 39 cm tall after 1 hour, 36 cm after 2 hours, 33 cm after 3 hours and 30 cm after 4 hours. If the pattern goes on, how tall is it after 6 hours?
- 5.1 (`pool-stat-two-way-table-4`): A table shows 40 students. In the pizza column are 17 ninth graders and 8 tenth graders. Find the marginal relative frequency of pizza: the column total out of 40, in lowest terms.

**stories (generated practice), Spanish**

- 4.8 (`pool-found-plot-points-1`): Al amanecer la temperatura es de 2 grados bajo cero. Ubica la temperatura en una recta numérica.
- 4.4 (`pool-found-integer-mult-div-7`): Un submarino desciende 7 m cada minuto durante 8 minutos. Escribe su cambio de profundidad como número con signo.
- 4.4 (`pool-seq-arith-write-3`): Jo tiene $25 después de la semana 1 y agrega $4 cada semana. Escribe una fórmula para la cantidad después de la semana n, empezando por 25 + (n − 1)(4), y simplifícala.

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
- 2.8 (`pool stat-two-way-table 2`): A store sells 57 red hats, 113 blue hats, 79 red scarves and 151 blue scarves. What part of everything it sells is red, as a decimal?

**stories (worked examples), Spanish**

- 4.4 (`sys-create-ineq 1`): Una panadera vende panecillos a $2 y pasteles a $9 (m panecillos y p pasteles). Quiere ganar al menos $180.
- 4.3 (`sys-create-ineq 0`): En una feria, cada juego mecánico cuesta $3 y cada juego de premios $2 (r juegos mecánicos y g juegos de premios). Lena puede gastar como máximo $24.
- 4.2 (`lin-interpret-solution 2`): Un teléfono tiene 120 minutos de batería y gasta 15 por hora. ¿Durante cuántas horas (h) conserva al menos 30 minutos?

## Rewritten in build step 9

Six texts were over grade 8 and were made shorter or split: the hint question of
`extra-solution`, the hint nudge of `square-binomial`, the checker message `err-graph-line-numline` and the page words
`thinking-example` (each in both languages), and the English meanings of "factor" and "irrational" in the glossary. No story was
over the limit, so no story or template was changed.

## Rewritten in step-asking

"What is it asking?" lowered the stories over grade 5 at their templates (`scripts/content-templates*.js`, then
`node scripts/content-gen.js`): the same math and answers, shorter sentences and plainer words. Before: 7 stories
over grade 5, 3 of them over grade 6 (the highest 6.4); after: 1 over grade 5 (5.1, the marginal relative frequency,
which keeps its course words) and none over grade 6. The rectangle, the two-way table, the two gardens, the profit,
the apples and the cold morning in English, the packs of pens in Spanish. The quick check-up's own questions are
at grade 4.8 or lower in both languages.
