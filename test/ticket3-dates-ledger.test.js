'use strict';

var assert = require('node:assert/strict');
var test = require('node:test');
var ledger = require('../lib/ledger');
var orders = require('../lib/orders');

function dateDb() {
  return {
    orders: [
      { id: 1001, date: '28/12/2021' },
      { id: 1002, date: '05/01/2022' },
      { id: 1003, date: '14/01/2022' },
      { id: 1004, date: '30/01/2022' },
      { id: 1005, date: '02/02/2022' },
      { id: 1006, date: '18/02/2022' },
      { id: 1007, date: '04/03/2022' },
      { id: 1008, date: '2022-03-15' }
    ]
  };
}

function settlementDb() {
  return {
    customers: [{
      id: 7,
      name: 'Meera Joshi',
      openingBalance: 0,
      totalBilled: 2432,
      totalSettled: 1200
    }],
    nextSettlementId: 501,
    settlements: []
  };
}

test('order history sorts mixed Indian and ISO dates newest first', function () {
  var result = orders.list(dateDb(), {});
  assert.deepEqual(result.map(function (order) { return order.id; }), [
    1008, 1007, 1006, 1005, 1004, 1003, 1002, 1001
  ]);
});

test('date range filters compare calendar dates inclusively across formats', function () {
  var result = orders.list(dateDb(), { from: '2022-01-01', to: '31/01/2022' });
  assert.deepEqual(result.map(function (order) { return order.id; }), [1004, 1003, 1002]);
});

test('date range filters accept ISO dates on both ends', function () {
  var result = orders.list(dateDb(), { from: '2022-03-04', to: '2022-03-15' });
  assert.deepEqual(result.map(function (order) { return order.id; }), [1008, 1007]);
});

test('string settlement amount is normalized before updating totals', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 7, '1200', 'upi', 'payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 2400);
  assert.equal(result.customer.balance, 32);
  assert.equal(result.settlement.amount, 1200);
  assert.equal(typeof result.settlement.amount, 'number');
});

test('invalid settlement amounts do not mutate the customer or settlement sequence', function () {
  ['0', '-1', 'not a number', 'Infinity', null, true, {}].forEach(function (amount) {
    var db = settlementDb();
    var before = JSON.stringify(db);
    var result = ledger.recordSettlement(db, 7, amount, 'upi', 'invalid');

    assert.equal(result.ok, false);
    assert.equal(JSON.stringify(db), before);
  });
});
