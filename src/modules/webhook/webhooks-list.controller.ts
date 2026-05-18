import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { WebhookService } from './webhook.service';
import { Webhook } from './entities/webhook.entity';
import { WebhookResponseDto } from './dto';
import { RequireRole } from '../auth/decorators/auth.decorators';
import { ApiKeyRole } from '../auth/entities/api-key.entity';

@ApiTags('webhooks')
@Controller('webhooks')
export class WebhooksListController {
  constructor(private readonly webhookService: WebhookService) {}

  private toResponse(webhook: Webhook): WebhookResponseDto {
    return {
      id: webhook.id,
      sessionId: webhook.sessionId,
      url: webhook.url,
      events: webhook.events,
      active: webhook.active,
      retryCount: webhook.retryCount,
      lastTriggeredAt: webhook.lastTriggeredAt,
      createdAt: webhook.createdAt,
      updatedAt: webhook.updatedAt,
    };
  }

  @Get()
  @RequireRole(ApiKeyRole.OPERATOR)
  @ApiOperation({ summary: 'List all webhooks across all sessions' })
  @ApiResponse({
    status: 200,
    description: 'List of all webhooks',
    type: [WebhookResponseDto],
  })
  async findAll(): Promise<WebhookResponseDto[]> {
    const webhooks = await this.webhookService.findAll();
    return webhooks.map(webhook => this.toResponse(webhook));
  }
}
