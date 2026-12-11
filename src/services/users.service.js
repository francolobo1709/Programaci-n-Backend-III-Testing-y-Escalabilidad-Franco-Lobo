import { ROLES } from '../constants/index.js';
import { CustomError } from '../errors/CustomError.js';
import { ERROR_DICTIONARY } from '../errors/errorDictionary.js';
import { UsersRepository } from '../repositories/users.repository.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export class UsersService {
  constructor(usersRepository = new UsersRepository()) {
    this.usersRepository = usersRepository;
  }

  validateId(id) {
    if (!id || !OBJECT_ID_REGEX.test(String(id))) {
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.INVALID_ID,
        `El identificador de usuario "${id}" no tiene un formato válido`
      );
    }
  }

  normalizeAndValidateRole(role) {
    const normalizedRole = String(role).trim().toUpperCase();
    if (!Object.values(ROLES).includes(normalizedRole)) {
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.INVALID_ROLE,
        `Rol inválido: "${role}". Valores permitidos: ${Object.values(ROLES).join(', ')}`,
        { allowedRoles: Object.values(ROLES) }
      );
    }
    return normalizedRole;
  }

  async getAllUsers({ role } = {}) {
    const filter = {};
    if (role) {
      filter.role = this.normalizeAndValidateRole(role);
    }
    return this.usersRepository.findAll(filter);
  }

  async getUserById(id) {
    this.validateId(id);
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw CustomError.fromDictionary(ERROR_DICTIONARY.USER_NOT_FOUND);
    }
    return user;
  }

  async createUser({ name, email, role = ROLES.USER }) {
    if (!name || String(name).trim() === '' || !email || String(email).trim() === '') {
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.VALIDATION_ERROR,
        'Los campos name y email son obligatorios'
      );
    }

    const normalizedRole = this.normalizeAndValidateRole(role);
    const normalizedEmail = String(email).trim().toLowerCase();

    const existing = await this.usersRepository.findByEmail(normalizedEmail);
    if (existing) {
      throw CustomError.fromDictionary(ERROR_DICTIONARY.USER_EMAIL_CONFLICT);
    }

    return this.usersRepository.create({
      name: String(name).trim(),
      email: normalizedEmail,
      role: normalizedRole,
    });
  }

  async updateUser(id, { name, email, role }) {
    const currentUser = await this.getUserById(id);
    const updateFields = {};

    if (name !== undefined) {
      if (String(name).trim() === '') {
        throw CustomError.fromDictionary(
          ERROR_DICTIONARY.VALIDATION_ERROR,
          'El nombre del usuario no puede estar vacío'
        );
      }
      updateFields.name = String(name).trim();
    }

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (!normalizedEmail) {
        throw CustomError.fromDictionary(
          ERROR_DICTIONARY.VALIDATION_ERROR,
          'El email del usuario no puede estar vacío'
        );
      }
      if (normalizedEmail !== currentUser.email) {
        const existing = await this.usersRepository.findByEmail(normalizedEmail);
        if (existing) {
          throw CustomError.fromDictionary(ERROR_DICTIONARY.USER_EMAIL_CONFLICT);
        }
      }
      updateFields.email = normalizedEmail;
    }

    if (role !== undefined) {
      updateFields.role = this.normalizeAndValidateRole(role);
    }

    if (Object.keys(updateFields).length === 0) {
      return currentUser;
    }

    return this.usersRepository.updateById(id, updateFields);
  }

  async changeUserRole(id, newRole) {
    this.validateId(id);
    if (!newRole) {
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.VALIDATION_ERROR,
        'El campo role es obligatorio'
      );
    }

    const normalizedRole = this.normalizeAndValidateRole(newRole);
    const updated = await this.usersRepository.updateRole(id, normalizedRole);

    if (!updated) {
      throw CustomError.fromDictionary(ERROR_DICTIONARY.USER_NOT_FOUND);
    }

    return updated;
  }

  async deleteUser(id) {
    await this.getUserById(id);
    return this.usersRepository.softDeleteById(id);
  }
}
