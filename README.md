# Enterprise Case & SLA Tracker

Plataforma full-stack para gestión de casos empresariales, cálculo automático de fechas límite de **SLA** según prioridad y registro inmutable de **Audit Trail** en **Neon PostgreSQL**.

**Autor:** Luis Alejandro Piedrahita Gómez — Software Engineer Full-Stack  
**Frontend en Vercel:** https://enterprise-case-sla.vercel.app

---

## Arquitectura

- **Frontend (Vercel):** Angular (Standalone Components + Signals), KPIs de SLA en tiempo real, semáforo de vencimiento (`En tiempo`, `Por vencer`, `Vencido`), creación de casos y línea de tiempo de *Audit Trail*.
- **Backend (Java 17 + Spring Boot + Docker):** API REST (`/api/cases`, `/api/cases/{id}/status`, `/api/cases/{id}/audit`, `/api/health`) con Spring Web + Spring Data JPA, empaquetada en **Docker** (`Dockerfile` multi-stage + `docker-compose.yml`).
- **Base de Datos (Neon PostgreSQL):** Tablas `sla_cases` y `sla_audit_trail` (`db/schema.sql`).

---

## Reglas de SLA por Prioridad

| Prioridad | Tiempo límite SLA |
| :--- | :--- |
| `CRITICAL` | 4 horas |
| `HIGH` | 24 horas |
| `MEDIUM` | 48 horas |
| `LOW` | 72 horas |

---

## Ejecución con Docker (Backend)

1. Ejecuta `db/schema.sql` en tu base de datos Neon.
2. Configura las variables de entorno:
   ```env
   SPRING_DATASOURCE_URL=jdbc:postgresql://<host>/neondb?sslmode=require
   SPRING_DATASOURCE_USERNAME=neondb_owner
   SPRING_DATASOURCE_PASSWORD=<tu_password>
   ```
3. Levanta el backend con Docker:
   ```bash
   docker-compose up --build
   ```
