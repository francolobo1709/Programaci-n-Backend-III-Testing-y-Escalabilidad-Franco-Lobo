import { OrderModel } from '../models/order.model.js';

const DEFAULT_ORDER_PROJECTION = '-__v';

export class OrdersRepository {
  async findAll(filter = {}) {
    return OrderModel.find(filter, DEFAULT_ORDER_PROJECTION)
      .populate('customer', 'name email role')
      .sort({ createdAt: -1 })
      .lean();
  }

  async findById(id) {
    return OrderModel.findById(id, DEFAULT_ORDER_PROJECTION)
      .populate('customer', 'name email role')
      .lean();
  }

  async create(orderData) {
    const created = await OrderModel.create(orderData);
    const plain = created.toObject();
    delete plain.__v;
    return plain;
  }

  async createMany(ordersArray) {
    const inserted = await OrderModel.insertMany(ordersArray);
    return inserted.map((doc) => {
      const plain = doc.toObject();
      delete plain.__v;
      return plain;
    });
  }

  async updateStatusById(id, status) {
    return OrderModel.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true, runValidators: true, projection: DEFAULT_ORDER_PROJECTION }
    ).lean();
  }
}
