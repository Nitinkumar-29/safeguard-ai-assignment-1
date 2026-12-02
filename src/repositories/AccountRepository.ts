import { randomUUID } from 'node:crypto';

export interface Account {
  id: string;
  balancePaise: number;
}

/** In-memory account storage. Replace this class to add durable storage. */
export class AccountRepository {
  private readonly accounts = new Map<string, Account>();

  create(): Account {
    const account: Account = { id: randomUUID(), balancePaise: 0 };
    this.accounts.set(account.id, account);
    return { ...account };
  }

  findById(id: string): Account | null {
    const account = this.accounts.get(id);
    return account ? { ...account } : null;
  }

  /** Internal mutable lookup for atomic service operations. */
  getForUpdate(id: string): Account | null {
    return this.accounts.get(id) ?? null;
  }
}
