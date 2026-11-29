import { DeliveryModel } from '../models/delivery.model.js';

const DEFAULT_DELIVERY_PROJECTION = '-__v';

export class DeliveriesRepository {
  async findAll(filter = {}) {
    return DeliveryModel.find(filter, DEFAULT_DELIVERY_PROJECTION)
      .populate('order')
      .populate('driver', 'name email role')
      .sort({ createdAt: -1 })
      .lean();
  }

  async findById(id) {
    return DeliveryModel.findById(id, DEFAULT_DELIVERY_PROJECTION)
      .populate('order')
      .populate('driver', 'name email role')
      .lean();
  }

  async create(deliveryData) {
    const created = await DeliveryModel.create(deliveryData);
    const plain = created.toObject();
    delete plain.__v;
    return plain;
  }

  async createMany(deliveriesArray) {
    const inserted = await DeliveryModel.insertMany(deliveriesArray);
    return inserted.map((doc) => {
      const plain = doc.toObject();
      delete plain.__v;
      return plain;
    });
  }

  async updateStatusById(id, updateFields) {
    return DeliveryModel.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true, runValidators: true, projection: DEFAULT_DELIVERY_PROJECTION }
    ).lean();
  }
}
