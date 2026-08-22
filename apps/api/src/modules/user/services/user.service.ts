import { Injectable } from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository';
import { User } from '../entities/user.entity';

@Injectable()
export class UserService {
  constructor(private readonly users: UserRepository) {}
  findById(id: string): Promise<User | null> { return this.users.findById(id); }
}
