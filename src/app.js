import express from 'express';
import { HTTP_STATUS } from './constants/index.js';
import deliveriesRouter from './routes/deliveries.router.js';
import mocksRouter from './routes/mocks.router.js';
import ordersRouter from './routes/orders.router.js';
import productsRouter from './routes/products.router.js';
import usersRouter from './routes/users.router.js';

const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.status(HTTP_STATUS.OK).json({ ok: true, service: 'shipnow-api' });
});

app.use('/api/products', productsRouter);
app.use('/api/users', usersRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/deliveries', deliveriesRouter);
app.use('/api/mocks', mocksRouter);

app.use((req, res) => {
  res.status(HTTP_STATUS.NOT_FOUND).json({
    ok: false,
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
});

export default app;
