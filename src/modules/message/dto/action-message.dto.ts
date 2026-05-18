import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class SendLocationMessageDto {
  @ApiProperty({ description: 'WhatsApp chat ID', example: '628123456789@c.us' })
  @IsString()
  @IsNotEmpty()
  chatId: string;

  @ApiProperty({ description: 'Latitude', example: -6.2 })
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @ApiProperty({ description: 'Longitude', example: 106.816666 })
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @ApiPropertyOptional({ description: 'Location description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Address text' })
  @IsOptional()
  @IsString()
  address?: string;
}

export class SendContactCardDto {
  @ApiProperty({ description: 'WhatsApp chat ID', example: '628123456789@c.us' })
  @IsString()
  @IsNotEmpty()
  chatId: string;

  @ApiProperty({ description: 'Contact display name', example: 'John Doe' })
  @IsString()
  @IsNotEmpty()
  contactName: string;

  @ApiProperty({ description: 'Contact phone number', example: '628123456789' })
  @IsString()
  @IsNotEmpty()
  contactNumber: string;
}

export class ReplyMessageDto {
  @ApiProperty({ description: 'WhatsApp chat ID', example: '628123456789@c.us' })
  @IsString()
  @IsNotEmpty()
  chatId: string;

  @ApiProperty({ description: 'Quoted message ID', example: 'true_628123456789@c.us_3EB0123456789' })
  @IsString()
  @IsNotEmpty()
  quotedMessageId: string;

  @ApiProperty({ description: 'Reply text', example: 'Thanks for your message' })
  @IsString()
  @IsNotEmpty()
  text: string;
}

export class ForwardMessageDto {
  @ApiProperty({ description: 'Source chat ID', example: '628111111111@c.us' })
  @IsString()
  @IsNotEmpty()
  fromChatId: string;

  @ApiProperty({ description: 'Destination chat ID', example: '628222222222@c.us' })
  @IsString()
  @IsNotEmpty()
  toChatId: string;

  @ApiProperty({ description: 'Message ID to forward', example: 'true_628111111111@c.us_3EB0123456789' })
  @IsString()
  @IsNotEmpty()
  messageId: string;
}

export class ReactMessageDto {
  @ApiProperty({ description: 'Chat ID containing the message', example: '628123456789@c.us' })
  @IsString()
  @IsNotEmpty()
  chatId: string;

  @ApiProperty({ description: 'Message ID', example: 'true_628123456789@c.us_3EB0123456789' })
  @IsString()
  @IsNotEmpty()
  messageId: string;

  @ApiProperty({ description: 'Emoji reaction (empty string removes reaction)', example: '👍' })
  @IsString()
  emoji: string;
}

export class DeleteMessageDto {
  @ApiProperty({ description: 'Chat ID containing the message', example: '628123456789@c.us' })
  @IsString()
  @IsNotEmpty()
  chatId: string;

  @ApiProperty({ description: 'Message ID to delete', example: 'true_628123456789@c.us_3EB0123456789' })
  @IsString()
  @IsNotEmpty()
  messageId: string;

  @ApiPropertyOptional({ description: 'Delete for everyone when supported', example: true })
  @IsOptional()
  @IsBoolean()
  forEveryone?: boolean;
}
