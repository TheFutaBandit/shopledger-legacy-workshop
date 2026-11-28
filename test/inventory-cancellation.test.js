'use strict';

var assert = require('node:assert/strict');
var test = require('node:test');

var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

test('an order may consume all sellable stock while preserving wholesale holds', function () {
  var products = [{ id: 6, name: 'A2 Gir Cow Ghee 500ml', stock: 4, reserved: 3 }];

  assert.deepEqual(inventory.check(products, [{ id: 6, qty: 1 }]), { ok: true });
  assert.deepEqual(inventory.check(products, [{ id: 6, qty: 2 }]), {
    ok: false,
    msg: 'A2 Gir Cow Ghee 500ml is out of stock (1 sellable available)'
  });
});

test('cancelling a committed order restores stock and preserves wholesale reservations', function () {
  var db = {
    products: [{ id: 11, name: 'Chilli Powder', stock: 3, reserved: 3 }],
    orders: [{
      id: 1009,
      status: 'completed',
      paymentMode: 'cash',
      items: [{ id: 11, qty: 1 }],
      total: 20
    }]
  };

  var result = orders.cancel(db, 1009, 'Customer changed mind');

  assert.equal(result.ok, true);
  assert.equal(db.products[0].stock, 4);
  assert.equal(db.products[0].reserved, 3);
  assert.equal(inventory.getSellableStock(db.products[0]), 1);
  assert.equal(result.order.status, 'cancelled');
});

test('a cancelled order cannot be cancelled twice and stock is restored only once', function () {
  var db = {
    products: [{ id: 1, stock: 4, reserved: 0 }],
    orders: [{
      id: 1010,
      status: 'completed',
      paymentMode: 'cash',
      items: [{ id: 1, qty: 2 }],
      total: 10
    }]
  };

  assert.equal(orders.cancel(db, 1010).ok, true);
  assert.equal(db.products[0].stock, 6);
  assert.deepEqual(orders.cancel(db, 1010), {
    ok: false,
    error: 'Order #1010 is already cancelled'
  });
  assert.equal(db.products[0].stock, 6);
});
