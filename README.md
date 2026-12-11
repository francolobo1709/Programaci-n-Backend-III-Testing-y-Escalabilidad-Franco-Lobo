# ShipNow API — Arquitectura por Capas, Mocking y Manejo Profesional de Errores

API de logística y envíos **ShipNow** organizada bajo una arquitectura profesional en 3 capas (**Controller → Service → Repository**), con validación centralizada de entorno al arranque (*fail-fast*), catálogo inmutable de constantes de dominio (`Object.freeze`), módulo de **Mocking y Carga de Datos de Prueba** (`/api/mocks`) y **Capa Centralizada de Manejo de Errores** (`CustomError` + `ERROR_DICTIONARY` + `errorHandler`).

---

## 1. Estructura del Proyecto

```text
shipnow-api/
├── src/
│   ├── config/
│   │   ├── env.config.js           # Único punto de lectura y validación de process.env (dotenv)
│   │   ├── db.config.js            # Conexión a MongoDB consumiendo envConfig
│   │   └── index.js                # Barril de exportación de configuración
│   ├── constants/
│   │   └── index.js                # ROLES, PRODUCT_STATUS, ORDER_STATUS, DELIVERY_STATUS, DELIVERY_TO_ORDER_STATUS, PRIORITIES, MOCK_LIMITS, HTTP_STATUS (Object.freeze)
│   ├── errors/
│   │   ├── errorDictionary.js      # Diccionario centralizado e inmutable de códigos, status HTTP y mensajes
│   │   └── CustomError.js          # Clase de error personalizado del dominio (isOperational, code, statusCode, details)
│   ├── middlewares/
│   │   └── error.middleware.js     # notFoundHandler y errorHandler global (único generador de respuestas HTTP de error)
│   ├── controllers/
│   │   ├── products.controller.js
│   │   ├── users.controller.js
│   │   ├── orders.controller.js
│   │   ├── deliveries.controller.js
│   │   └── mocks.controller.js     # Controladores limpios: derivan todos los errores a next(error)
│   ├── mocks/
│   │   ├── users.mock.js           # Generador de usuarios/clientes/repartidores con password hasheado (bcrypt)
│   │   ├── orders.mock.js          # Generador de pedidos con cálculo real de totales y estados/prioridades
│   │   └── deliveries.mock.js      # Generador de entregas vinculadas a pedidos y repartidores (DRIVER)
│   ├── models/
│   │   ├── product.model.js
│   │   ├── user.model.js
│   │   ├── order.model.js
│   │   └── delivery.model.js
│   ├── repositories/
│   │   ├── products.repository.js
│   │   ├── users.repository.js
│   │   ├── orders.repository.js
│   │   └── deliveries.repository.js
│   ├── routes/
│   │   ├── products.router.js
│   │   ├── users.router.js
│   │   ├── orders.router.js
│   │   ├── deliveries.router.js
│   │   └── mocks.router.js         # Rutas mínimas: solo conectan path → Controller
│   ├── services/
│   │   ├── products.service.js
│   │   ├── users.service.js
│   │   ├── orders.service.js
│   │   ├── deliveries.service.js
│   │   └── mocks.service.js        # Orquestación de mocks, validaciones y lanzamiento de CustomError
│   ├── app.js                      # Configuración Express, montaje de routers, notFoundHandler y errorHandler
│   └── server.js                   # Arranque del servidor HTTP tras conectar la base de datos
├── test/
│   ├── mocks.test.js               # Pruebas de integración en runtime para /api/mocks
│   └── errors.test.js              # Pruebas de integración en runtime para la capa de errores
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 2. Instrucciones para Correr el Proyecto Localmente

1. **Requisitos previos:** Node.js 18+ y una base de datos MongoDB (MongoDB Atlas o instancia local).
2. **Instalar dependencias:**
   ```bash
   npm install
   ```
3. **Configurar variables de entorno:**
   Crear el archivo `.env` a partir de `.env.example`:
   ```bash
   cp .env.example .env
   ```
   *(En Windows PowerShell: `copy .env.example .env`)*

   Completar las variables requeridas en `.env`:
   ```env
   PORT=8080
   MONGODB_URI=mongodb+srv://<db_user>:<db_password>@<cluster>.mongodb.net/shipnow?retryWrites=true&w=majority
   NODE_ENV=development
   ```
4. **Iniciar el servidor:**
   - Modo desarrollo (`--watch`):
     ```bash
     npm run dev
     ```
   - Modo producción:
     ```bash
     npm start
     ```
5. **Ejecutar pruebas de verificación en runtime:**
   ```bash
   npm test
   ```

---

## 3. Manejo Profesional y Centralizado de Errores — Pre-entrega Módulo 3

Toda la gestión de errores de **ShipNow API** está centralizada en una capa común, eliminando cualquier respuesta de error aislada en rutas o controladores:

- **Flujo de errores por capas:**
  1. **Services (`src/services/`):** Detectan violaciones de reglas de negocio y lanzan `CustomError.fromDictionary(ERROR_DICTIONARY.xxx, ...)` (`src/errors/CustomError.js`).
  2. **Controllers (`src/controllers/`):** No construyen respuestas de error; ante cualquier excepción invocan únicamente `return next(error)`.
  3. **Middleware global (`src/middlewares/error.middleware.js`):**
     - `notFoundHandler` deriva cualquier ruta inexistente a `next(CustomError.fromDictionary(ERROR_DICTIONARY.ROUTE_NOT_FOUND, ...))`.
     - `errorHandler` normaliza `CustomError`, `SyntaxError` (JSON mal formado), `CastError` / `ValidationError` de Mongoose, duplicados `E11000` de MongoDB y errores inesperados en una única respuesta HTTP JSON uniforme.

### Estructura Uniforme de Respuesta de Error

Todos los errores de la API responden con el mismo contrato JSON:

```json
{
  "ok": false,
  "error": {
    "code": "MOCK_INVALID_QTY",
    "message": "El parámetro \"qty\" debe ser un número entero mayor o igual a 0",
    "status": 400,
    "details": {
      "field": "qty",
      "received": "-5",
      "min": 0,
      "max": 500
    }
  }
}
```

*(El campo `details` es opcional y solo se incluye cuando aporta contexto útil como valores permitidos o límites).*

### Diccionario de Errores (`src/errors/errorDictionary.js`)

| Código (`error.code`) | HTTP Status | Uso en ShipNow |
| :--- | :---: | :--- |
| `ROUTE_NOT_FOUND` | `404` | Ruta HTTP inexistente |
| `INVALID_JSON` | `400` | Cuerpo de la petición con JSON mal formado |
| `INVALID_ID` | `400` | Identificador MongoDB ObjectId con formato inválido |
| `VALIDATION_ERROR` | `400` | Campos obligatorios faltantes o valores fuera de rango |
| `PRODUCT_NOT_FOUND` | `404` | Producto inexistente o dado de baja lógica |
| `INSUFFICIENT_STOCK` | `400` | Intento de dejar el stock de un producto por debajo de 0 |
| `USER_NOT_FOUND` | `404` | Usuario, cliente o repartidor inexistente |
| `USER_EMAIL_CONFLICT` | `409` | Intento de registrar o actualizar un email ya existente |
| `INVALID_ROLE` | `400` | Rol fuera de `ROLES` (`ADMIN`, `USER`, `CUSTOMER`, `DRIVER`) |
| `ORDER_NOT_FOUND` | `404` | Pedido inexistente |
| `INVALID_ORDER_STATUS` | `400` | Estado fuera de `ORDER_STATUS` |
| `INVALID_PRIORITY` | `400` | Prioridad fuera de `PRIORITIES` (`LOW`, `NORMAL`, `HIGH`) |
| `DELIVERY_NOT_FOUND` | `404` | Entrega inexistente |
| `INVALID_DELIVERY_STATUS` | `400` | Estado fuera de `DELIVERY_STATUS` |
| `INVALID_DRIVER_ROLE` | `400` | Usuario asignado como repartidor sin rol `DRIVER` |
| `MOCK_INVALID_QTY` | `400` | Cantidad negativa, no numérica, decimal o superior a `MOCK_LIMITS.MAX_QTY` (`500`) |
| `MOCK_EMPTY_PAYLOAD` | `400` | `POST /api/mocks/generateData` con `users`, `orders` y `deliveries` en `0` |
| `MOCK_GENERATION_ERROR` | `500` | Falla controlada durante la generación o carga masiva en MongoDB |
| `DATABASE_CONFLICT` | `409` | Error de clave única duplicada en MongoDB (`E11000`) |
| `INTERNAL_ERROR` | `500` | Error inesperado no controlado |

### Cómo Probar Casos Inválidos (Dominio y Mocks)

1. **ID inválido en productos (`400` → `INVALID_ID`):**
   ```bash
   curl http://localhost:8080/api/products/id-invalido
   ```
2. **Usuario inexistente (`404` → `USER_NOT_FOUND`):**
   ```bash
   curl http://localhost:8080/api/users/665f4d0a8f9a1b001234abce
   ```
3. **Rol inválido (`400` → `INVALID_ROLE`):**
   ```bash
   curl "http://localhost:8080/api/users?role=INEXISTENTE"
   ```
4. **Estado inválido en pedidos o entregas (`400` → `INVALID_ORDER_STATUS` / `INVALID_DELIVERY_STATUS`):**
   ```bash
   curl "http://localhost:8080/api/orders?status=FAKE"
   curl "http://localhost:8080/api/deliveries?status=FAKE"
   ```
5. **Cantidad negativa o superior al máximo en mocks (`400` → `MOCK_INVALID_QTY`):**
   ```bash
   curl "http://localhost:8080/api/mocks/mockingusers?qty=-5"
   curl "http://localhost:8080/api/mocks/mockingusers?qty=10000"
   ```
6. **Carga vacía en mocks (`400` → `MOCK_EMPTY_PAYLOAD`):**
   ```bash
   curl -X POST http://localhost:8080/api/mocks/generateData \
     -H "Content-Type: application/json" \
     -d '{"users": 0, "orders": 0, "deliveries": 0}'
   ```
7. **JSON mal formado (`400` → `INVALID_JSON`):**
   ```bash
   curl -X POST http://localhost:8080/api/mocks/generateData \
     -H "Content-Type: application/json" \
     -d '{"users": 2, "orders": }'
   ```
8. **Ruta inexistente (`404` → `ROUTE_NOT_FOUND`):**
   ```bash
   curl http://localhost:8080/api/ruta-inexistente
   ```

---

## 4. Módulo de Mocking y Carga de Datos (`/api/mocks`) — Pre-entrega Módulo 2

El módulo de mocking permite tanto **simular datos en memoria** (sin guardarlos en MongoDB) como **insertar lotes de prueba relacionales en MongoDB** respetando las 3 capas (**Router → MocksController → MocksService → Repositories → Models**) y las constantes congeladas de `src/constants/index.js`.

### Reglas de Consistencia, Límites y Relaciones Aplicadas
- **Límite de volumen (`MOCK_LIMITS.MAX_QTY = 500`):** Tanto `qty`/`count` como `users`, `orders` y `deliveries` validan que el valor sea un entero entre `0` y `500`.
- **Usuarios y Repartidores (`src/mocks/users.mock.js`):** Contraseña `"coder123"` hasheada con `bcrypt` y roles válidos de `ROLES` (`CUSTOMER`, `DRIVER`, `USER`, `ADMIN`).
- **Pedidos (`src/mocks/orders.mock.js`):** Asociados a `customer` válido, con `total` calculado a partir de `items` (`quantity * price`), estados de `ORDER_STATUS` y prioridades de `PRIORITIES`.
- **Entregas (`src/mocks/deliveries.mock.js`):** Asociadas a `order` y a repartidores con rol `ROLES.DRIVER` (o `driver: null` si el estado es `DELIVERY_STATUS.PENDING`).
- **Sincronización entrega ↔ pedido (`DELIVERY_TO_ORDER_STATUS`):** El estado de cada pedido se deriva del estado de su entrega asociada.
- **Respuesta compacta y segura:** `POST /api/mocks/generateData` devuelve únicamente `inserted` y `sampleIds`, sin exponer arreglos masivos ni hashes de contraseña.
- **Carga exclusiva por `POST`:** `/generateData` y `/seed` solo aceptan `POST` (`GET` devuelve `404` `ROUTE_NOT_FOUND`).

### Endpoints de Mocking Disponibles

| Método | Ruta (y alias soportado) | Persiste en DB | Descripción |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/mocks/mockingusers` *(o `/api/mocks/users?qty=2`)* | No | Genera usuarios y repartidores simulados en memoria (por defecto `50`, máximo `500`, admite `?role=DRIVER`). |
| `GET` | `/api/mocks/mockingorders` *(o `/api/mocks/orders?count=25`)* | No | Genera pedidos simulados en memoria (por defecto `50`, máximo `500`). |
| `GET` | `/api/mocks/mockingdeliveries` *(o `/api/mocks/deliveries?qty=5`)* | No | Genera entregas simuladas en memoria asociadas a pedidos y repartidores (`ROLES.DRIVER`). |
| `POST` | `/api/mocks/generateData` *(o `/api/mocks/seed?qty=10`)* | **Sí** | Inserta en MongoDB `users`, `orders` y `deliveries` devolviendo `inserted` y `sampleIds`. |

Ejemplo de inserción con `POST /api/mocks/generateData`:

```bash
curl -X POST http://localhost:8080/api/mocks/generateData \
  -H "Content-Type: application/json" \
  -d '{"users": 6, "orders": 4, "deliveries": 4}'
```

Respuesta (`201 Created`):

```json
{
  "ok": true,
  "message": "Datos de prueba insertados correctamente en MongoDB",
  "data": {
    "inserted": {
      "users": 6,
      "orders": 4,
      "deliveries": 4
    },
    "sampleIds": {
      "users": ["6749a200c9d8e70012340010", "6749a200c9d8e70012340011", "6749a200c9d8e70012340012"],
      "orders": ["6749a200c9d8e70012340020", "6749a200c9d8e70012340021", "6749a200c9d8e70012340022"],
      "deliveries": ["6749a200c9d8e70012340030", "6749a200c9d8e70012340031", "6749a200c9d8e70012340032"]
    }
  }
}
```

---

## 5. Resumen General de Endpoints del Dominio ShipNow

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/health` | Healthcheck del servicio (`shipnow-api`) |
| `GET` | `/api/products` | Lista productos activos (`?available=true` filtra solo `AVAILABLE`) |
| `GET` | `/api/products/:id` | Obtiene un producto por ID |
| `POST` | `/api/products` | Crea un producto calculando `status` según `stock` |
| `PUT` | `/api/products/:id` | Actualiza un producto y recalcula su `status` |
| `PATCH` | `/api/products/:id/stock` | Ajusta el stock (`{ "deltaStock": 5 }`) y sincroniza `status` |
| `DELETE` | `/api/products/:id` | Baja lógica de un producto (`isDeleted: true`) |
| `GET` | `/api/users` | Lista usuarios activos (`?role=DRIVER` filtra por rol) |
| `GET` | `/api/users/:id` | Obtiene un usuario por ID |
| `POST` | `/api/users` | Crea un usuario validando `ROLES` (`ADMIN`, `USER`, `CUSTOMER`, `DRIVER`) |
| `PUT` | `/api/users/:id` | Actualiza datos de un usuario |
| `PATCH` | `/api/users/:id/role` | Actualiza el rol de un usuario |
| `DELETE` | `/api/users/:id` | Baja lógica de un usuario (`isActive: false`) |
| `GET` | `/api/orders` | Lista pedidos con cliente populado (`?status=` y `?priority=`) |
| `GET` | `/api/orders/:id` | Obtiene detalle de un pedido por ID |
| `POST` | `/api/orders` | Crea un pedido calculando el `total` de sus ítems |
| `PATCH` | `/api/orders/:id/status` | Cambia el estado de un pedido validando `ORDER_STATUS` |
| `GET` | `/api/deliveries` | Lista entregas con pedido y repartidor populados (`?status=` y `?priority=`) |
| `GET` | `/api/deliveries/:id` | Obtiene detalle de una entrega por ID |
| `POST` | `/api/deliveries` | Crea una entrega validando que el `driver` tenga rol `DRIVER` |
| `PATCH` | `/api/deliveries/:id/status` | Actualiza estado de entrega y sincroniza el estado del pedido |
