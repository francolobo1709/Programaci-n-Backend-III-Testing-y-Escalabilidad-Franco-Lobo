import { HTTP_STATUS } from '../constants/index.js';
import { UsersService } from '../services/users.service.js';

export class UsersController {
  constructor(usersService = new UsersService()) {
    this.usersService = usersService;
  }

  getAll = async (req, res, next) => {
    try {
      const users = await this.usersService.getAllUsers({ role: req.query.role });
      return res.status(HTTP_STATUS.OK).json({ ok: true, count: users.length, data: users });
    } catch (error) {
      return next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const user = await this.usersService.getUserById(req.params.id);
      return res.status(HTTP_STATUS.OK).json({ ok: true, data: user });
    } catch (error) {
      return next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const created = await this.usersService.createUser(req.body);
      return res.status(HTTP_STATUS.CREATED).json({ ok: true, data: created });
    } catch (error) {
      return next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const updated = await this.usersService.updateUser(req.params.id, req.body);
      return res.status(HTTP_STATUS.OK).json({ ok: true, data: updated });
    } catch (error) {
      return next(error);
    }
  };

  updateRole = async (req, res, next) => {
    try {
      const updated = await this.usersService.changeUserRole(req.params.id, req.body.role);
      return res.status(HTTP_STATUS.OK).json({ ok: true, data: updated });
    } catch (error) {
      return next(error);
    }
  };

  delete = async (req, res, next) => {
    try {
      const deleted = await this.usersService.deleteUser(req.params.id);
      return res.status(HTTP_STATUS.OK).json({ ok: true, data: deleted });
    } catch (error) {
      return next(error);
    }
  };
}
