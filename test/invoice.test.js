'use strict';

var assert = require('node:assert/strict');
var fs = require('node:fs');
var path = require('node:path');
var test = require('node:test');

var invoice = require('../lib/invoice');
var dbPath = path.join(__dirname, '..', 'data', 'db.json');
var db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

function order(id) {
  return db.orders.find(function (candidate) { return candidate.id === id; });
}

test('invoice for order 1002 uses the saved 5% GST slab and capped pricing discount', function () {
  var figures = invoice.computeInvoiceFigures(order(1002));

  assert.equal(figures.subtotal, 1020);
  assert.equal(figures.discount, 102);
  assert.equal(figures.tax, 45.9);
  assert.equal(figures.cgst, 22.95);
  assert.equal(figures.sgst, 22.95);
  assert.equal(figures.total, 963.9);
  assert.deepEqual(figures.rows.map(function (row) { return row.gstPercent; }), [5, 5]);
});

test('invoice for order 1004 respects the SAVE10 cap before calculating 5% GST', function () {
  var figures = invoice.computeInvoiceFigures(order(1004));

  assert.equal(figures.subtotal, 2240);
  assert.equal(figures.discount, 150);
  assert.equal(figures.tax, 104.5);
  assert.equal(figures.total, 2194.5);
  assert.equal(figures.rows[0].gstPercent, 5);
});

test('invoice totals match the recorded ledger for every uncancelled fixture order', function () {
  db.orders.filter(function (candidate) { return candidate.status !== 'cancelled'; }).forEach(function (candidate) {
    var figures = invoice.computeInvoiceFigures(candidate);
    assert.equal(figures.subtotal, candidate.subtotal, 'subtotal for order ' + candidate.id);
    assert.equal(figures.discount, candidate.discount, 'discount for order ' + candidate.id);
    assert.equal(figures.tax, candidate.tax, 'tax for order ' + candidate.id);
    assert.equal(figures.total, candidate.total, 'total for order ' + candidate.id);
  });
});

test('invoice rendering displays matching GST and total without a reconciliation warning', function () {
  var html = invoice.render(order(1002));

  assert.match(html, /₹45\.90/);
  assert.match(html, /₹963\.90/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});

test('reading fixture orders for characterization does not modify the JSON database', function () {
  var before = fs.readFileSync(dbPath, 'utf8');
  invoice.computeInvoiceFigures(order(1002));
  assert.equal(fs.readFileSync(dbPath, 'utf8'), before);
});
