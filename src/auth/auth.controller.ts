import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { CurrentUser } from './current-user.decorator';
import type { SafeUser } from './auth.service';

@Controller('api')
export class AuthController {
  @Get('session')
  @UseGuards(AuthGuard)
  session(@CurrentUser() user: SafeUser) {
    return { user };
  }
}
