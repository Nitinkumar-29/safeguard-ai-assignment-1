import type { Account } from '../repositories/AccountRepository.js';
import { AccountRepository } from '../repositories/AccountRepository.js';

export class WalletError extends Error {
  constructor(message: string, public readonly statusCode: number) {
    super(message);
    this.name = 'WalletError';
  }
}

export class WalletService {
  constructor(private readonly accountRepository: AccountRepository) {}

  createAccount(): Account {
    return this.accountRepository.create();
  }

  getBalance(accountId: string): Account {
    const account = this.accountRepository.findById(accountId);
    if (!account) throw new WalletError('Account not found', 404);
    return account;
  }

  deposit(accountId: string, amountPaise: number): Account {
    this.validateAmount(amountPaise);
    const account = this.findAccountForUpdate(accountId);
    const updatedBalance = account.balancePaise + amountPaise;
    if (!Number.isSafeInteger(updatedBalance)) {
      throw new WalletError('Resulting balance exceeds the supported range', 400);
    }
    account.balancePaise = updatedBalance;
    return { ...account };
  }

  transfer(fromAccountId: string, toAccountId: string, amountPaise: number): { from: Account; to: Account } {
    this.validateAmount(amountPaise);
    if (fromAccountId === toAccountId) {
      throw new WalletError('Source and destination accounts must differ', 400);
    }

    const source = this.findAccountForUpdate(fromAccountId);
    const destination = this.findAccountForUpdate(toAccountId);
    if (source.balancePaise < amountPaise) {
      throw new WalletError('Insufficient funds', 409);
    }

    const destinationBalance = destination.balancePaise + amountPaise;
    if (!Number.isSafeInteger(destinationBalance)) {
      throw new WalletError('Resulting balance exceeds the supported range', 400);
    }

    source.balancePaise -= amountPaise;
    destination.balancePaise = destinationBalance;
    return { from: { ...source }, to: { ...destination } };
  }

  private findAccountForUpdate(accountId: string): Account {
    const account = this.accountRepository.getForUpdate(accountId);
    if (!account) throw new WalletError('Account not found', 404);
    return account;
  }

  private validateAmount(amountPaise: number): void {
    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      throw new WalletError('amountPaise must be a positive safe integer', 400);
    }
  }
}
