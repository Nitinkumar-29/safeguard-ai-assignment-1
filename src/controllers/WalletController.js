export class WalletController {
  constructor(walletService) {
    this.walletService = walletService;
  }

  createAccount = (_req, res) => {
    res.status(201).json(this.walletService.createAccount());
  };

  getBalance = (req, res) => {
    res.json(this.walletService.getBalance(req.params.accountId));
  };

  deposit = (req, res) => {
    res.json(this.walletService.deposit(req.params.accountId, req.body?.amountPaise));
  };

  transfer = (req, res) => {
    const { fromAccountId, toAccountId, amountPaise } = req.body ?? {};
    res.json(this.walletService.transfer(fromAccountId, toAccountId, amountPaise));
  };
}
