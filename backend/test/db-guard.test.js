const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { assertTestDatabaseName, TEST_DB_NAME } = require('./helpers/db');

describe('garde base de test', { concurrency: false }, () => {
  it('refuse tout nom autre que au_bon_ludiste_test', () => {
    assert.throws(
      () => assertTestDatabaseName('au_bon_ludiste'),
      /au_bon_ludiste_test/,
    );
    assert.throws(() => assertTestDatabaseName(''), /au_bon_ludiste_test/);
    assert.doesNotThrow(() => assertTestDatabaseName(TEST_DB_NAME));
  });
});
