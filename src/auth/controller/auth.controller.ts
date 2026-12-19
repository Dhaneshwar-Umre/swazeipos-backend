
import {
  Controller,
  Post,
  Body,
} from '@nestjs/common';
import { AuthService } from '../services/auth.services';
import { LoginDto } from '../dto/auth.dto';



@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
