import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { ROLES } from '../constants/index.js';

const FIRST_NAMES = Object.freeze([
  'Manuel',
  'Pana',
  'Angel',
  'Lucho',
  'Pedro',
  'Mari',
  'Franco',
  'Lucía',
  'Mateo',
  'Valentina',
]);

const LAST_NAMES = Object.freeze([
  'Pérez',
  'Gómez',
  'López',
  'Rodríguez',
  'Fernández',
  'Martínez',
  'Díaz',
  'Sánchez',
  'Romero',
  'Lobo',
]);

const ROLE_POOL = Object.freeze([
  ROLES.CUSTOMER,
  ROLES.DRIVER,
  ROLES.USER,
  ROLES.ADMIN,
]);

const DEFAULT_HASHED_PASSWORD = bcrypt.hashSync('coder123', 10);

const normalizeSlug = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '.');

export const generateMockUser = (index = 0, forcedRole = null) => {
  const firstName = FIRST_NAMES[index % FIRST_NAMES.length];
  const lastName = LAST_NAMES[(index * 3 + 1) % LAST_NAMES.length];
  const fullName = `${firstName} ${lastName}`;
  const uniqueSuffix = `${Date.now()}_${index}_${Math.floor(Math.random() * 10000)}`;
  const email = `${normalizeSlug(firstName)}.${normalizeSlug(lastName)}.${uniqueSuffix}@shipnow.test.com`;

  let role = forcedRole;
  if (!role) {
    if (index === 0) {
      role = ROLES.CUSTOMER;
    } else if (index === 1) {
      role = ROLES.DRIVER;
    } else {
      role = ROLE_POOL[index % ROLE_POOL.length];
    }
  }

  return {
    _id: new mongoose.Types.ObjectId(),
    name: fullName,
    email,
    password: DEFAULT_HASHED_PASSWORD,
    role,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
};

export const generateMockUsers = (qty = 50, { forcedRole = null } = {}) => {
  const count = Math.max(0, Number(qty) || 0);
  const users = [];
  for (let i = 0; i < count; i += 1) {
    users.push(generateMockUser(i, forcedRole));
  }
  return users;
};
