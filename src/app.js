import express from 'express';
import { HTTP_STATUS } from './constants/index.js';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js';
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

// Deriva rutas inexistentes al middleware global de errores
app.use(notFoundHandler);

// Única capa de la API que construye respuestas HTTP de error
app.use(errorHandler);

export default app;
