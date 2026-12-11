import { HTTP_STATUS } from '../constants/index.js';
import { ProductsService } from '../services/products.service.js';

export class ProductsController {
  constructor(productsService = new ProductsService()) {
    this.productsService = productsService;
  }

  getAll = async (req, res, next) => {
    try {
      const onlyAvailable = req.query.available === 'true';
      const products = await this.productsService.getAllProducts({ onlyAvailable });
      return res.status(HTTP_STATUS.OK).json({ ok: true, count: products.length, data: products });
    } catch (error) {
      return next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const product = await this.productsService.getProductById(req.params.id);
      return res.status(HTTP_STATUS.OK).json({ ok: true, data: product });
    } catch (error) {
      return next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const created = await this.productsService.createProduct(req.body);
      return res.status(HTTP_STATUS.CREATED).json({ ok: true, data: created });
    } catch (error) {
      return next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const updated = await this.productsService.updateProduct(req.params.id, req.body);
      return res.status(HTTP_STATUS.OK).json({ ok: true, data: updated });
    } catch (error) {
      return next(error);
    }
  };

  updateStock = async (req, res, next) => {
    try {
      const updated = await this.productsService.updateStock(req.params.id, req.body.deltaStock);
      return res.status(HTTP_STATUS.OK).json({ ok: true, data: updated });
    } catch (error) {
      return next(error);
    }
  };

  delete = async (req, res, next) => {
    try {
      const deleted = await this.productsService.deleteProduct(req.params.id);
      return res.status(HTTP_STATUS.OK).json({ ok: true, data: deleted });
    } catch (error) {
      return next(error);
    }
  };
}
