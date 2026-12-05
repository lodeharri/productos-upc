import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const serverError = status >= 500;

    let message = serverError ? 'Internal server error' : 'Solicitud inválida';
    let detail: unknown = null;

    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        const record = body as Record<string, unknown>;
        const bodyMessage = record.message;
        message = Array.isArray(bodyMessage)
          ? bodyMessage.join('; ')
          : String(bodyMessage ?? body);

        if (!serverError) {
          detail = record.error ?? record.detail ?? null;
        }
      }
    }

    response.status(status).json({
      statusCode: status,
      message,
      ...(detail !== null ? { detail } : {}),
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
