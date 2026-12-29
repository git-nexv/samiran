import test from 'node:test';
import assert from 'node:assert/strict';
import { getCatalog } from '../server/lib/data.js';
import { roomSelection } from '../public/js/lib/room-selection.js';

const { products } = getCatalog();
test('a complete Persian caption selects the matching sofa and accessory', () => {
  for (const [text, model, cushion] of [
    ['باروک با پشتی مثلثی', 'baroque', 'foam-back'],
    ['مبل ال باروک با کوسن دو تکه', 'baroque-l', 'split-cushion'],
    ['ديانا با کوسن دیانایی', 'diana', 'diana-cushion'],
    ['مدل آلدورا با کوسن ۴۰×۴۰', 'aldora', 'square-cushion'],
    ['کاترین چرخ‌دار بدون کوسن', 'katrin-wheels', undefined],
  ]) {
    const result = roomSelection(text, products);
    assert.equal(result.auto, true, text);
    assert.equal(result.model.slug, model);
    assert.equal(result.cushion?.slug, cushion);
  }
});
test('incomplete or ambiguous captions do not use up a generation', () => {
  for (const text of ['', 'دیانا', 'کوسن دیانا', 'با کوسن مثلثی', 'باروک یا دیانا با پشتی فومی',
    'باروک با کوسن دوتکه یا مثلثی', 'مبل باروک با پشتی مثلثی خوب میشه؟', 'تخت اکسترا بد با کوسن مربعی']) {
    assert.equal(roomSelection(text, products).auto, false, text);
  }
});
