import mongoose from 'mongoose';
import { DELIVERY_STATUS, PRIORITIES } from '../constants/index.js';

const deliverySchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: Object.values(DELIVERY_STATUS),
      default: DELIVERY_STATUS.PENDING,
    },
    priority: {
      type: String,
      enum: Object.values(PRIORITIES),
      default: PRIORITIES.NORMAL,
    },
  },
  {
    timestamps: true,
  }
);

export const DeliveryModel = mongoose.model('Delivery', deliverySchema);
