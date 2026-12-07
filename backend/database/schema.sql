-- =============================================================
--  Esquema base (genérico) — MySQL 8
--  Solo contiene tablas transversales: usuarios y logs_integracion.
--  Las tablas de dominio se agregan durante el desarrollo del reto.
-- =============================================================

CREATE TABLE IF NOT EXISTS usuarios (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  nombre        VARCHAR(120)  NOT NULL,
  email         VARCHAR(160)  NOT NULL,
  password_hash VARCHAR(100)  NOT NULL,
  rol           VARCHAR(30)   NOT NULL DEFAULT 'usuario',
  activo        TINYINT(1)    NOT NULL DEFAULT 1,
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_email (email),
  KEY idx_usuarios_rol (rol)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Auditoría de llamadas a APIs externas (lo escribe utils/httpLogger.js)
CREATE TABLE IF NOT EXISTS logs_integracion (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  servicio           VARCHAR(80)     NOT NULL,
  metodo             VARCHAR(10)     NOT NULL,
  endpoint           VARCHAR(1000)   NOT NULL,
  codigo_http        SMALLINT        NULL COMMENT 'NULL si no hubo respuesta (timeout / red)',
  exito              TINYINT(1)      NOT NULL DEFAULT 0,
  duracion_ms        INT UNSIGNED    NULL,
  resumen_respuesta  TEXT            NULL,
  mensaje_error      VARCHAR(255)    NULL,
  created_at         TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_logs_servicio (servicio),
  KEY idx_logs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
