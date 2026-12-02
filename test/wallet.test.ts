import test from 'node:test';
import assert from 'node:assert/strict';
import { AccountRepository } from '../src/repositories/AccountRepository.js';
import { WalletService, WalletError } from '../src/services/WalletService.js';

function setup(): WalletService {
  return new WalletService(new AccountRepository());
}

test('transfers funds between accounts', () => {
  const wallet = setup();
  const sender = wallet.createAccount();
  const recipient = wallet.createAccount();
  wallet.deposit(sender.id, 2500);
  const result = wallet.transfer(sender.id, recipient.id, 900);
  assert.equal(result.from.balancePaise, 1600);
  assert.equal(result.to.balancePaise, 900);
  assert.equal(wallet.getBalance(sender.id).balancePaise + wallet.getBalance(recipient.id).balancePaise, 2500);
});

test('refuses a transfer that would overdraw the sender', () => {
  const wallet = setup();
  const sender = wallet.createAccount();
  const recipient = wallet.createAccount();
  wallet.deposit(sender.id, 500);
  assert.throws(() => wallet.transfer(sender.id, recipient.id, 501), (error: unknown) => {
    assert.ok(error instanceof WalletError);
    assert.equal(error.statusCode, 409);
    assert.equal(error.message, 'Insufficient funds');
    return true;
  });
  assert.equal(wallet.getBalance(sender.id).balancePaise, 500);
  assert.equal(wallet.getBalance(recipient.id).balancePaise, 0);
});

test('concurrent transfers preserve the total balance', async () => {
  const wallet = setup();
  const accounts = Array.from({ length: 10 }, () => wallet.createAccount());
  for (const account of accounts) wallet.deposit(account.id, 1000);
  await Promise.all(Array.from({ length: 500 }, (_, i) => {
    const from = accounts[i % accounts.length];
    const to = accounts[(i + 1) % accounts.length];
    try {
      wallet.transfer(from.id, to.id, 10);
    } catch (error) {
      if (!(error instanceof WalletError) || error.statusCode !== 409) throw error;
    }
  }));
  const total = accounts.reduce((sum, account) => sum + wallet.getBalance(account.id).balancePaise, 0);
  assert.equal(total, 10000);
  assert.ok(accounts.every((account) => wallet.getBalance(account.id).balancePaise >= 0));
});
