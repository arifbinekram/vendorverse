import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";

import { CustomerAuthService } from "./auth.service";

export interface CustomerRequest extends Request {
  customer?: { id: string; name: string; email: string; sessionId: string };
}

function getToken(request: Request): string | undefined {
  const authorization = request.header("authorization");
  return authorization?.startsWith("Bearer ") ? authorization.slice(7) : undefined;
}

@Injectable()
export class CustomerAuthGuard implements CanActivate {
  constructor(private readonly auth: CustomerAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<CustomerRequest>();
    const token = getToken(request);
    if (!token) throw new UnauthorizedException("Sign in to continue.");

    const customer = await this.auth.getCustomerForToken(token);
    if (!customer) throw new UnauthorizedException("Your session has expired. Sign in again.");
    request.customer = customer;
    return true;
  }
}

@Injectable()
export class OptionalCustomerAuthGuard implements CanActivate {
  constructor(private readonly auth: CustomerAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<CustomerRequest>();
    const token = getToken(request);
    if (!token) return true;

    const customer = await this.auth.getCustomerForToken(token);
    if (!customer) return true;
    request.customer = customer;
    return true;
  }
}
