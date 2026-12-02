import express from 'express';
import { AccountRepository } from './repositories/AccountRepository.js';
import { WalletService, WalletError } from './services/WalletService.js';
import { WalletController } from './controllers/WalletController.js';

export function createApp({ accountRepository = new AccountRepository() } = {}) {
  const app = express();
  const controller = new WalletController(new WalletService(accountRepository));

  app.use(express.json());
  app.post('/accounts', controller.createAccount);
  app.get('/accounts/:accountId', controller.getBalance);
  app.post('/accounts/:accountId/deposits', controller.deposit);
  app.post('/transfers', controller.transfer);

  app.use((err, _req, res, _next) => {
    if (err instanceof WalletError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'Request body must be valid JSON' });
    }
    return res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
