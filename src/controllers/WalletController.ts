import type { Request, Response } from 'express';
import { WalletService } from '../services/WalletService.js';

interface AmountRequest extends Request<{ accountId: string }, unknown, { amountPaise: number }> {}
interface TransferBody {
  fromAccountId: string;
  toAccountId: string;
  amountPaise: number;
}
interface TransferRequest extends Request<Record<string, never>, unknown, TransferBody> {}

export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  createAccount = (_req: Request, res: Response): void => {
    res.status(201).json(this.walletService.createAccount());
  };

  getBalance = (req: Request<{ accountId: string }>, res: Response): void => {
    res.json(this.walletService.getBalance(req.params.accountId));
  };

  deposit = (req: AmountRequest, res: Response): void => {
    res.json(this.walletService.deposit(req.params.accountId, req.body?.amountPaise));
  };

  transfer = (req: TransferRequest, res: Response): void => {
    const { fromAccountId, toAccountId, amountPaise } = req.body ?? {};
    res.json(this.walletService.transfer(fromAccountId, toAccountId, amountPaise));
  };
}
