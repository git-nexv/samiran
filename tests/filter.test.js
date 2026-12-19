/** Unit tests for the shared search/filter module and input validation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeText, parseFilters, applyFilters } from '../server/lib/filter.js';
import { normalizePhone, isIranMobile, sniffImageType } from '../server/lib/validate.js';

const products = [
  { slug: 'a', name: 'مبل آرام', shortDescription: '', category: 'sofas', price: 50, inStock: true, featured: false, material: 'چوب' },
  { slug: 'b', name: 'تخت يلدا', shortDescription: '', category: 'beds', price: 20, inStock: false, featured: true, material: '' },
  { slug: 'c', name: 'میز کافه', shortDescription: '', category: 'tables', price: 10, inStock: true, featured: false, material: '' },
];

test('normalizeText unifies Arabic/Persian letters and digits', () => {
  assert.equal(normalizeText('يلدا ك ۱۲'), 'یلدا ک 12');
  assert.equal(normalizeText('مبل‌ راحتی'), 'مبل راحتی');
});

test('parseFilters falls back to safe defaults', () => {
  assert.deepEqual(parseFilters({ sort: 'evil', price: 'x', stock: '1' }), { q: '', category: '', sort: 'featured', price: '', stock: true });
});

test('applyFilters: search with Arabic ي, stock, sort, price', () => {
  assert.deepEqual(applyFilters(products, parseFilters({ q: 'يلدا' })).map(p => p.slug), ['b']);
  assert.deepEqual(applyFilters(products, parseFilters({ stock: '1', sort: 'price-asc' })).map(p => p.slug), ['c', 'a']);
  assert.deepEqual(applyFilters(products, parseFilters({})).map(p => p.slug)[0], 'b', 'featured first');
  assert.deepEqual(applyFilters(products, { ...parseFilters({}), price: '0-10000000' }).length, 3);
});

test('phone normalisation', () => {
  assert.equal(normalizePhone('+98 912 123 4567'), '09121234567');
  assert.equal(normalizePhone('۰۹۱۲-۱۲۳-۴۵۶۷'), '09121234567');
  assert.ok(isIranMobile('9121234567'));
  assert.ok(!isIranMobile('02112345678'));
});

test('image magic bytes', () => {
  assert.equal(sniffImageType(Buffer.from([0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0])), 'image/jpeg');
  assert.equal(sniffImageType(Buffer.from('RIFF0000WEBPVP8 ')), 'image/webp');
  assert.equal(sniffImageType(Buffer.from('<svg xmlns="x"></svg>')), null);
});
