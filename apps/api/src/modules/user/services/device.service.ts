import { Injectable } from '@nestjs/common';
import { Device } from '../entities/device.entity';
import { DeviceRepository } from '../repositories/device.repository';

@Injectable()
export class DeviceService {
  constructor(private readonly devices: DeviceRepository) {}
  findByUserId(userId: string): Promise<Device[]> { return this.devices.findByUserId(userId); }
}
