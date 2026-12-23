import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNumber, gradeNumeric, normOutput, gradePredict, gradeExplain, optionOrder } from '../site/js/quizlogic.js';

test('parseNumber', () => {
  const cases = [['80', 80], ['८०', 80], ['1,50,000', 150000], ['१,५०,०००', 150000], [' 0.2 ', 0.2], ['20%', 20],
    ['-3.5', -3.5], ['80 तस्वीरें', 80], ['अस्सी', null], ['', null], ['1.2.3', null], ['80 से 20', null]];
  for (const [text, want] of cases) assert.equal(parseNumber(text), want, text);
});
test('parseNumber: other ways a learner types a number', () => {
  const cases = [['₹1,50,000', 150000], ['150,000', 150000], ['1 50 000', 150000], ['1,50,000.50', 150000.5], ['80।', 80], ['80.', 80], ['1.5.', 1.5],
    ['.5', 0.5], ['−3', -3], ['- 3', -3], ['0', 0], ['-0.0', 0], ['२० %', 20],
    // the full stop of a short form is no decimal point
    ['Rs.500', 500], ['रु.500', 500], ['Rs.1,50,000', 150000], ['Rs.500.50', 500.5], ['रु.५००/-', 500], ['Ans.80', 80], ['Rs. .5', 0.5], ['₹.5', 0.5], ['-.5', -0.5]];
  for (const [text, want] of cases) assert.equal(parseNumber(text), want, text);
});
test('parseNumber gives null where the number is in doubt', () => {
  // 0,5 is neither 5 nor 0.5 for certain; the view asks again instead of marking it wrong
  for (const text of ['0,5', '80, 20', '1,50,00', '80 20', '80-90', '1/4', '-', '.', null, undefined]) assert.equal(parseNumber(text), null, String(text));
});
test('gradeNumeric uses the tolerance', () => {
  assert.equal(gradeNumeric({ answer: 0.67, tolerance: 0.01 }, '0.666'), true);
  assert.equal(gradeNumeric({ answer: 80, tolerance: 0 }, '81'), false);
});
test('gradeNumeric: the edge of the tolerance counts, also where the subtraction is not exact', () => {
  assert.equal(gradeNumeric({ answer: 0.67, tolerance: 0.01 }, '0.68'), true);
  assert.equal(gradeNumeric({ answer: 0.67, tolerance: 0.01 }, '0.681'), false);
  assert.equal(gradeNumeric({ answer: 10000000000, tolerance: 0 }, '10000000001'), false);
  assert.equal(gradeNumeric({ answer: 0, tolerance: 0 }, 'शून्य'), false);
});
test('gradePredict ignores trailing spaces and blank edges', () => {
  assert.equal(normOutput('\r\n8 \r\n[1, 2]\n\n'), '8\n[1, 2]');
  assert.equal(gradePredict({ answer: '8' }, ' 8\n'), false);
  assert.equal(gradePredict({ answer: '8' }, '8 \n'), true);
});
test('gradeExplain needs 60% of the rubric', () => {
  assert.equal(gradeExplain({ rubric: ['a', 'b', 'c', 'd'] }, [0, 2]), false);
  assert.equal(gradeExplain({ rubric: ['a', 'b', 'c', 'd'] }, [0, 2, 3]), true);
});
test('optionOrder', () => {
  assert.deepEqual(optionOrder(4, 0), [0, 1, 2, 3]);
  for (let a = 1; a < 7; a++) assert.deepEqual([...optionOrder(4, a)].sort(), [0, 1, 2, 3]);
  assert.deepEqual(optionOrder(4, 3), optionOrder(4, 3));
  for (let a = 1; a < 7; a++) assert.notEqual(optionOrder(4, a).join(), '0,1,2,3');
});
test('optionOrder: every length ends, and one attempt differs from the next', () => {
  assert.deepEqual([optionOrder(0, 2), optionOrder(1, 2), optionOrder(2, 2)], [[], [0], [1, 0]]);
  for (let a = 0; a < 6; a++) assert.notEqual(optionOrder(4, a).join(), optionOrder(4, a + 1).join());
});
