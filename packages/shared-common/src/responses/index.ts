export class ApiResponse<T = any> {
  public success: boolean;
  public data: T | null;
  public message: string;
  public error: any;
  public statusCode: number;

  constructor(statusCode: number, message: string, data: T | null = null, error: any = null) {
    this.statusCode = statusCode;
    this.success = statusCode >= 200 && statusCode < 300;
    this.message = message;
    this.data = data;
    this.error = error;
  }

  static success<T>(data: T, message = 'Success', statusCode = 200) {
    return new ApiResponse<T>(statusCode, message, data, null);
  }

  static error(message: string, statusCode = 500, error: any = null) {
    return new ApiResponse(statusCode, message, null, error);
  }
}

export const StandardResponse = {
  UNAUTHORIZED: { statusCode: 401, message: 'UNAUTHORIZED' },
  FORBIDDEN: { statusCode: 403, message: 'FORBIDDEN' },
  NOT_FOUND: { statusCode: 404, message: 'NOT_FOUND' },
  BAD_REQUEST: { statusCode: 400, message: 'BAD REQUEST' },
  SERVER_ERROR: { statusCode: 500, message: 'INTERNAL SERVER ERROR' }
};
