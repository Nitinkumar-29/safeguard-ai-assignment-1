import express, { type ErrorRequestHandler } from 'express';
import { AccountRepository } from './repositories/AccountRepository.js';
import { WalletService, WalletError } from './services/WalletService.js';
import { WalletController } from './controllers/WalletController.js';

export function createApp(options: { accountRepository?: AccountRepository } = {}) {
  const app = express();
  const repository = options.accountRepository ?? new AccountRepository();
  const controller = new WalletController(new WalletService(repository));

  app.use(express.json());
  app.post('/accounts', controller.createAccount);
  app.get('/accounts/:accountId', controller.getBalance);
  app.post('/accounts/:accountId/deposits', controller.deposit);
  app.post('/transfers', controller.transfer);

  const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
    if (err instanceof WalletError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Request body must be valid JSON' });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  };
  app.use(errorHandler);
  return app;
}
