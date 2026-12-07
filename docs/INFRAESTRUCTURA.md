# Infraestructura, despliegue y seguridad (CES03N2)

## 1. Topología

### Desarrollo (laboratorio)

```
 Celular (QR) ──Wi-Fi── PC del equipo
                         ├── Vite :5173 ──proxy /api──► Express :4000 ──► MySQL :3306
                         │                                   │
                         │                                   ├──HTTPS──► api.open-meteo.com   (clima)
                         │                                   └──HTTPS──► router.project-osrm.org (rutas)
```

### Producción (un solo servidor, propuesta)

```
 Internet ──HTTPS 443──► Nginx / Caddy (certificado TLS)
                              └──► Node + Express :4000  (SERVE_FRONTEND=true sirve frontend/dist)
                                        └──► MySQL 8 :3306 (sin acceso desde fuera; solo localhost)
```

- **Un solo proceso:** al compilar el frontend (`npm run build`), el backend lo sirve en el mismo puerto. Así hay un solo origen y menos superficie de CORS. Está probado en local en el puerto 4100.
- **Escalabilidad:** la API no guarda sesión (JWT), así que se pueden levantar varias instancias detrás del proxy. Lo único en memoria es el limitador de intentos y las cachés; con varias instancias habría que pasarlos a Redis.

## 2. Servicios y conectividad

| Servicio | Puerto | Cómo comprobarlo |
|----------|--------|------------------|
| API | 4000 | `GET /api/health` → `{status:"up", database:"ok"}` |
| Frontend (dev) | 5173 | Abre la app; `/api/*` pasa por el proxy |
| MySQL | 3306 | `database: "ok"` en `/api/health` |
| Open-Meteo | 443 saliente | Fila `open-meteo` en `logs_integracion` |
| OSRM | 443 saliente | Fila `osrm` en `logs_integracion` |

Para la demo desde un celular, en la misma red Wi-Fi:
1. Arranca el frontend con `npm run dev -- --host`.
2. En `backend/.env`, define `PUBLIC_APP_URL=http://<IP-de-la-PC>:5173`.

## 3. Disponibilidad y tolerancia a fallos

| Falla | Comportamiento |
|-------|----------------|
| MySQL caído al arrancar | La API arranca igual y `/api/health` informa el error; los endpoints responden 503 `DB_UNAVAILABLE` |
| Open-Meteo no responde (timeout de 10 s) | `{disponible:false}` y la interfaz muestra un aviso; la app sigue funcionando |
| OSRM no responde | El simulador usa la distancia en línea recta × 1.4 y la marca como "estimada" |
| Llamadas externas repetidas | Caché del clima de 30 min; caché de rutas permanente |
| Cierre del proceso | `SIGINT`/`SIGTERM` cierran el servidor y el pool de MySQL de forma ordenada |

## 4. Controles de seguridad implementados

| Riesgo | Control | Dónde | Prueba |
|--------|---------|-------|--------|
| Contraseñas filtradas | Hash bcrypt (10 rondas); nunca se devuelve `password_hash` | `auth.service.js` | — |
| Fuerza bruta en el login | Bloqueo tras 5 intentos fallidos por IP+email durante 15 min (HTTP 429) | `middlewares/security.js` | CP-17 |
| Acceso indebido | JWT con vencimiento (8 h) + autorización por rol + verificación de dueño en el servicio | `middlewares/auth.js`, services | CP-02b, CP-05, CP-10, CP-16 |
| Inyección SQL | Consultas 100 % parametrizadas (`?`) | `config/db.js`, services | — |
| Sobreventa / carrera | Transacción con `FOR UPDATE` y `UPDATE` condicional | `pedidos.service.js` | CP-04b |
| Clickjacking y sniffing | `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` | `middlewares/security.js` | CP-18 |
| Fuga de información | Sin `X-Powered-By`; en producción los errores 5xx no exponen detalles | `app.js`, `errorHandler.js` | Probado con `NODE_ENV=production` |
| Datos personales en la página pública | La trazabilidad no devuelve email ni id interno; el código es aleatorio y no se puede adivinar | `trazabilidad.service.js` | CP-07 |
| Secretos en el repositorio | `.env` en `.gitignore`; `JWT_SECRET` validado al arrancar (≥ 16 caracteres; no se acepta el valor de ejemplo en producción) | `config/env.js` | — |
| Abuso de las APIs externas | Caché + timeout; las llamadas solo envían coordenadas de distrito | services | — |
| Payload gigante | `express.json({ limit: '100kb' })` | `app.js` | — |

## 5. Pendiente para producción real

- HTTPS con certificado (Let's Encrypt) en el proxy inverso.
- Backups automáticos de MySQL (`mysqldump` diario) y prueba de restauración.
- Monitoreo con alertas sobre `/api/health`, por ejemplo con UptimeRobot.
- Servidor OSRM propio o un proveedor con SLA: el servidor público es de demostración.
