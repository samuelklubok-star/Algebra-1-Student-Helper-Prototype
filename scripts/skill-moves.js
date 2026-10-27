/*
 * The moves each skill uses (small steps, part 1), by skill id. Move ids are data/moves.json. Run
 * `node scripts/skill-moves.js` to write them into data/skills.json (the `moves` field of every skill); edit the
 * table here, not the JSON by hand. scripts/check-skills.js checks that every skill has at least one move and
 * every move id exists.
 */
const fs = require('fs');
const path = require('path');

const MOVES = {
  'found-integer-add-sub': ['add-signed'],
  'found-integer-mult-div': ['multiply-signed'],
  'found-plot-points': ['plot'],
  'found-inequality-graph': ['graph', 'compare'],
  'found-gcf': ['factor', 'simplify-number'],
  'found-fraction-add-sub': ['simplify-number', 'add-signed'],
  'found-fraction-mult-div': ['multiply-signed', 'simplify-number'],
  'found-powers': ['power'],
  'found-perfect-square-roots': ['square-root'],
  'found-classify-rational': ['classify'],
  'found-order-of-operations': ['simplify-number', 'power', 'multiply-signed', 'add-signed'],
  'found-evaluate-expression': ['substitute', 'simplify-number'],
  'found-write-expression': ['write-equation'],
  'found-term-meaning': ['combine-like-terms'],
  'found-combine-like-terms': ['combine-like-terms'],
  'found-distribute': ['distribute'],
  'found-distribute-negative': ['distribute'],
  'found-one-step-equation': ['undo-add-sub', 'undo-mult-div'],
  'found-unit-rate': ['unit-rate'],
  'found-percent-of': ['percent-decimal', 'multiply-signed'],
  'found-percent-change': ['percent-decimal', 'multiply-signed'],
  'num-unit-conversion': ['multiply-signed', 'unit-rate'],
  'num-accuracy': ['simplify-number'],
  'num-simplify-sqrt': ['square-root', 'factor'],
  'num-add-sub-radicals': ['combine-like-terms', 'square-root'],
  'num-mult-div-radicals': ['square-root', 'multiply-signed'],
  'num-rationalize': ['square-root', 'multiply-signed'],
  'num-classify-sum-product': ['classify'],
  'expr-poly-standard-form': ['combine-like-terms', 'rewrite-form'],
  'expr-interpret-context': ['interpret'],
  'expr-add-sub-poly': ['distribute', 'combine-like-terms'],
  'expr-mult-monomials': ['exponent-rule'],
  'expr-power-monomial': ['exponent-rule', 'power'],
  'expr-divide-monomials': ['exponent-rule'],
  'expr-mono-times-poly': ['distribute', 'exponent-rule'],
  'expr-binomial-product': ['distribute', 'combine-like-terms'],
  'expr-square-binomial': ['distribute', 'combine-like-terms'],
  'expr-poly-product': ['distribute', 'combine-like-terms'],
  'expr-factor-gcf': ['factor'],
  'expr-factor-trinomial': ['factor'],
  'expr-factor-dos': ['factor'],
  'expr-factor-completely': ['factor'],
  'expr-factor-structure': ['factor', 'substitute'],
  'expr-exp-rewrite': ['exponent-rule', 'rewrite-form'],
  'lin-two-step': ['undo-add-sub', 'undo-mult-div'],
  'lin-combine-first': ['combine-like-terms', 'undo-add-sub', 'undo-mult-div'],
  'lin-distribute': ['distribute', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div'],
  'lin-vars-both-sides': ['undo-add-sub', 'combine-like-terms', 'undo-mult-div'],
  'lin-fractions-decimals': ['clear-fractions', 'undo-add-sub', 'undo-mult-div'],
  'lin-special-cases': ['undo-add-sub', 'classify'],
  'lin-justify-steps': ['undo-add-sub', 'undo-mult-div', 'interpret'],
  'lin-create-equation': ['write-equation', 'undo-add-sub', 'undo-mult-div'],
  'lin-ineq-two-step': ['undo-add-sub', 'undo-mult-div'],
  'lin-ineq-flip': ['undo-mult-div', 'flip-inequality'],
  'lin-ineq-create': ['write-equation', 'undo-add-sub', 'undo-mult-div'],
  'lin-interpret-solution': ['interpret'],
  'lin-formula-rearrange': ['undo-add-sub', 'undo-mult-div'],
  'lin-literal-coef': ['undo-add-sub', 'undo-mult-div', 'factor'],
  'lin-ineq-compound': ['undo-add-sub', 'undo-mult-div', 'flip-inequality'],
  'sys-graph-solve': ['graph'],
  'sys-substitution': ['substitute', 'undo-add-sub', 'undo-mult-div'],
  'sys-elimination': ['add-equations', 'undo-mult-div', 'substitute'],
  'sys-number-of-solutions': ['classify', 'compare'],
  'sys-create': ['write-equation'],
  'sys-create-ineq': ['write-equation'],
  'sys-ineq-graph': ['graph'],
  'sys-ineq-system-graph': ['graph'],
  'sys-intersect-solve': ['graph', 'read-table'],
  'sys-linquad-solve': ['substitute', 'factor', 'zero-product'],
  'func-is-function': ['classify'],
  'func-evaluate': ['substitute', 'simplify-number'],
  'func-interpret-notation': ['interpret'],
  'func-domain-range': ['graph', 'read-table'],
  'func-domain-context': ['interpret'],
  'func-intercepts-sign': ['graph'],
  'func-increase-decrease': ['graph'],
  'func-graph-story': ['graph', 'interpret'],
  'func-avg-rate': ['substitute', 'simplify-number'],
  'func-compare': ['compare'],
  'func-graph-abs-sqrt': ['graph', 'read-table'],
  'func-piecewise': ['substitute', 'compare'],
  'func-piecewise-graph': ['graph'],
  'func-transform-vertical': ['graph', 'compare'],
  'func-transform-horizontal': ['graph', 'compare'],
  'func-transform-stretch': ['graph', 'compare'],
  'linf-slope-graph': ['graph', 'unit-rate'],
  'linf-slope-points': ['substitute', 'simplify-number'],
  'linf-graph-slope-intercept': ['plot', 'graph'],
  'linf-horizontal-vertical': ['graph', 'classify'],
  'linf-point-on-line': ['substitute', 'check-answer'],
  'linf-graph-intercepts': ['substitute', 'plot'],
  'linf-write-equation': ['substitute', 'undo-add-sub'],
  'linf-interpret': ['interpret'],
  'linf-model': ['write-equation', 'substitute'],
  'exp-linear-or-exp-table': ['read-table', 'classify'],
  'exp-linear-or-exp-context': ['classify'],
  'exp-interpret-params': ['interpret', 'percent-decimal'],
  'exp-evaluate': ['substitute', 'power'],
  'exp-write-context': ['write-equation', 'percent-decimal'],
  'exp-graph': ['graph', 'substitute'],
  'exp-write-points': ['substitute', 'undo-mult-div'],
  'exp-solve-table-graph': ['read-table', 'graph'],
  'exp-compare-growth': ['compare', 'read-table'],
  'seq-identify-type': ['classify', 'compare'],
  'seq-arith-term': ['substitute', 'simplify-number'],
  'seq-arith-write': ['write-equation', 'rewrite-form'],
  'seq-arith-find-n': ['substitute', 'undo-add-sub', 'undo-mult-div'],
  'seq-geom-term': ['substitute', 'power'],
  'seq-geom-write': ['write-equation', 'rewrite-form'],
  'quad-zero-product': ['zero-product', 'undo-add-sub'],
  'quad-factor-solve': ['factor', 'zero-product'],
  'quad-factor-rearrange': ['undo-add-sub', 'factor', 'zero-product'],
  'quad-factor-gcf': ['factor', 'zero-product'],
  'quad-factor-a-not-1': ['factor', 'zero-product'],
  'quad-zeros-factors': ['factor', 'graph'],
  'quad-sqrt-solve': ['undo-mult-div', 'square-root'],
  'quad-sqrt-binomial': ['square-root', 'undo-add-sub'],
  'quad-complete-square': ['complete-square', 'square-root', 'undo-add-sub'],
  'quad-formula-rational': ['quadratic-formula', 'simplify-number'],
  'quad-formula-irrational': ['quadratic-formula', 'square-root'],
  'quad-discriminant': ['substitute', 'classify'],
  'quad-axis-vertex': ['substitute', 'simplify-number'],
  'quad-vertex-form-read': ['interpret'],
  'quad-vertex-form-convert': ['complete-square', 'rewrite-form'],
  'quad-graph-features': ['graph', 'substitute'],
  'quad-interpret-context': ['interpret'],
  'quad-create-equation': ['write-equation'],
  'stat-dot-plot-histogram': ['plot'],
  'stat-mean-median': ['compute-statistic'],
  'stat-five-number-iqr': ['compute-statistic'],
  'stat-box-plot': ['plot', 'compute-statistic'],
  'stat-std-dev': ['compute-statistic', 'interpret'],
  'stat-shape-center': ['classify', 'compare'],
  'stat-compare-distributions': ['compare', 'interpret'],
  'stat-two-way-table': ['read-table', 'compute-statistic'],
  'stat-conditional-association': ['read-table', 'compute-statistic'],
  'stat-scatter-association': ['plot', 'classify'],
  'stat-regression-line': ['compute-statistic', 'substitute'],
  'stat-interpret-slope-intercept': ['interpret'],
  'stat-correlation-r': ['compute-statistic', 'interpret'],
  'stat-correlation-causation': ['classify', 'interpret']
};

// The new mistake ids of part 1 and the skills that list them (commonMistakes); a planned mistake with the same
// id is dropped from proposedMistakes, since it is in the catalog now.
const COMMON = {
  'one-side-only': ['found-one-step-equation', 'lin-two-step', 'lin-combine-first', 'lin-distribute', 'lin-vars-both-sides', 'lin-fractions-decimals', 'lin-ineq-two-step', 'lin-formula-rearrange'],
  'order-of-operations': ['found-order-of-operations', 'found-evaluate-expression', 'func-evaluate'],
  'dropped-variable': ['found-term-meaning', 'found-combine-like-terms', 'lin-combine-first'],
  'like-terms-exponent': ['found-term-meaning'],
  'add-across-fractions': ['found-fraction-add-sub'],
  'fraction-divide-flip': ['found-fraction-mult-div']
};

if (require.main === module) {
  const file = path.join(__dirname, '..', 'data', 'skills.json');
  const skills = JSON.parse(fs.readFileSync(file, 'utf8'));
  const moveIds = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'moves.json'), 'utf8')).map((m) => m.id));
  const out = skills.map((s) => {
    const moves = MOVES[s.id];
    if (!moves) throw new Error('no moves for ' + s.id);
    moves.forEach((m) => { if (!moveIds.has(m)) throw new Error('unknown move ' + m + ' on ' + s.id); });
    const common = s.commonMistakes.slice();
    Object.keys(COMMON).forEach((id) => { if (COMMON[id].includes(s.id) && !common.includes(id)) common.push(id); });
    const proposed = s.proposedMistakes.filter((p) => !Object.prototype.hasOwnProperty.call(COMMON, p.id));
    const next = {};
    Object.keys(s).forEach((k) => {
      if (k === 'moves') return;
      next[k] = k === 'commonMistakes' ? common : k === 'proposedMistakes' ? proposed : s[k];
      if (k === 'commonMistakes') next.moves = moves;
    });
    return next;
  });
  const unused = [...Object.keys(MOVES)].filter((id) => !skills.some((s) => s.id === id));
  if (unused.length) throw new Error('moves for unknown skills: ' + unused.join(', '));
  fs.writeFileSync(file, JSON.stringify(out, null, 2) + '\n');
  console.log('wrote moves for ' + out.length + ' skills');
}

module.exports = { MOVES, COMMON };
