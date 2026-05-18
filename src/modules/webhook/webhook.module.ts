import { Module, DynamicModule, Type } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Webhook } from './entities/webhook.entity';
import { WebhookService } from './webhook.service';
import { WebhookController } from './webhook.controller';
import { WebhooksListController } from './webhooks-list.controller';

// Only import QueueModule if explicitly enabled to avoid Redis connection errors
const queueModules: Array<Type | DynamicModule> = [];
const queueEnabled =
  process.env.QUEUE_ENABLED !== undefined ? process.env.QUEUE_ENABLED === 'true' : process.env.REDIS_ENABLED === 'true';
if (queueEnabled) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const queueModule = require('../queue/queue.module') as {
    QueueModule: Type;
  };
  queueModules.push(queueModule.QueueModule);
}

@Module({
  imports: [TypeOrmModule.forFeature([Webhook], 'data'), ...queueModules],
  controllers: [WebhookController, WebhooksListController],
  providers: [WebhookService],
  exports: [WebhookService],
})
export class WebhookModule {}
