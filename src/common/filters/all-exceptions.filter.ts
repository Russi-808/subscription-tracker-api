import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class CatchAllExceptions implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | object = 'Internal server error';
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      message =
        typeof res === 'object' && res !== null && 'message' in res
          ? (res as { message: string | string[] }).message
          : res;
    } else if (typeof exception === 'object' && exception !== null) {
      const err = exception as { code?: string; cause?: { code?: string } };
      const code = err.code || err.cause?.code;
      if (code === '23505' || code === 'P2002') {
        status = HttpStatus.CONFLICT;
        message = 'Record with this value already exists';
      } else if (code === '23503' || code === 'P2003') {
        status = HttpStatus.BAD_REQUEST;
        message = 'Invalid reference ID';
      }
    }
    if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
      console.error('Unhandled exception:', exception);
    }
    response.status(status).json({
      statusCode: status,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
