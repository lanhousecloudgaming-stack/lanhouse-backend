import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { UserRepository } from '../repositories/user-repository';

export class AuthService {
  constructor(private userRepo: UserRepository) {}

  async register(data: {
    email: string;
    password: string;
    subscriptionPlan: 'pro' | 'ultra';
  }): Promise<{ userId: string; token: string }> {
    // Validate email format
    if (!data.email.includes('@')) {
      throw new Error('Invalid email format');
    }

    // Validate password length
    if (data.password.length < 8) {
      throw new Error('Password must be at least 8 characters');
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    try {
      const user = await this.userRepo.create({
        email: data.email,
        passwordHash,
        subscriptionPlan: data.subscriptionPlan,
      });

      const token = await this.generateToken(user.id);
      return { userId: user.id, token };
    } catch (error: any) {
      if (error.message.includes('unique')) {
        throw new Error('Email already registered');
      }
      throw error;
    }
  }

  async login(data: {
    email: string;
    password: string;
  }): Promise<{ userId: string; token: string }> {
    const user = await this.userRepo.findByEmail(data.email);

    if (!user) {
      throw new Error('Invalid email or password');
    }

    const passwordMatch = await bcrypt.compare(data.password, user.password_hash);

    if (!passwordMatch) {
      throw new Error('Invalid email or password');
    }

    const token = await this.generateToken(user.id);
    return { userId: user.id, token };
  }

  async generateToken(userId: string): Promise<string> {
    return new Promise((resolve, reject) => {
      jwt.sign({ sub: userId }, config.JWT_SECRET, (err: Error | null, token?: string) => {
        if (err) reject(err);
        else resolve(token!);
      });
    });
  }

  verifyToken(token: string): string {
    try {
      const decoded = jwt.verify(token, config.JWT_SECRET) as { sub: string };
      return decoded.sub;
    } catch (error) {
      throw new Error('Invalid token');
    }
  }
}
