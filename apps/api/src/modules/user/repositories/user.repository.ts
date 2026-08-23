import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { User } from '../entities/user.entity';

@Injectable()
export class UserRepository {
  constructor(@InjectRepository(User) private readonly repository: Repository<User>) {}
  findById(id: string): Promise<User | null> { return this.repository.findOneBy({ id }); }
  findByFirebaseUid(firebaseUid: string, withDeleted = false): Promise<User | null> {
    return this.repository.findOne({ where: { firebaseUid }, withDeleted });
  }
  create(user: DeepPartial<User>): User { return this.repository.create(user); }
  save(user: User): Promise<User> { return this.repository.save(user); }
}
