import { Body, Controller, Post, Req } from "@nestjs/common";
import type { Request } from "express";

import { LoginCustomerDto, RegisterCustomerDto } from "./auth.dto";
import { CustomerAuthService } from "./auth.service";

@Controller("auth")
export class CustomerAuthController {
  constructor(private readonly auth: CustomerAuthService) {}

  @Post("register")
  register(@Body() input: RegisterCustomerDto) {
    return this.auth.register(input);
  }

  @Post("login")
  login(@Body() input: LoginCustomerDto) {
    return this.auth.login(input);
  }

  @Post("logout")
  logout(@Req() request: Request) {
    const authorization = request.header("authorization");
    if (!authorization?.startsWith("Bearer ")) return { success: true };
    return this.auth.logout(authorization.slice(7));
  }
}
