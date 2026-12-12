# API Reference

All responses are JSON. Unless noted as **public**, endpoints require `Authorization: Bearer <token>`.

## Error Format

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable explanation",
    "details": []
  }
}
```

## Authentication

### `POST /api/auth/register` (public)

Registers a new standard `USER` account. Any `role` field in the request body is ignored.

**Request Body:**

```json
{
  "name": "Alice",
  "email": "alice@example.com",
  "password": "Password123!"
}
```

**Responses:**
- `201 Created` — Public user object (`id`, `name`, `email`, `role`, `createdAt`; never includes `passwordHash`).
- `400 Bad Request` — `VALIDATION_ERROR` with field-level `details`.
- `409 Conflict` — `EMAIL_ALREADY_EXISTS` when the email (case-insensitive) is already registered.

### `POST /api/auth/login` (public)

Authenticates a user and returns a signed JWT.

**Request Body:**

```json
{
  "email": "alice@example.com",
  "password": "Password123!"
}
```

**Responses:**
- `200 OK` — `{ "token": "<jwt>", "user": { ... } }`.
- `400 Bad Request` — `VALIDATION_ERROR` with field-level `details`.
- `401 Unauthorized` — `INVALID_CREDENTIALS` for unknown email or wrong password.
