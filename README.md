# Plataforma de encuesta Gedeón

Esta aplicación integra una encuesta de satisfacción con un panel de administración para crear, editar y eliminar preguntas. Las respuestas y las preguntas pueden persistirse en PostgreSQL cuando se define la variable de entorno DATABASE_URL.

## Requisitos

- Node.js 18+
- PostgreSQL (opcional, si no se configura se usará almacenamiento temporal en memoria)

## Instalación

```bash
npm install
```

## Ejecutar la app

### Frontend

```bash
npm run dev
```

### Backend y frontend unidos

```bash
npm start
```

## Base de datos independiente: `gedeon_survey`

La encuesta usa su propia base de datos PostgreSQL (`gedeon_survey`), separada de cualquier otra base del servidor. Las tablas que utiliza son:

- `survey_questions`: preguntas de la encuesta (título, sección, tipo, opciones, obligatoria y orden).
- `survey_answers`: respuestas enviadas, guardadas como JSONB.

### Opción A: con Docker (recomendada)

```bash
docker compose up -d postgres
```

Esto crea el contenedor `gedeon-postgres`, la base `gedeon_survey` y ejecuta `scripts/init-db.sql` automáticamente en la primera inicialización del volumen.

### Opción B: PostgreSQL local

```sql
CREATE DATABASE gedeon_survey;
```

### Configuración y carga inicial

1. Copia `.env.example` a `.env` y ajusta `DATABASE_URL` si tus credenciales son distintas.
2. Crea el esquema y las preguntas iniciales (el comando es idempotente, se puede ejecutar varias veces):

```bash
npm run db:init
```

El servidor también crea las tablas al arrancar si `DATABASE_URL` está definida. Si no se define, la app funciona con almacenamiento temporal en memoria, y las respuestas se pierden al reiniciar.

### Esquema de la base de datos

Definido en `scripts/init-db.sql`, que es la única fuente de verdad del esquema (`scripts/seed-db.js` lo ejecuta tal cual).

| Tabla | Columna | Tipo | Notas |
|---|---|---|---|
| `survey_questions` | `id` | SERIAL | Clave primaria |
| | `title` | TEXT | Obligatorio |
| | `section` | TEXT | Por defecto vacío |
| | `type` | TEXT | `text`, `textarea`, `radio`, `select` o `rating` |
| | `options` | JSONB | Lista de opciones |
| | `required` | BOOLEAN | Por defecto `true` |
| | `order` | INTEGER | Orden de aparición |
| | `created_at` | TIMESTAMP | Fecha de creación |
| `survey_answers` | `id` | SERIAL | Clave primaria |
| | `answers` | JSONB | Obligatorio; pares `id_pregunta: respuesta` |
| | `created_at` | TIMESTAMP | Fecha de envío |

## Funcionalidades incluidas

- Encuesta de satisfacción moderna y sobria
- Panel de administración para gestionar preguntas
- Crear, editar y eliminar preguntas
- Almacenamiento de respuestas en PostgreSQL o memoria
