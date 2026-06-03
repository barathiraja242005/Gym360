import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { GymService } from './gym.service';
import { ApiSuccess } from '@gymsync/shared';

@ApiTags('gym')
@ApiBearerAuth()
@Controller('gym')
export class GymController {
  constructor(private gym: GymService) {}

  @Get('profile')
  async getProfile(): Promise<ApiSuccess<unknown>> {
    const data = await this.gym.getProfile();
    return { data };
  }
}
