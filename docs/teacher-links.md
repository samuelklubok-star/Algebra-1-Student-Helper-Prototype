# Teacher links

<!-- Written by scripts/teacher-links.js from data/skills.json, src/problems.js and src/links.js. Do not edit by hand. -->

A teacher link opens the student page on a short set of problems: no account, no class list, nothing stored.
Add one of these to the page's address (after `?`, or after `&` when the address already has a `?`):

- `skill=<id>`: the problems of one skill, up to 10 (up to 3 skills, joined by commas).
- `standard=<code>`: the problems of the skills tagged with that NYS Algebra I standard, up to 10 (`A.REI.3` and `AI-A.REI.3` both work).
- `set=<id>,<id>,...`: these problems in this order, up to 12. In the teacher view, "Copy a link to this problem" gives one problem's link.
- `p=<problem>`: your own problem, typed as you would write it on the board. Repeat `p=` once for each problem
  (`?p=Solve%203x%20%2B%205%20%3D%2020&p=Factor%20x%5E2%20-%209`), up to 12, each at most 200 characters, in the order of
  the link. Each problem is written with `encodeURIComponent` (a `+` is `%2B`; a `+` typed by hand stays a plus, never a
  space). The page reads each one as "My own problem" does; one it can't read is left out, and one line tells the
  student how many were left out. A meaning question goes by its id (`set=`): typed into a link, its answer would
  be in the address. Your problems count as "custom" in class totals, like a problem a student types.
- `find=<id>`: "Find the mistake" on that skill: the page opens on a student's work with a slip in it, also when the skill
  is still locked for the student (up to 3 skills: the first opens, the others lead the list). The last column of "By
  skill" says which skills have one. A round never counts toward finishing a skill.

The easiest way to make any of these is on the teacher page (`/teacher`), under **Links for students**: **Make a link to
one skill**, or **Make a link to a standard, a worksheet or a unit**: pick a standard, paste problem ids or links, or
type a worksheet one problem per line (it says which lines the checker can't read before you share the link), add
your class code if you have one, and copy the link.

For example `/?standard=A.REI.3`, or `/?class=K7M2QX&skill=lin-distribute` with a class code. The set shows on
Practice as "From your teacher" and the first problem opens on the sheet. When a link has more than one of these,
the first in the order `set`, `p`, `skill`, `standard`, `find` is used. A link the page cannot use opens the page as usual
with one line saying so.

**Class pacing.** Add `unit=<unit>` to any of these, or use it alone (`/?unit=quadratics`, or
`/?class=K7M2QX&unit=quadratics` with a class code). Each student's "Next on your path", today's quest and
"Today's session" then pick skills of that unit. When the unit's skills need others first, they pick the skills under
them, nearest first; when nothing is left in the unit, the usual path, with one line saying why. The skill tree tab
opens on the unit when the student has a skill there to practice now, and the other units say "Your class is on …"
but stay open: nothing is locked. With `set`, `p`, `skill` or `standard` too, the link's problems are the Practice
list and the unit steers the path. A unit the page does not know shows one line, and the page works as usual.
Nothing about it is stored. Only students who open a link with `unit=` follow the unit: one who joins with the class
code alone does not, so share the link with the unit in place of the plain join link. "Make a link to a standard, a
worksheet or a unit" has a "Unit" picker for it, and the choice "A unit only" for a link that sets nothing else.

**Sound off.** The app's soft sounds start off, and a student can turn them on under "Display". Add `sound=off` to any of
these, or to the join link (`/?class=K7M2QX&sound=off`), and they stay off for everyone who opens it: "Display" says so.
"Make a link to a standard, a worksheet or a unit" has a "Keep sound off" box for it. "Read aloud" is a student's own
press on a button and is not changed.

## On the core page (version 1)

The student page with core mode on (`dist/standalone.html`; `dist/full.html` is the full page, which works as above)
reads the same keys with the same `src/links.js`, and lands as version 1 did: a set line ("Problem 2 of 5 from your
teacher"), "All problems" with each problem's status, Next walking the set and an end screen with the card for the teacher,
in place of the "From your teacher" topic. Where the two pages read a link differently:

- **Where the link is.** The full page reads the query only. The core page reads the query, or the part after `#` when the
  query holds none of the keys (a host that passes only the hash), never a mix; a link that arrives after `#` later is
  offered as a new set, and the student's lines are kept.
- **Several kinds in one link.** The full page uses the first of `set`, `p`, `skill`, `standard`. The core page numbers
  `set=` (which may repeat) and `p=` together in the order their keys appear, up to 10 problems; `skill=` with a set names
  the set's skill. With no set and no `p=`, one `skill=` is that skill's whole list in the page's own order (easiest
  first, plain before a story), and several skills or a `standard=` open their problems as a set.
- **A problem it can't use.** The full page leaves it out and says how many; the core page keeps its place as "do this one
  on paper", so the teacher's numbering never moves. The full page opens the same typed problem once; the core page
  keeps each place.
- **Your own problems (`p=`).** The core page takes at most 8, each at most 120 characters, keeps your words as
  typed (the full page adds "Solve" or "Simplify" in front of a problem with no verb), and also refuses a sentence, a
  name or markup (only math and the words of a problem ride in a link) and a classification question (by its id only).
- **Keys only the core page reads.** `from=<n>` (start at problem n, at most 30), `example=1` (a worked example of the set's
  skill first, checked against every problem of the set), `text=large` or `text=xl` (large text for the visit), and
  `lang=` after `#` too. `class=` works on both pages; `unit=` only on the full page (`dist/full.html`): the core page
  has no path for a unit to steer, so it opens as usual and the teacher view's copied links leave `unit=` out.
- **The teacher view.** On the core page a link with `set`, `skill`, `standard` or `p` never turns the teacher view on,
  even with `teacher=1`; on the full page `&teacher=1` turns it on, as the printables need.

## By unit

| Unit | Link | Also accepted | Skills |
| --- | --- | --- | --- |
| Ground work (grades 6–8) | `?unit=foundations` | `foundation`, `ground`, `ground-work`, `ground-work-grades-6-8` | 21 |
| Numbers and roots | `?unit=number` | `numbers`, `radicals`, `numbers-and-roots` | 7 |
| Expressions and polynomials | `?unit=expressions` | `expression`, `polynomials`, `expressions-and-polynomials` | 16 |
| Equations and inequalities | `?unit=linear-equations` | `equations`, `inequalities`, `equations-and-inequalities` | 15 |
| Systems | `?unit=systems` | `system` | 10 |
| Functions | `?unit=functions` | `function` | 16 |
| Lines and graphs | `?unit=linear-functions` | `lines`, `linear-function`, `lines-and-graphs` | 9 |
| Growth and decay | `?unit=exponential` | `exponentials`, `growth-and-decay` | 9 |
| Patterns and sequences | `?unit=sequences` | `sequence`, `patterns-and-sequences` | 6 |
| Quadratics | `?unit=quadratics` | `quadratic` | 18 |
| Data and statistics | `?unit=statistics` | `stats`, `data`, `data-and-statistics` | 14 |

Capitals, spaces and other marks do not matter, so each name in the first column works too (`?unit=Linear%20Equations`
is `linear-equations`, `?unit=Lines%20and%20graphs` is `linear-functions`).

## By standard

| Standard | What it covers | Link | Skills | Problems |
| --- | --- | --- | --- | --- |
| AI-N.RN.3a | Operations and equivalent forms with rational numbers and square roots | `?standard=N.RN.3a` | 5 | 10 |
| AI-N.RN.3b | Categorize sums and products of rational and irrational numbers | `?standard=N.RN.3b` | 1 | 10 |
| AI-N.Q.1 | Units and scale | `?standard=N.Q.1` | 4 | 10 |
| AI-N.Q.3 | Level of accuracy | `?standard=N.Q.3` | 3 | 10 |
| AI-A.SSE.1 | Interpret expressions in context | `?standard=A.SSE.1` | 1 | 9 |
| AI-A.SSE.1a | Standard form; terms, coefficients, degree, leading coefficient, constant term | `?standard=A.SSE.1a` | 2 | 10 |
| AI-A.SSE.1b | View parts of an expression as one entity | `?standard=A.SSE.1b` | 3 | 10 |
| AI-A.SSE.2 | Use structure to rewrite; factoring | `?standard=A.SSE.2` | 7 | 10 |
| AI-A.SSE.3c | Exponent properties for exponential expressions | `?standard=A.SSE.3c` | 1 | 9 |
| AI-A.APR.1 | Add, subtract and multiply polynomials | `?standard=A.APR.1` | 7 | 10 |
| AI-A.APR.3 | Zeros from factors, including cubics with the factors given | `?standard=A.APR.3` | 1 | 9 |
| AI-A.CED.1 | One-variable equations and inequalities from context | `?standard=A.CED.1` | 4 | 10 |
| AI-A.CED.2 | Two-variable equations and linear inequalities from context | `?standard=A.CED.2` | 5 | 10 |
| AI-A.CED.3 | Constraints and viability | `?standard=A.CED.3` | 4 | 10 |
| AI-A.CED.4 | Rearrange formulas | `?standard=A.CED.4` | 1 | 9 |
| AI-A.REI.1a | Explain each step | `?standard=A.REI.1a` | 1 | 9 |
| AI-A.REI.3 | Linear equations and inequalities, including letter coefficients | `?standard=A.REI.3` | 10 | 10 |
| AI-A.REI.4a | Completing the square | `?standard=A.REI.4a` | 3 | 10 |
| AI-A.REI.4b | Solve quadratics by inspection, square roots, factoring, completing the square, the formula or graphing; recognize no real solutions | `?standard=A.REI.4b` | 12 | 10 |
| AI-A.REI.6a | Linear systems, algebraically and by graphing | `?standard=A.REI.6a` | 5 | 10 |
| AI-A.REI.7a | A linear-quadratic system | `?standard=A.REI.7a` | 2 | 10 |
| AI-A.REI.10 | A graph is the set of solutions | `?standard=A.REI.10` | 5 | 10 |
| AI-A.REI.11 | f(x) = g(x) from intersections or tables | `?standard=A.REI.11` | 2 | 10 |
| AI-A.REI.12 | Linear inequalities in two variables as half-planes, and systems of them | `?standard=A.REI.12` | 3 | 10 |
| AI-F.IF.1 | Function, domain, range | `?standard=F.IF.1` | 2 | 10 |
| AI-F.IF.2 | Function notation and evaluation | `?standard=F.IF.2` | 4 | 10 |
| AI-F.IF.3 | Sequences as functions | `?standard=F.IF.3` | 6 | 10 |
| AI-F.IF.4 | Key features of graphs and tables in context | `?standard=F.IF.4` | 5 | 10 |
| AI-F.IF.5 | Domain from a graph or a context | `?standard=F.IF.5` | 3 | 10 |
| AI-F.IF.6 | Average rate of change | `?standard=F.IF.6` | 3 | 10 |
| AI-F.IF.7a | Graph linear, quadratic and exponential functions | `?standard=F.IF.7a` | 5 | 10 |
| AI-F.IF.7b | Graph square root, piecewise, step and absolute value functions | `?standard=F.IF.7b` | 2 | 10 |
| AI-F.IF.8a | Zeros, max/min and symmetry of a quadratic by an algebraic process | `?standard=F.IF.8a` | 4 | 10 |
| AI-F.IF.9 | Compare two functions shown in different ways | `?standard=F.IF.9` | 2 | 10 |
| AI-F.BF.1a | Function from a context | `?standard=F.BF.1a` | 4 | 10 |
| AI-F.BF.3a | f(x) + k, k·f(x), f(x + k) | `?standard=F.BF.3a` | 4 | 10 |
| AI-F.LE.1a | Equal differences vs. equal factors | `?standard=F.LE.1a` | 3 | 10 |
| AI-F.LE.1b | Constant rate (linear) | `?standard=F.LE.1b` | 2 | 10 |
| AI-F.LE.1c | Constant percent rate (exponential) | `?standard=F.LE.1c` | 2 | 10 |
| AI-F.LE.2 | Build linear or exponential functions from a graph, a description or two pairs | `?standard=F.LE.2` | 4 | 10 |
| AI-F.LE.3 | Exponential eventually exceeds linear and polynomial | `?standard=F.LE.3` | 1 | 9 |
| AI-F.LE.5 | Interpret parameters in context | `?standard=F.LE.5` | 2 | 10 |
| AI-S.ID.1 | Dot plots, histograms, box plots | `?standard=S.ID.1` | 2 | 10 |
| AI-S.ID.2 | Center and spread, including sample standard deviation | `?standard=S.ID.2` | 5 | 10 |
| AI-S.ID.3 | Shape, center, spread and outliers in context | `?standard=S.ID.3` | 2 | 10 |
| AI-S.ID.5 | Two-way tables and relative frequencies | `?standard=S.ID.5` | 2 | 10 |
| AI-S.ID.6 | Scatter plots | `?standard=S.ID.6` | 1 | 9 |
| AI-S.ID.6a | Fit a function (linear regression) | `?standard=S.ID.6a` | 1 | 9 |
| AI-S.ID.7 | Interpret slope and intercept | `?standard=S.ID.7` | 1 | 9 |
| AI-S.ID.8 | Correlation coefficient | `?standard=S.ID.8` | 1 | 9 |
| AI-S.ID.9 | Correlation vs. causation | `?standard=S.ID.9` | 1 | 9 |

## By skill

### foundations

| Skill | Link | Problems | Find the mistake |
| --- | --- | --- | --- |
| Add and subtract integers | `?skill=found-integer-add-sub` | 9 |  |
| Multiply and divide integers | `?skill=found-integer-mult-div` | 9 |  |
| Plot and read points on a number line and the coordinate plane | `?skill=found-plot-points` | 9 |  |
| Use inequality symbols and graph a simple inequality on a number line | `?skill=found-inequality-graph` | 9 | `?find=found-inequality-graph` |
| Find the greatest common factor and use it to simplify a fraction | `?skill=found-gcf` | 9 |  |
| Add and subtract fractions with unlike denominators | `?skill=found-fraction-add-sub` | 10 |  |
| Multiply and divide fractions | `?skill=found-fraction-mult-div` | 9 |  |
| Evaluate whole-number powers, including negative bases | `?skill=found-powers` | 9 |  |
| Find square roots of perfect squares | `?skill=found-perfect-square-roots` | 9 |  |
| Classify a number as rational or irrational | `?skill=found-classify-rational` | 10 |  |
| Use the order of operations on a numerical expression | `?skill=found-order-of-operations` | 9 | `?find=found-order-of-operations` |
| Evaluate an algebraic expression for given values | `?skill=found-evaluate-expression` | 9 | `?find=found-evaluate-expression` |
| Translate a verbal phrase into an algebraic expression | `?skill=found-write-expression` | 9 | `?find=found-write-expression` |
| Read a term: 3x means 3 copies of x | `?skill=found-term-meaning` | 9 | `?find=found-term-meaning` |
| Combine like terms in a linear expression | `?skill=found-combine-like-terms` | 10 | `?find=found-combine-like-terms` |
| Distribute a positive number over a sum or difference | `?skill=found-distribute` | 10 |  |
| Distribute a negative number over a sum or difference | `?skill=found-distribute-negative` | 10 |  |
| Solve a one-step linear equation | `?skill=found-one-step-equation` | 10 |  |
| Find a unit rate from a ratio or a table | `?skill=found-unit-rate` | 9 |  |
| Find a percent of a number or the whole from a part | `?skill=found-percent-of` | 9 |  |
| Apply a percent increase or decrease with a multiplier | `?skill=found-percent-change` | 9 |  |

### number

| Skill | Link | Problems | Find the mistake |
| --- | --- | --- | --- |
| Convert units using conversion factors | `?skill=num-unit-conversion` | 9 |  |
| Choose a sensible level of accuracy when reporting an answer | `?skill=num-accuracy` | 9 | `?find=num-accuracy` |
| Simplify the square root of a whole number | `?skill=num-simplify-sqrt` | 9 |  |
| Add and subtract square roots | `?skill=num-add-sub-radicals` | 9 | `?find=num-add-sub-radicals` |
| Multiply and divide square roots | `?skill=num-mult-div-radicals` | 9 |  |
| Rationalize a denominator of the form a/√b | `?skill=num-rationalize` | 9 |  |
| Classify a sum or product of rational and irrational numbers | `?skill=num-classify-sum-product` | 10 |  |

### expressions

| Skill | Link | Problems | Find the mistake |
| --- | --- | --- | --- |
| Write a polynomial in standard form and name its parts | `?skill=expr-poly-standard-form` | 10 | `?find=expr-poly-standard-form` |
| Interpret the parts of an expression in a real-world context | `?skill=expr-interpret-context` | 9 |  |
| Add and subtract polynomials | `?skill=expr-add-sub-poly` | 10 | `?find=expr-add-sub-poly` |
| Multiply monomials using the product rule | `?skill=expr-mult-monomials` | 10 | `?find=expr-mult-monomials` |
| Raise a monomial to a power | `?skill=expr-power-monomial` | 10 | `?find=expr-power-monomial` |
| Divide monomials and use the zero exponent | `?skill=expr-divide-monomials` | 10 | `?find=expr-divide-monomials` |
| Multiply a polynomial by a monomial | `?skill=expr-mono-times-poly` | 10 | `?find=expr-mono-times-poly` |
| Multiply two binomials | `?skill=expr-binomial-product` | 10 | `?find=expr-binomial-product` |
| Square a binomial | `?skill=expr-square-binomial` | 10 | `?find=expr-square-binomial` |
| Multiply a binomial by a trinomial | `?skill=expr-poly-product` | 10 | `?find=expr-poly-product` |
| Factor out the greatest common factor | `?skill=expr-factor-gcf` | 9 | `?find=expr-factor-gcf` |
| Factor a trinomial x² + bx + c | `?skill=expr-factor-trinomial` | 10 |  |
| Factor a difference of two squares | `?skill=expr-factor-dos` | 10 | `?find=expr-factor-dos` |
| Factor completely: take out the GCF, then factor what is left | `?skill=expr-factor-completely` | 9 |  |
| Factor by treating x² (or another expression) as one quantity | `?skill=expr-factor-structure` | 9 |  |
| Rewrite an exponential expression using exponent rules | `?skill=expr-exp-rewrite` | 9 |  |

### linear-equations

| Skill | Link | Problems | Find the mistake |
| --- | --- | --- | --- |
| Solve a two-step linear equation | `?skill=lin-two-step` | 10 | `?find=lin-two-step` |
| Solve a linear equation that needs like terms combined first | `?skill=lin-combine-first` | 10 | `?find=lin-combine-first` |
| Solve a linear equation that needs the distributive property | `?skill=lin-distribute` | 10 | `?find=lin-distribute` |
| Solve a linear equation with variables on both sides | `?skill=lin-vars-both-sides` | 10 | `?find=lin-vars-both-sides` |
| Solve a linear equation with fraction or decimal coefficients | `?skill=lin-fractions-decimals` | 10 | `?find=lin-fractions-decimals` |
| Recognize a linear equation with no solution or infinitely many solutions | `?skill=lin-special-cases` | 10 | `?find=lin-special-cases` |
| Justify each step of solving an equation with a property | `?skill=lin-justify-steps` | 9 | `?find=lin-justify-steps` |
| Write a one-variable linear equation for a real-world situation | `?skill=lin-create-equation` | 10 | `?find=lin-create-equation` |
| Solve a two-step linear inequality | `?skill=lin-ineq-two-step` | 10 | `?find=lin-ineq-two-step` |
| Solve a linear inequality that requires reversing the sign | `?skill=lin-ineq-flip` | 10 | `?find=lin-ineq-flip` |
| Write a one-variable linear inequality for a real-world situation | `?skill=lin-ineq-create` | 10 | `?find=lin-ineq-create` |
| Interpret the solution of an equation or inequality in context | `?skill=lin-interpret-solution` | 9 | `?find=lin-interpret-solution` |
| Rewrite a formula or a two-variable equation to solve for a given variable | `?skill=lin-formula-rearrange` | 9 | `?find=lin-formula-rearrange` |
| Solve a linear equation whose coefficients are letters | `?skill=lin-literal-coef` | 9 | `?find=lin-literal-coef` |
| Solve a compound inequality (and / or) [enrichment] | `?skill=lin-ineq-compound` | 10 | `?find=lin-ineq-compound` |

### systems

| Skill | Link | Problems | Find the mistake |
| --- | --- | --- | --- |
| Solve a system of two linear equations by graphing | `?skill=sys-graph-solve` | 9 | `?find=sys-graph-solve` |
| Solve a system of linear equations by substitution | `?skill=sys-substitution` | 10 | `?find=sys-substitution` |
| Solve a system of linear equations by elimination | `?skill=sys-elimination` | 10 | `?find=sys-elimination` |
| Determine whether a linear system has one, no, or infinitely many solutions | `?skill=sys-number-of-solutions` | 10 | `?find=sys-number-of-solutions` |
| Write a system of linear equations for a real-world situation | `?skill=sys-create` | 9 |  |
| Write a linear inequality or a system of linear inequalities in two variables for a real-world situation | `?skill=sys-create-ineq` | 9 |  |
| Graph a linear inequality in two variables | `?skill=sys-ineq-graph` | 9 | `?find=sys-ineq-graph` |
| Graph a system of linear inequalities and identify its solution region | `?skill=sys-ineq-system-graph` | 9 | `?find=sys-ineq-system-graph` |
| Solve f(x) = g(x) using the intersection of two graphs or a table | `?skill=sys-intersect-solve` | 9 | `?find=sys-intersect-solve` |
| Solve a linear-quadratic system algebraically | `?skill=sys-linquad-solve` | 9 | `?find=sys-linquad-solve` |

### functions

| Skill | Link | Problems | Find the mistake |
| --- | --- | --- | --- |
| Decide whether a relation is a function | `?skill=func-is-function` | 9 |  |
| Evaluate a function at a given input from a rule, table, or graph | `?skill=func-evaluate` | 9 | `?find=func-evaluate` |
| Interpret a function notation statement in context | `?skill=func-interpret-notation` | 9 |  |
| State the domain and range from points, a table, or a graph | `?skill=func-domain-range` | 9 | `?find=func-domain-range` |
| Choose an appropriate domain for a function in context | `?skill=func-domain-context` | 9 |  |
| Identify intercepts and where a function is positive or negative | `?skill=func-intercepts-sign` | 9 | `?find=func-intercepts-sign` |
| Identify where a function increases or decreases and its maximum or minimum | `?skill=func-increase-decrease` | 9 | `?find=func-increase-decrease` |
| Sketch or choose a graph that matches a description of a situation | `?skill=func-graph-story` | 9 |  |
| Calculate and interpret average rate of change over an interval | `?skill=func-avg-rate` | 10 | `?find=func-avg-rate` |
| Compare properties of two functions shown in different ways | `?skill=func-compare` | 9 |  |
| Graph absolute value and square root functions and show key features | `?skill=func-graph-abs-sqrt` | 9 | `?find=func-graph-abs-sqrt` |
| Evaluate a piecewise function, including a step function | `?skill=func-piecewise` | 10 | `?find=func-piecewise` |
| Graph a piecewise function, including a step function | `?skill=func-piecewise-graph` | 9 | `?find=func-piecewise-graph` |
| Describe the effect of f(x) + k on a graph and find k | `?skill=func-transform-vertical` | 10 |  |
| Describe the effect of f(x + k) on a graph | `?skill=func-transform-horizontal` | 10 | `?find=func-transform-horizontal` |
| Describe the effect of k·f(x) on a graph | `?skill=func-transform-stretch` | 10 | `?find=func-transform-stretch` |

### linear-functions

| Skill | Link | Problems | Find the mistake |
| --- | --- | --- | --- |
| Find the slope of a line from its graph | `?skill=linf-slope-graph` | 9 |  |
| Find the slope (rate of change) from two points or a table | `?skill=linf-slope-points` | 9 | `?find=linf-slope-points` |
| Graph a line from slope-intercept form | `?skill=linf-graph-slope-intercept` | 9 | `?find=linf-graph-slope-intercept` |
| Recognize zero and undefined slope and graph horizontal and vertical lines | `?skill=linf-horizontal-vertical` | 9 | `?find=linf-horizontal-vertical` |
| Check whether an ordered pair is a solution of an equation, an inequality, or a system | `?skill=linf-point-on-line` | 9 | `?find=linf-point-on-line` |
| Find the intercepts of a line and use them to graph it | `?skill=linf-graph-intercepts` | 9 | `?find=linf-graph-intercepts` |
| Write the equation of a line from its slope and a point, or from two points | `?skill=linf-write-equation` | 9 | `?find=linf-write-equation` |
| Interpret the slope and y-intercept of a linear function in context | `?skill=linf-interpret` | 9 |  |
| Write and use a linear function to model a situation | `?skill=linf-model` | 9 |  |

### exponential

| Skill | Link | Problems | Find the mistake |
| --- | --- | --- | --- |
| Decide whether a table shows a linear or an exponential function | `?skill=exp-linear-or-exp-table` | 9 |  |
| Decide whether a situation is linear or exponential from its description | `?skill=exp-linear-or-exp-context` | 9 |  |
| Identify the starting amount, growth or decay factor, and percent rate in a(b)^x | `?skill=exp-interpret-params` | 9 | `?find=exp-interpret-params` |
| Evaluate an exponential function or model for a given input | `?skill=exp-evaluate` | 10 | `?find=exp-evaluate` |
| Write an exponential function from a description | `?skill=exp-write-context` | 10 | `?find=exp-write-context` |
| Graph an exponential function and identify its key features | `?skill=exp-graph` | 9 | `?find=exp-graph` |
| Write an exponential function from a table, a graph, or two points | `?skill=exp-write-points` | 10 | `?find=exp-write-points` |
| Solve an exponential equation in context using a table or graph | `?skill=exp-solve-table-graph` | 9 |  |
| Show that exponential growth eventually exceeds linear and quadratic growth | `?skill=exp-compare-growth` | 9 |  |

### sequences

| Skill | Link | Problems | Find the mistake |
| --- | --- | --- | --- |
| Read subscript notation and identify an arithmetic or geometric sequence | `?skill=seq-identify-type` | 9 | `?find=seq-identify-type` |
| Find a term of an arithmetic sequence from its explicit formula | `?skill=seq-arith-term` | 9 | `?find=seq-arith-term` |
| Write an explicit formula for an arithmetic sequence | `?skill=seq-arith-write` | 9 | `?find=seq-arith-write` |
| Find the term number of a given value in an arithmetic sequence | `?skill=seq-arith-find-n` | 9 | `?find=seq-arith-find-n` |
| Find a term of a geometric sequence from its explicit formula | `?skill=seq-geom-term` | 9 | `?find=seq-geom-term` |
| Write an explicit formula for a geometric sequence | `?skill=seq-geom-write` | 9 | `?find=seq-geom-write` |

### quadratics

| Skill | Link | Problems | Find the mistake |
| --- | --- | --- | --- |
| Solve a factored quadratic equation using the zero product property | `?skill=quad-zero-product` | 10 | `?find=quad-zero-product` |
| Solve x² + bx + c = 0 by factoring | `?skill=quad-factor-solve` | 10 | `?find=quad-factor-solve` |
| Solve a quadratic by factoring after moving all terms to one side | `?skill=quad-factor-rearrange` | 10 | `?find=quad-factor-rearrange` |
| Solve a quadratic by factoring out a common factor first | `?skill=quad-factor-gcf` | 10 | `?find=quad-factor-gcf` |
| Factor and solve ax² + bx + c = 0 when a is not 1 and there is no common factor [enrichment] | `?skill=quad-factor-a-not-1` | 10 | `?find=quad-factor-a-not-1` |
| Connect zeros, factors, and x-intercepts of a quadratic function | `?skill=quad-zeros-factors` | 9 | `?find=quad-zeros-factors` |
| Solve x² = k by taking square roots (±) | `?skill=quad-sqrt-solve` | 10 | `?find=quad-sqrt-solve` |
| Solve (x − p)² = q by taking square roots | `?skill=quad-sqrt-binomial` | 10 | `?find=quad-sqrt-binomial` |
| Solve a quadratic equation by completing the square | `?skill=quad-complete-square` | 10 | `?find=quad-complete-square` |
| Identify a, b, and c and solve with the quadratic formula when the answers are rational | `?skill=quad-formula-rational` | 10 | `?find=quad-formula-rational` |
| Solve with the quadratic formula when the answers are irrational | `?skill=quad-formula-irrational` | 10 | `?find=quad-formula-irrational` |
| Use the discriminant to find the number of real solutions | `?skill=quad-discriminant` | 9 | `?find=quad-discriminant` |
| Find the axis of symmetry and the vertex from standard form | `?skill=quad-axis-vertex` | 9 | `?find=quad-axis-vertex` |
| Read the vertex and whether it is a maximum or minimum from vertex form | `?skill=quad-vertex-form-read` | 9 |  |
| Rewrite a quadratic function in vertex form by completing the square | `?skill=quad-vertex-form-convert` | 9 | `?find=quad-vertex-form-convert` |
| Graph a quadratic function and label its key features | `?skill=quad-graph-features` | 9 | `?find=quad-graph-features` |
| Interpret the vertex, zeros and y-intercept of a quadratic model in context | `?skill=quad-interpret-context` | 9 |  |
| Write a quadratic equation or function for a real-world situation | `?skill=quad-create-equation` | 9 | `?find=quad-create-equation` |

### statistics

| Skill | Link | Problems | Find the mistake |
| --- | --- | --- | --- |
| Make and read a dot plot or histogram | `?skill=stat-dot-plot-histogram` | 9 | `?find=stat-dot-plot-histogram` |
| Find the mean and median of a data set | `?skill=stat-mean-median` | 10 | `?find=stat-mean-median` |
| Find the five-number summary and interquartile range | `?skill=stat-five-number-iqr` | 9 | `?find=stat-five-number-iqr` |
| Make and read a box plot | `?skill=stat-box-plot` | 9 | `?find=stat-box-plot` |
| Find and interpret sample standard deviation with technology | `?skill=stat-std-dev` | 9 | `?find=stat-std-dev` |
| Choose center and spread based on shape and outliers | `?skill=stat-shape-center` | 9 |  |
| Compare two data distributions in context | `?skill=stat-compare-distributions` | 9 |  |
| Complete a two-way table and find joint and marginal relative frequencies | `?skill=stat-two-way-table` | 9 |  |
| Find conditional relative frequencies and identify an association | `?skill=stat-conditional-association` | 9 |  |
| Make a scatter plot and describe the association | `?skill=stat-scatter-association` | 9 |  |
| Find a linear regression line with technology and use it to predict | `?skill=stat-regression-line` | 9 |  |
| Interpret the slope and intercept of a linear model in context | `?skill=stat-interpret-slope-intercept` | 9 |  |
| Find and interpret the correlation coefficient | `?skill=stat-correlation-r` | 9 |  |
| Distinguish correlation from causation | `?skill=stat-correlation-causation` | 9 |  |
