import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Device } from '../entities/device.entity';

@Injectable()
export class DeviceRepository {
  constructor(@InjectRepository(Device) private readonly repository: Repository<Device>) {}
  findByUserId(userId: string): Promise<Device[]> { return this.repository.findBy({ userId }); }
}
