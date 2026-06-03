import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../common/prisma.service';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from '../common/decorators/current-user.decorator';

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  async login(dto: LoginDto, tenantId: string): Promise<TokenPair> {
    // Auth queries cross the tenant boundary on purpose (to find the user).
    // We use asSuperAdmin so RLS doesn't block; the WHERE clause enforces scope.
    const user = await this.prisma.asSuperAdmin((tx) =>
      tx.user.findFirst({ where: { email: dto.email, tenantId, isActive: true } }),
    );

    if (!user || !user.passwordHash) throw new UnauthorizedException('Invalid credentials');

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    return this.issueTokens(user.id, tenantId, user.role);
  }

  async refresh(rawRefreshToken: string): Promise<TokenPair> {
    // Refresh tokens are stored as SHA-256 hashes for O(1) lookup
    // (argon2 would force a full table scan).
    const tokenHash = this.hashToken(rawRefreshToken);

    const stored = await this.prisma.asSuperAdmin((tx) =>
      tx.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: true },
      }),
    );

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Rotate: revoke old, issue new
    await this.prisma.asSuperAdmin((tx) =>
      tx.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: new Date() },
      }),
    );

    return this.issueTokens(stored.user.id, stored.user.tenantId, stored.user.role);
  }

  async logout(userId: string): Promise<void> {
    await this.prisma.asSuperAdmin((tx) =>
      tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    );
  }

  private async issueTokens(userId: string, tenantId: string, role: string): Promise<TokenPair> {
    const payload: Omit<JwtPayload, 'iat' | 'exp'> = { sub: userId, tenantId, role };
    const accessToken = this.jwt.sign(payload);

    const rawRefresh = randomBytes(48).toString('base64url');
    const tokenHash = this.hashToken(rawRefresh);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.asSuperAdmin((tx) =>
      tx.refreshToken.create({ data: { userId, tokenHash, expiresAt } }),
    );

    return { accessToken, refreshToken: rawRefresh };
  }

  private hashToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex');
  }
}
