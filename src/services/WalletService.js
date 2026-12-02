export class WalletError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = 'WalletError';
    this.statusCode = statusCode;
  }
}

export class WalletService {
  constructor(accountRepository) {
    this.accountRepository = accountRepository;
  }

  createAccount() {
    return this.accountRepository.create();
  }

  getBalance(accountId) {
    const account = this.accountRepository.findById(accountId);
    if (!account) throw new WalletError('Account not found', 404);
    return account;
  }

  deposit(accountId, amountPaise) {
    this.#validateAmount(amountPaise);
    const account = this.#findAccountForUpdate(accountId);
    const updatedBalance = account.balancePaise + amountPaise;
    if (!Number.isSafeInteger(updatedBalance)) {
      throw new WalletError('Resulting balance exceeds the supported range', 400);
    }
    account.balancePaise = updatedBalance;
    return { ...account };
  }

  transfer(fromAccountId, toAccountId, amountPaise) {
    this.#validateAmount(amountPaise);
    if (fromAccountId === toAccountId) {
      throw new WalletError('Source and destination accounts must differ', 400);
    }

    // Node handles each synchronous request handler to completion, so the
    // validation and both balance updates are atomic within this process.
    const source = this.#findAccountForUpdate(fromAccountId);
    const destination = this.#findAccountForUpdate(toAccountId);
    if (source.balancePaise < amountPaise) {
      throw new WalletError('Insufficient funds', 409);
    }

    const destinationBalance = destination.balancePaise + amountPaise;
    if (!Number.isSafeInteger(destinationBalance)) {
      throw new WalletError('Resulting balance exceeds the supported range', 400);
    }

    source.balancePaise -= amountPaise;
    destination.balancePaise = destinationBalance;
    return {
      from: { ...source },
      to: { ...destination },
    };
  }

  #findAccountForUpdate(accountId) {
    const account = this.accountRepository.getForUpdate(accountId);
    if (!account) throw new WalletError('Account not found', 404);
    return account;
  }

  #validateAmount(amountPaise) {
    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      throw new WalletError('amountPaise must be a positive safe integer', 400);
    }
  }
}
