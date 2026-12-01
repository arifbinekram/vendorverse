import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

import { PrismaService } from "../prisma/prisma.service";
import { LoginCustomerDto, RegisterCustomerDto } from "./auth.dto";

const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

@Injectable()
export class CustomerAuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(input: RegisterCustomerDto) {
    const email = input.email.trim().toLowerCase();
    const salt = randomBytes(16).toString("hex");
    const passwordHash = `${salt}:${scryptSync(input.password, salt, 64).toString("hex")}`;

    try {
      const customer = await this.prisma.customer.create({
        data: { name: input.name.trim(), email, passwordHash },
        select: { id: true, name: true, email: true, createdAt: true },
      });
      return { customer, token: await this.createSession(customer.id) };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("An account with this email already exists.");
      }
      throw error;
    }
  }

  async login(input: LoginCustomerDto) {
    const customer = await this.prisma.customer.findUnique({
      where: { email: input.email.trim().toLowerCase() },
    });
    if (!customer || !this.verifyPassword(input.password, customer.passwordHash)) {
      throw new UnauthorizedException("Email or password is incorrect.");
    }

    return {
      customer: { id: customer.id, name: customer.name, email: customer.email, createdAt: customer.createdAt },
      token: await this.createSession(customer.id),
    };
  }

  async getCustomerForToken(token: string) {
    const session = await this.prisma.customerSession.findUnique({
      where: { tokenHash: this.hashToken(token) },
      include: { customer: { select: { id: true, name: true, email: true } } },
    });
    if (!session || session.expiresAt <= new Date()) {
      if (session) await this.prisma.customerSession.delete({ where: { id: session.id } });
      return null;
    }
    return { ...session.customer, sessionId: session.id };
  }

  async logout(token: string) {
    await this.prisma.customerSession.deleteMany({ where: { tokenHash: this.hashToken(token) } });
    return { success: true };
  }

  private async createSession(customerId: string): Promise<string> {
    const token = randomBytes(32).toString("base64url");
    await this.prisma.customerSession.create({
      data: {
        customerId,
        tokenHash: this.hashToken(token),
        expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
      },
    });
    return token;
  }

  private hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  private verifyPassword(password: string, storedHash: string): boolean {
    const [salt, expectedHex] = storedHash.split(":");
    if (!salt || !expectedHex) return false;
    const expected = Buffer.from(expectedHex, "hex");
    const actual = scryptSync(password, salt, expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }
}
