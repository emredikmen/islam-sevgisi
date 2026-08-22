import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';

@Injectable()
export class UserRepository {
  constructor(@InjectRepository(User) private readonly repository: Repository<User>) {}
  findById(id: string): Promise<User | null> { return this.repository.findOneBy({ id }); }
  findByFirebaseUid(firebaseUid: string): Promise<User | null> { return this.repository.findOneBy({ firebaseUid }); }
}
