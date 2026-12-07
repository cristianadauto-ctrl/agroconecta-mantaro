/**
 * Error HTTP con código de estado y código semántico.
 * Lánzalo desde services/controllers; errorHandler lo convierte en respuesta JSON.
 */
export class AppError extends Error {
  constructor(statusCode, message, { code, details = null } = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code ?? AppError.defaultCode(statusCode);
    this.details = details;
    this.isOperational = true;
  }

  static defaultCode(statusCode) {
    const codes = {
      400: 'BAD_REQUEST',
      401: 'UNAUTHORIZED',
      403: 'FORBIDDEN',
      404: 'NOT_FOUND',
      409: 'CONFLICT',
      422: 'UNPROCESSABLE_ENTITY',
      502: 'BAD_GATEWAY',
      503: 'SERVICE_UNAVAILABLE',
    };
    return codes[statusCode] ?? 'INTERNAL_ERROR';
  }

  static badRequest(message = 'Solicitud inválida', details) {
    return new AppError(400, message, { details });
  }

  static unauthorized(message = 'No autenticado') {
    return new AppError(401, message);
  }

  static forbidden(message = 'No tienes permisos para esta acción') {
    return new AppError(403, message);
  }

  static notFound(message = 'Recurso no encontrado') {
    return new AppError(404, message);
  }

  static conflict(message = 'Conflicto con el estado actual del recurso', details) {
    return new AppError(409, message, { details });
  }

  static unprocessable(message = 'No se pudo procesar la solicitud', details) {
    return new AppError(422, message, { details });
  }

  static badGateway(message = 'Error al comunicarse con un servicio externo', details) {
    return new AppError(502, message, { details });
  }
}
