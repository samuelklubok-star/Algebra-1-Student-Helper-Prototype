# Spanish math terms: one spelling each

Written by `node scripts/spanish-terms.js` (ideas step 9). Not part of `npm test`: run it again after a change to the
Spanish words. It counts how each classroom math term on its list is spelled in every Spanish word a student can see in
the app. 56 terms are on the list; 22 are spelled two or more ways.

What it reads (7453 pieces of text): page words 2478, practice pool 1240, worked examples 1076, Regents practice 802, skill names 423, Learn lines 420, mistake hints 255, check-up items 212, engine messages 155, glossary 144, move names 90, formula sheet 65, engine's graph words 49, warm-ups 28, word problems 16. The words the glossary
taps (its forms) are not counted; "the glossary taps it too" says when a spelling is one of them.

**For a teacher:** in the first table, each term has a row for each spelling the app uses, with how often and where.
Mark the one your students know best in the "Teacher's pick" column (or write a spelling that is not there). The
owner then makes the app use that one spelling everywhere. Counts are of the patterns in `scripts/spanish-terms.js`, so
a few may be off by one or two; "Where" names the first places by their id (a page word's key, a skill, a mistake, a
problem or a Regents question) so each one can be found.

**Words a student also types.** In a graph answer a student writes words like "línea discontinua", "sombreado arriba",
"punto abierto en 3" or "intercepto con el eje y". The engine reads several spellings there already (for example
"discontinua", "punteada" or "entrecortada"; "arriba", "encima" or "por encima"; "punto" or "círculo" with "abierto",
"vacío", "cerrado", "relleno" or "lleno"). Picking one spelling for what the app writes changes nothing a student may
type. A pick the engine does not read yet needs an engine change, with a new case in `test/cases.js`.

## Spelled two or more ways (22)

| Term | Spelling in the app | Times | Where it appears | Teacher's pick |
|---|---|---|---|---|
| **y-intercept** | intercepto con el eje y | 43 | practice pool 10 (`pool-linf-graph-intercepts-3`, `pool-linf-graph-intercepts-6`, `pool-linf-write-equation-1`, +6 more); worked examples 8 (`func-intercepts-sign`, `exp-graph`, `quad-graph-features`); Regents practice 7 (`rg-1-intercepts-read-1`, `rg-1-intercepts-read-2`, `rg-1-intercepts-read-3`, +4 more); skill names 4 (`linf-interpret`, `quad-graph-features`, `quad-interpret-context`); check-up items 3 (`linf-graph-intercepts`); glossary 3 (`y-intercept`); Learn lines 2 (`func-intercepts-sign`, `func-compare`); mistake hints 2 (`intercept-axis-swap`); page words 2 (`gd-lab-yint`, `gd-mark-yint`); engine messages 1 (`err-graph-line-read`); engine's graph words 1 (`GR_PHRASES`); the glossary taps it too |  |
|  | intercepto en y | 5 | Learn lines 4 (`sys-number-of-solutions`, `linf-graph-intercepts`, `linf-interpret`, +1 more); mistake hints 1 (`intercept-axis-swap`); the glossary taps it too |  |
| **x-intercept** | intercepto con el eje x | 27 | practice pool 10 (`pool-linf-graph-intercepts-1`, `pool-linf-graph-intercepts-2`, `pool-linf-graph-intercepts-4`, +5 more); check-up items 5 (`linf-graph-intercepts`); glossary 3 (`x-intercept`); Regents practice 2 (`rg-1-graph-intercepts-2`, `rg-1-graph-intercepts-3`); engine's graph words 2 (`GR_PHRASES`); mistake hints 2 (`intercept-axis-swap`); worked examples 2 (`func-intercepts-sign`); Learn lines 1 (`func-intercepts-sign`); the glossary taps it too |  |
|  | intercepto en x | 3 | Learn lines 1 (`linf-graph-intercepts`); mistake hints 1 (`intercept-axis-swap`); page words 1 (`mt-intercept-axis-swap`); the glossary taps it too |  |
|  | intersección con el eje x | 1 | skill names 1 (`quad-zeros-factors`); the glossary taps it too |  |
| **intercept (the word on its own)** | intercepto | 10 | skill names 5 (`func-intercepts-sign`, `linf-graph-intercepts`, `linf-interpret`, +1 more); practice pool 3 (`pool-linf-graph-intercepts-4`, `pool-linf-graph-intercepts-5`, `pool-linf-graph-intercepts-6`); Learn lines 2 (`stat-regression-line`, `stat-interpret-slope-intercept`) |  |
|  | intersección (as an intercept) | 2 | practice pool 2 (`pool-quad-zeros-factors-4`, `pool-quad-zeros-factors-6`) |  |
| **rate of change** | tasa de cambio | 14 | Regents practice 9 (`rg-1-compare-functions-1`, `rg-1-compare-functions-2`, `rg-1-compare-functions-3`); practice pool 3 (`pool-linf-slope-points-1`, `pool-linf-slope-points-3`, `pool-linf-horizontal-vertical-7`); Learn lines 1 (`func-compare`); skill names 1 (`linf-slope-points`) |  |
|  | razón de cambio | 1 | practice pool 1 (`pool-func-compare-4`) |  |
| **average rate of change** | tasa de cambio promedio | 28 | practice pool 11 (`pool-func-avg-rate-10`, `pool-func-avg-rate-1`, `pool-func-avg-rate-13`, +7 more); Regents practice 6 (`rg-1-avg-rate-1`, `rg-1-avg-rate-2`, `rg-1-avg-rate-3`, +3 more); check-up items 6 (`func-avg-rate`); skill names 2 (`func-avg-rate`); worked examples 2 (`func-avg-rate`); Learn lines 1 (`func-avg-rate`) |  |
|  | tasa promedio | 2 | practice pool 2 (`pool-func-avg-rate-4`, `pool-func-avg-rate-9`) |  |
| **dashed line** | línea discontinua | 17 | Regents practice 6 (`rg-1-ineq-graph-describe-1`, `rg-1-ineq-graph-describe-2`, `rg-1-ineq-graph-describe-3`); page words 3 (`mt-boundary-dashed-solid`, `gd-btn-dashed`, `gd-style-dashed`); engine messages 2 (`err-graph-line-ineq`, `fin-graph-ineq`); engine's graph words 2 (`src/engine.js`, `GR_PHRASES`); mistake hints 2 (`boundary-dashed-solid`); skill names 1 (`sys-ineq-graph`); worked examples 1 (`sys-ineq-system-graph`) |  |
|  | punteada (not on the list yet) | 1 | Learn lines 1 (`sys-ineq-graph`) |  |
| **boundary line (of an inequality's graph)** | línea del borde | 3 | engine messages 1 (`gr-why-boundary`); mistake hints 1 (`boundary-dashed-solid`); page words 1 (`mt-boundary-dashed-solid`) |  |
|  | recta del borde | 1 | Learn lines 1 (`sys-ineq-graph`) |  |
| **a line on a graph** | recta | 270 | practice pool 87 (`pool-sys-linquad-solve-1`, `pool-sys-linquad-solve-2`, `pool-sys-linquad-solve-4`, +60 more); worked examples 57 (`linf-slope-points`, `linf-horizontal-vertical`, `linf-point-on-line`, +9 more); Regents practice 44 (`rg-1-graph-cross-point-1`, `rg-1-graph-cross-point-2`, `rg-1-graph-cross-point-3`, +32 more); skill names 20 (`sys-graph-solve`, `sys-number-of-solutions`, `sys-linquad-solve`, +8 more); check-up items 19 (`linf-slope-points`, `linf-horizontal-vertical`, `linf-point-on-line`); page words 17 (`ask-g-slope`, `ask-g-y-cross-line`, `ask-g-line-eq`, +14 more); Learn lines 15 (`sys-graph-solve`, `sys-number-of-solutions`, `sys-ineq-graph`, +7 more); engine messages 5 (`err-system-nonlinear`, `err-graph-line-line`, `gr-why-line`, +2 more); glossary 5 (`slope`, `y-intercept`, `x-intercept`, +1 more); move names 1 (`plot`) |  |
|  | línea (said of a graphed line) | 40 | worked examples 13 (`sys-ineq-graph`, `sys-ineq-system-graph`); Regents practice 12 (`rg-1-ineq-graph-describe-1`, `rg-1-ineq-graph-describe-2`, `rg-1-ineq-graph-describe-3`); page words 5 (`mt-boundary-dashed-solid`, `gd-btn-dashed`, `gd-btn-solid`, +2 more); engine's graph words 4 (`src/engine.js`, `GR_PHRASES`); engine messages 3 (`err-graph-line-ineq`, `gr-why-boundary`); mistake hints 2 (`boundary-dashed-solid`); skill names 1 (`sys-ineq-graph`) |  |
|  | línea recta | 2 | glossary 1 (`linear`); mistake hints 1 (`association-strength`) |  |
| **shaded above (an inequality's graph)** | sombreado arriba | 13 | worked examples 9 (`sys-ineq-system-graph`); page words 2 (`gd-btn-above`, `gd-shade-above`); engine messages 1 (`err-graph-line-ineq`); engine's graph words 1 (`src/engine.js`) |  |
|  | sombreado por encima | 6 | Regents practice 6 (`rg-1-ineq-graph-describe-1`, `rg-1-ineq-graph-describe-2`, `rg-1-ineq-graph-describe-3`) |  |
| **shaded below (an inequality's graph)** | sombreado abajo | 7 | worked examples 3 (`sys-ineq-graph`); page words 2 (`gd-btn-below`, `gd-shade-below`); engine messages 1 (`err-graph-line-ineq`); engine's graph words 1 (`src/engine.js`) |  |
|  | sombreado por debajo | 6 | Regents practice 6 (`rg-1-ineq-graph-describe-1`, `rg-1-ineq-graph-describe-2`, `rg-1-ineq-graph-describe-3`) |  |
| **open circle (on a number line)** | punto abierto | 27 | Regents practice 12 (`rg-1-piecewise-dots-1`, `rg-1-piecewise-dots-2`, `rg-1-piecewise-dots-3`); worked examples 8 (`func-piecewise-graph`); skill names 3 (`found-inequality-graph`, `func-domain-range`, `func-piecewise-graph`); page words 2 (`gd-lab-open`, `gd-mark-open`); Learn lines 1 (`found-inequality-graph`); engine's graph words 1 (`GR_PHRASES`) |  |
|  | círculo abierto | 7 | engine messages 2 (`err-graph-line-numline`, `fin-graph-numline`); engine's graph words 2 (`src/engine.js`, `GR_PHRASES`); page words 2 (`gd-btn-open`, `gd-dot-open`); worked examples 1 (`found-inequality-graph`) |  |
| **closed circle (on a number line)** | punto cerrado | 45 | Regents practice 15 (`rg-1-domain-range-1`, `rg-1-domain-range-2`, `rg-1-domain-range-3`, +3 more); worked examples 15 (`func-graph-story`, `func-piecewise-graph`); practice pool 5 (`pool-func-domain-range-1`, `pool-func-domain-range-4`, `pool-func-graph-story-1`); page words 4 (`gd-btn-closed`, `gd-lab-closed`, `gd-mark-closed`, +1 more); Learn lines 2 (`func-domain-range`, `func-piecewise-graph`); engine's graph words 2 (`src/engine.js`, `GR_PHRASES`); engine messages 1 (`err-graph-line-numline`); skill names 1 (`func-piecewise-graph`) |  |
|  | círculo relleno | 2 | worked examples 2 (`found-inequality-graph`) |  |
|  | círculo cerrado | 1 | engine's graph words 1 (`GR_PHRASES`) |  |
| **coordinate grid** | cuadrícula | 96 | worked examples 42 (`found-plot-points`, `sys-graph-solve`, `func-graph-story`, +6 more); page words 28 (`ask-g-grid-point`, `ask-g-shaded`, `ask-g-line-on-grid`, +25 more); Regents practice 19 (`rg-1-graph-cross-point-1`, `rg-1-graph-cross-point-2`, `rg-1-graph-cross-point-3`, +16 more); Learn lines 2 (`found-plot-points`, `linf-slope-graph`); practice pool 2 (`pool-found-plot-points-4`, `pool-found-plot-points-7`); engine messages 1 (`err-graph-line-plot`); move names 1 (`plot`); skill names 1 (`found-plot-points`) |  |
|  | plano de coordenadas | 1 | skill names 1 (`found-plot-points`) |  |
| **like terms** | términos semejantes | 38 | page words 10 (`cm-combine-like-terms`, `verb-combine`, `verb-combine-in`, +7 more); Learn lines 9 (`found-combine-like-terms`, `num-add-sub-radicals`, `expr-add-sub-poly`, +5 more); skill names 8 (`found-combine-like-terms`, `expr-add-sub-poly`, `expr-binomial-product`, +2 more); mistake hints 6 (`combine-unlike`, `like-terms-exponent`, `elimination-alignment`, +1 more); glossary 3 (`like-terms`); engine messages 1 (`fin-simplify`); move names 1 (`combine-like-terms`); the glossary taps it too |  |
|  | términos que son del mismo tipo | 29 | worked examples 28 (`num-add-sub-radicals`, `expr-poly-standard-form`, `expr-add-sub-poly`, +8 more); move names 1 (`combine-like-terms`); the glossary taps it too |  |
|  | términos del mismo tipo | 9 | page words 5 (`lab-why-any-fb`, `fd-w-done`, `wm-nudge-combine`, +2 more); worked examples 3 (`expr-square-binomial`); move names 1 (`combine-like-terms`); the glossary taps it too |  |
| **greatest common factor (GCF)** | máximo factor común | 10 | skill names 4 (`found-gcf`, `expr-factor-gcf`, `expr-factor-completely`); Learn lines 3 (`found-gcf`, `expr-factor-completely`, `quad-factor-gcf`); practice pool 2 (`pool-expr-factor-gcf-4`, `pool-expr-factor-gcf-7`); worked examples 1 (`found-gcf`) |  |
|  | factor común (on its own) | 9 | skill names 5 (`expr-factor-gcf`, `quad-factor-gcf`, `quad-factor-a-not-1`); mistake hints 2 (`called-prime`); practice pool 1 (`pool-expr-factor-dos-4`); worked examples 1 (`lin-literal-coef`) |  |
| **both sides (of an equation)** | los dos lados | 238 | worked examples 179 (`found-inequality-graph`, `found-one-step-equation`, `found-percent-of`, +42 more); page words 28 (`cm-undo-add-sub`, `cm-undo-add-sub-term`, `cm-undo-mult-div`, +23 more); move names 15 (`undo-add-sub`, `undo-mult-div`, `flip-inequality`, +3 more); mistake hints 8 (`move-term-sign`, `divide-one-term`, `inequality-flip`, +3 more); Learn lines 4 (`found-one-step-equation`, `lin-vars-both-sides`, `lin-formula-rearrange`); engine messages 2 (`err-one-side`, `fin-literal-both`); skill names 2 (`lin-vars-both-sides`, `lin-ineq-flip`) |  |
|  | ambos lados | 11 | Learn lines 6 (`lin-vars-both-sides`, `lin-justify-steps`, `quad-factor-rearrange`, +3 more); skill names 4 (`lin-vars-both-sides`, `quad-sqrt-solve`, `quad-sqrt-binomial`, +1 more); mistake hints 1 (`move-term-sign`) |  |
| **at least** | al menos | 41 | practice pool 14 (`pool-found-inequality-graph-7`, `pool-lin-ineq-two-step-7`, `pool-lin-ineq-flip-1`, +11 more); Regents practice 8 (`rg-1-create-inequality-1`, `rg-1-system-create-ineq-1`, `rg-2-w2-story-inequality-1`, +5 more); check-up items 7 (`lin-ineq-create`, `lin-interpret-solution`, `sys-create-ineq`); worked examples 5 (`lin-ineq-create`, `lin-interpret-solution`, `sys-create-ineq`); Learn lines 3 (`lin-ineq-create`, `lin-ineq-compound`, `sys-create-ineq`); skill names 2 (`lin-ineq-create`, `quad-zero-product`); engine messages 1 (`fin-data-decimals`); warm-ups 1 (`inequality-words`) |  |
|  | por lo menos | 5 | mistake hints 3 (`inequality-words`); page words 1 (`mt-inequality-words`); word problems 1 (`word-3`) |  |
| **at most** | como máximo | 40 | practice pool 14 (`pool-found-inequality-graph-4`, `pool-lin-ineq-two-step-1`, `pool-lin-ineq-create-1`, +11 more); Regents practice 7 (`rg-1-create-inequality-2`, `rg-1-system-create-ineq-3`, `rg-3-w4-story-inequality-1`, +4 more); check-up items 5 (`lin-ineq-create`, `sys-create-ineq`); worked examples 5 (`found-inequality-graph`, `lin-ineq-create`, `lin-ineq-compound`, +1 more); Learn lines 2 (`lin-ineq-create`, `func-is-function`); mistake hints 2 (`inequality-words`); engine messages 1 (`problem-data-many`); page words 1 (`mt-inequality-words`); skill names 1 (`sys-create-ineq`); warm-ups 1 (`inequality-words`); word problems 1 (`word-4`) |  |
|  | a lo más | 3 | Regents practice 3 (`rg-1-quad-context-1`, `rg-1-quad-context-2`, `rg-1-quad-context-3`) |  |
|  | no más de | 2 | Learn lines 1 (`lin-ineq-create`); skill names 1 (`lin-ineq-create`) |  |
|  | a lo sumo | 1 | Learn lines 1 (`sys-create-ineq`) |  |
| **exponential decay** | decaimiento | 4 | page words 2 (`branch-exponential`, `core-ex-exponential`); skill names 2 (`exp-interpret-params`, `exp-write-context`) |  |
|  | decrecimiento | 4 | practice pool 4 (`pool-exp-interpret-params-4`, `pool-exp-write-context-7`, `pool-exp-write-context-8`) |  |
| **difference of squares** | diferencia de cuadrados | 3 | skill names 2 (`expr-factor-dos`); Learn lines 1 (`expr-factor-dos`) |  |
|  | diferencia de dos cuadrados | 1 | mistake hints 1 (`called-prime`) |  |
| **mean** | media | 69 | worked examples 27 (`stat-mean-median`, `stat-dot-plot-histogram`, `stat-five-number-iqr`, +3 more); practice pool 10 (`pool-stat-mean-median-17`, `pool-stat-mean-median-1`, `pool-stat-mean-median-4`, +6 more); Regents practice 9 (`rg-1-mean-mc-1`, `rg-1-mean-mc-2`, `rg-1-mean-mc-3`, +3 more); Learn lines 6 (`stat-mean-median`, `stat-std-dev`, `stat-shape-center`, +1 more); skill names 6 (`stat-mean-median`, `stat-std-dev`, `stat-shape-center`); glossary 3 (`mean`, `standard-deviation`); check-up items 2 (`stat-mean-median`); engine messages 2 (`cl-fin-center`, `dl-why-mean`); page words 2 (`ask-stat-mean`, `mt-mean-median-mixup`); mistake hints 1 (`mean-median-mixup`); move names 1 (`compute-statistic`) |  |
|  | promedio | 13 | practice pool 8 (`pool-lin-ineq-two-step-7`, `pool-lin-ineq-create-7`, `pool-lin-ineq-create-8`, +3 more); page words 4 (`ask-stat-mean`, `cl-r-outlier`, `cl-r-skewed`, +1 more); check-up items 1 (`lin-ineq-create`) |  |
| **interquartile range (IQR)** | rango intercuartil | 32 | worked examples 8 (`stat-shape-center`, `stat-compare-distributions`); Regents practice 6 (`rg-1-iqr-mc-1`, `rg-1-iqr-mc-2`, `rg-1-iqr-mc-3`, +3 more); practice pool 5 (`pool-stat-box-plot-1`, `pool-stat-box-plot-7`, `pool-stat-compare-distributions-1`, +1 more); Learn lines 3 (`stat-five-number-iqr`, `stat-shape-center`, `stat-compare-distributions`); glossary 3 (`interquartile-range`); skill names 3 (`stat-five-number-iqr`, `stat-shape-center`); mistake hints 2 (`iqr-vs-range`); engine messages 1 (`cl-fin-spread`); page words 1 (`mt-iqr-vs-range`); the glossary taps it too |  |
|  | rango intercuartílico | 4 | practice pool 2 (`pool-stat-five-number-iqr-1`, `pool-stat-five-number-iqr-7`); formula sheet 1 (`iqr`); page words 1 (`ask-stat-iqr`); the glossary taps it too |  |
|  | IQR | 1 | formula sheet 1 (`iqr`); the glossary taps it too |  |

## Checked: spelled one way (32)

Nothing to pick here, unless the one spelling is not the one your students know.

| Term | Spelling in the app | Times |
|---|---|---|
| slope | pendiente | 112 |
| slope-intercept form | forma pendiente-intersección | 2 |
| solid line | línea continua | 23 |
| number line | recta numérica | 36 |
| x-axis | eje x | 54 |
| y-axis | eje y | 61 |
| constant (term) | constante | 3 |
| leading coefficient | coeficiente principal | 2 |
| isolate (the letter) | despejar | 65 |
| inverse operation | operación opuesta | 4 |
| substitute | sustituir | 6 |
| greater than | mayor que | 10 |
| less than | menor que | 4 |
| inequality | desigualdad | 130 |
| sequence | sucesión | 96 |
| common difference | diferencia común | 15 |
| common ratio | razón común | 7 |
| standard form (of a polynomial or quadratic) | forma estándar | 12 |
| vertex form | forma de vértice | 15 |
| completing the square | completar el cuadrado | 19 |
| quadratic formula | fórmula cuadrática | 25 |
| zero product property | propiedad del producto cero | 1 |
| simplest radical form | forma radical más simple | 11 |
| range (of data or of a function) | rango | 51 |
| standard deviation | desviación estándar | 27 |
| outlier | valor atípico | 11 |
| box plot | diagrama de caja | 19 |
| dot plot | diagrama de puntos | 12 |
| scatter plot | diagrama de dispersión | 13 |
| line of best fit | recta de mejor ajuste | 17 |
| two-way table | tabla de doble entrada | 12 |
| graph (the noun) | gráfica | 233 |

Not in the Spanish words at all: greater than or equal to, less than or equal to.

Left out of the counts, because the words there are not the math term: `diag-q`, `qc-count`, `unl-q` (at most: a counter on the page, like "Tarjeta 1 de 10 como máximo"); `nick-lin-ineq-two-step` (range (of data or of a function): a nickname, "Rango seguro"). A teacher's pick of the math term does not change them.
