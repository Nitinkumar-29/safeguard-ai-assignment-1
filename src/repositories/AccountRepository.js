import { randomUUID } from 'node:crypto';

/** In-memory account storage. Replace this class to add durable storage. */
export class AccountRepository {
  constructor() {
    this.accounts = new Map();
  }

  create() {
    const account = { id: randomUUID(), balancePaise: 0 };
    this.accounts.set(account.id, account);
    return { ...account };
  }

  findById(id) {
    const account = this.accounts.get(id);
    return account ? { ...account } : null;
  }

  /** Internal mutable lookup for atomic service operations. */
  getForUpdate(id) {
    return this.accounts.get(id) ?? null;
  }
}
