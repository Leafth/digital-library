import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';
import { PrismaTransactionContext } from './prisma-transaction.context.js';

@Module({
  providers: [PrismaService, PrismaTransactionContext],
  exports: [PrismaService, PrismaTransactionContext],
})
export class DatabaseModule {}
