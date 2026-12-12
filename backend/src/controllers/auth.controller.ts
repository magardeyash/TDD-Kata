import { NextFunction, Request, Response } from 'express';
import { LoginBody, RegisterBody } from '../schemas/auth.schemas';
import { AuthService } from '../services/auth.service';

/**
 * HTTP controller for authentication endpoints.
 */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = req.body as RegisterBody;
      const user = await this.authService.register(body);
      res.status(201).json(user);
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = req.body as LoginBody;
      const result = await this.authService.login(body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
