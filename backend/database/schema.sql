-- =============================================================
--  AgroConecta Mantaro — Esquema MySQL 8
--  Transversales (boilerplate): usuarios, logs_integracion
--  Dominio: zonas, productos, precios_referencia, lotes, pedidos,
--           pedido_detalle, eventos_trazabilidad
-- =============================================================

CREATE TABLE IF NOT EXISTS usuarios (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  nombre        VARCHAR(120)  NOT NULL,
  email         VARCHAR(160)  NOT NULL,
  password_hash VARCHAR(100)  NOT NULL,
  rol           VARCHAR(30)   NOT NULL DEFAULT 'comprador' COMMENT 'productor | comprador | admin',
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

-- Distritos productores del Valle del Mantaro (coordenadas: Open-Meteo Geocoding / GeoNames)
CREATE TABLE IF NOT EXISTS zonas (
  id         SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre     VARCHAR(80)   NOT NULL,
  provincia  VARCHAR(60)   NOT NULL,
  latitud    DECIMAL(8,5)  NOT NULL,
  longitud   DECIMAL(8,5)  NOT NULL,
  altitud_m  SMALLINT      NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_zonas_nombre (nombre, provincia)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS productos (
  id         SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre     VARCHAR(80)  NOT NULL,
  categoria  VARCHAR(40)  NOT NULL COMMENT 'Tubérculos y raíces | Hortalizas | Legumbres | Cereales',
  PRIMARY KEY (id),
  UNIQUE KEY uq_productos_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Precios mayoristas oficiales (MIDAGRI-SISAP, fuente EMMSA-GMML)
CREATE TABLE IF NOT EXISTS precios_referencia (
  id              INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  producto_id     SMALLINT UNSIGNED NOT NULL,
  producto_fuente VARCHAR(80)       NOT NULL COMMENT 'Nombre exacto en el boletín',
  mercado         VARCHAR(80)       NOT NULL,
  fecha           DATE              NOT NULL,
  unidad_medida   VARCHAR(30)       NOT NULL,
  equiv_kg        DECIMAL(6,2)      NOT NULL,
  precio_unidad   DECIMAL(8,2)      NOT NULL,
  precio_kg       DECIMAL(8,2)      NOT NULL,
  precio_kg_7d    DECIMAL(8,2)      NULL COMMENT 'Promedio últimos 7 días por kg',
  fuente          VARCHAR(255)      NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_precio (producto_id, mercado, fecha),
  CONSTRAINT fk_precio_producto FOREIGN KEY (producto_id) REFERENCES productos(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS lotes (
  id                  INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  codigo_trazabilidad CHAR(10)          NOT NULL COMMENT 'Aleatorio, no secuencial',
  productor_id        INT UNSIGNED      NOT NULL,
  producto_id         SMALLINT UNSIGNED NOT NULL,
  zona_id             SMALLINT UNSIGNED NOT NULL,
  variedad            VARCHAR(60)       NULL,
  cantidad_kg         DECIMAL(10,2)     NOT NULL,
  disponible_kg       DECIMAL(10,2)     NOT NULL,
  precio_kg           DECIMAL(8,2)      NOT NULL,
  fecha_cosecha       DATE              NOT NULL,
  descripcion         VARCHAR(255)      NULL,
  estado              ENUM('activo','pausado','agotado') NOT NULL DEFAULT 'activo',
  created_at          TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lotes_codigo (codigo_trazabilidad),
  KEY idx_lotes_catalogo (estado, producto_id, zona_id),
  KEY idx_lotes_productor (productor_id),
  CONSTRAINT fk_lote_productor FOREIGN KEY (productor_id) REFERENCES usuarios(id),
  CONSTRAINT fk_lote_producto  FOREIGN KEY (producto_id)  REFERENCES productos(id),
  CONSTRAINT fk_lote_zona      FOREIGN KEY (zona_id)      REFERENCES zonas(id),
  CONSTRAINT chk_lote_cantidades CHECK (cantidad_kg > 0 AND disponible_kg >= 0 AND disponible_kg <= cantidad_kg),
  CONSTRAINT chk_lote_precio CHECK (precio_kg > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pedidos (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  comprador_id  INT UNSIGNED  NOT NULL,
  productor_id  INT UNSIGNED  NOT NULL COMMENT 'Un pedido = un productor (simplifica despacho)',
  estado        ENUM('pendiente','aceptado','rechazado','cancelado','despachado','entregado') NOT NULL DEFAULT 'pendiente',
  total         DECIMAL(10,2) NOT NULL,
  nota          VARCHAR(255)  NULL,
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pedidos_comprador (comprador_id, estado),
  KEY idx_pedidos_productor (productor_id, estado),
  CONSTRAINT fk_pedido_comprador FOREIGN KEY (comprador_id) REFERENCES usuarios(id),
  CONSTRAINT fk_pedido_productor FOREIGN KEY (productor_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pedido_detalle (
  id           INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  pedido_id    INT UNSIGNED  NOT NULL,
  lote_id      INT UNSIGNED  NOT NULL,
  cantidad_kg  DECIMAL(10,2) NOT NULL,
  precio_kg    DECIMAL(8,2)  NOT NULL COMMENT 'Copia histórica del precio al momento del pedido',
  subtotal     DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_detalle_lote (lote_id),
  CONSTRAINT fk_detalle_pedido FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
  CONSTRAINT fk_detalle_lote   FOREIGN KEY (lote_id)   REFERENCES lotes(id),
  CONSTRAINT chk_detalle_cantidad CHECK (cantidad_kg > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eventos_trazabilidad (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  lote_id      INT UNSIGNED    NOT NULL,
  pedido_id    INT UNSIGNED    NULL,
  tipo         VARCHAR(30)     NOT NULL COMMENT 'cosecha | publicado | pedido | aceptado | rechazado | cancelado | despachado | entregado',
  descripcion  VARCHAR(255)    NOT NULL,
  usuario_id   INT UNSIGNED    NULL,
  created_at   TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_eventos_lote (lote_id, created_at),
  KEY idx_eventos_pedido (pedido_id, tipo),
  CONSTRAINT fk_evento_lote    FOREIGN KEY (lote_id)    REFERENCES lotes(id),
  CONSTRAINT fk_evento_pedido  FOREIGN KEY (pedido_id)  REFERENCES pedidos(id),
  CONSTRAINT fk_evento_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
--  Vista analítica: una fila por ítem vendido (pedidos válidos)
--  Base de los indicadores del panel admin y del reporte CSV.
-- =============================================================
CREATE OR REPLACE VIEW vw_ventas AS
SELECT pe.id            AS pedido_id,
       pe.estado,
       pe.created_at    AS fecha_pedido,
       d.cantidad_kg,
       d.precio_kg,
       d.subtotal,
       p.id             AS producto_id,
       p.nombre         AS producto,
       p.categoria,
       z.id             AS zona_id,
       z.nombre         AS zona,
       z.provincia,
       (SELECT pr.precio_kg FROM precios_referencia pr
         WHERE pr.producto_id = p.id ORDER BY pr.fecha DESC LIMIT 1) AS ref_precio_kg
  FROM pedidos pe
  JOIN pedido_detalle d ON d.pedido_id = pe.id
  JOIN lotes l          ON l.id = d.lote_id
  JOIN productos p      ON p.id = l.producto_id
  JOIN zonas z          ON z.id = l.zona_id
 WHERE pe.estado NOT IN ('rechazado', 'cancelado');
