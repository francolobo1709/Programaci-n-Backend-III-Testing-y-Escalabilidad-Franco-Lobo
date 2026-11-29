# ShipNow API — Arquitectura por Capas, Mocking y Carga de Datos

API de logística y envíos **ShipNow** organizada bajo una arquitectura profesional en 3 capas (**Controller → Service → Repository**), con validación centralizada de entorno al arranque (*fail-fast*), catálogo inmutable de constantes de dominio (`Object.freeze`) y módulo de **Mocking y Carga de Datos de Prueba** (`/api/mocks`).

---

## 1. Estructura del Proyecto

```text
shipnow-api/
├── src/
│   ├── config/
│   │   ├── env.config.js           # Único punto de lectura y validación de process.env (dotenv)
│   │   ├── db.config.js            # Conexión a MongoDB Atlas consumiendo envConfig
│   │   └── index.js                # Barril de exportación de configuración
│   ├── constants/
│   │   └── index.js                # ROLES, PRODUCT_STATUS, ORDER_STATUS, DELIVERY_STATUS, PRIORITIES, HTTP_STATUS (Object.freeze)
│   ├── controllers/
│   │   ├── products.controller.js
│   │   ├── users.controller.js
│   │   ├── orders.controller.js
│   │   ├── deliveries.controller.js
│   │   └── mocks.controller.js     # Controlador HTTP para simulación y seed de datos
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
│   │   └── mocks.router.js         # Rutas bajo /api/mocks (mínimas: solo conectan path → Controller)
│   ├── services/
│   │   ├── products.service.js
│   │   ├── users.service.js
│   │   ├── orders.service.js
│   │   ├── deliveries.service.js
│   │   └── mocks.service.js        # Orquestación de mocks en memoria e inserción relacional en MongoDB
│   ├── app.js                      # Configuración Express, montaje de routers y manejador 404 en JSON
│   └── server.js                   # Arranque del servidor HTTP tras conectar la base de datos
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 2. Instrucciones para Correr el Proyecto Localmente

1. **Requisitos previos:** Node.js 18+ y una base de datos MongoDB (**MongoDB Atlas** o instancia local).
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
   MONGODB_URI=mongodb+srv://<db_user>:<db_password>@cluster-clean-match.oifes2j.mongodb.net/shipnow?retryWrites=true&w=majority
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

---

## 3. Módulo de Mocking y Carga de Datos (`/api/mocks`) — Pre-entrega Módulo 2

El módulo de mocking permite tanto **simular datos en memoria** (sin guardarlos en MongoDB) como **insertar lotes de prueba relacionales en MongoDB** respetando las 3 capas (**Router → MocksController → MocksService → Repositories → Models**) y las constantes congeladas de `src/constants/index.js`.

### Reglas de Consistencia y Relaciones Aplicadas
- **Usuarios y Repartidores (`src/mocks/users.mock.js`):** Genera usuarios con nombres reales (`Manuel`, `Pana`, `Angel`, `Lucho`, `Pedro`, `Mari`, `Franco`, etc.), contraseña `"coder123"` hasheada con `bcrypt` y roles válidos tomados exclusivamente de `ROLES` (`CUSTOMER`, `DRIVER`, `USER`, `ADMIN`).
- **Pedidos (`src/mocks/orders.mock.js`):** Cada pedido se asocia a un `customer` válido (`pedido ↔ usuario`), calcula su `total` real a partir de `items` (`quantity * price`) y asigna estados de `ORDER_STATUS` (`CREATED`, `PENDING`, `ASSIGNED`, `IN_TRANSIT`, `DELIVERED`) y prioridades de `PRIORITIES` (`LOW`, `NORMAL`, `HIGH`).
- **Entregas (`src/mocks/deliveries.mock.js`):** Cada entrega se vincula al `_id` de un pedido (`entrega ↔ pedido`) heredando su prioridad. Si el estado es `DELIVERY_STATUS.PENDING`, `driver` queda en `null`; para los demás estados (`ASSIGNED`, `IN_TRANSIT`, `DELIVERED`), se asigna exclusivamente un usuario con rol `ROLES.DRIVER` (`repartidor con rol coherente`).

### Endpoints de Mocking Disponibles

| Método | Ruta (y alias soportado) | Persiste en DB | Descripción |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/mocks/mockingusers` *(o `/api/mocks/users?qty=2`)* | No | Genera usuarios y repartidores simulados en memoria (por defecto `50`, configurable con `?qty=N`). |
| `GET` | `/api/mocks/mockingorders` *(o `/api/mocks/orders?qty=5`)* | No | Genera pedidos simulados en memoria con estados y prioridades de constantes (por defecto `50`). |
| `GET` | `/api/mocks/mockingdeliveries` *(o `/api/mocks/deliveries?qty=5`)* | No | Genera entregas simuladas en memoria asociadas a pedidos y repartidores (`ROLES.DRIVER`). |
| `POST` | `/api/mocks/generateData` *(o `/api/mocks/seed?qty=10`)* | **Sí** | Inserta en MongoDB la cantidad indicada de `users`, `orders` y `deliveries` manteniendo integridad referencial. |

### Cómo Probar los Endpoints de Mocking

#### 1) Simular usuarios sin guardar en MongoDB (`GET /api/mocks/mockingusers` o `/api/mocks/users`)
```bash
curl "http://localhost:8080/api/mocks/users?qty=2"
```
Respuesta (`200 OK`):
```json
{
  "ok": true,
  "count": 2,
  "data": [
    {
      "_id": "6749a100c9d8e70012340001",
      "name": "Manuel Gómez",
      "email": "manuel.gomez.1732880000_0_4120@shipnow.test.com",
      "password": "$2b$10$hashedPasswordWithBcrypt...",
      "role": "CUSTOMER",
      "isActive": true
    },
    {
      "_id": "6749a100c9d8e70012340002",
      "name": "Pana Fernández",
      "email": "pana.fernandez.1732880000_1_8391@shipnow.test.com",
      "password": "$2b$10$hashedPasswordWithBcrypt...",
      "role": "DRIVER",
      "isActive": true
    }
  ]
}
```

#### 2) Simular pedidos sin guardar en MongoDB (`GET /api/mocks/mockingorders` o `/api/mocks/orders`)
```bash
curl "http://localhost:8080/api/mocks/mockingorders?qty=2"
```

#### 3) Simular entregas sin guardar en MongoDB (`GET /api/mocks/mockingdeliveries` o `/api/mocks/deliveries`)
```bash
curl "http://localhost:8080/api/mocks/deliveries?qty=2"
```

#### 4) Insertar datos de prueba relacionales en MongoDB (`POST /api/mocks/generateData` o `/api/mocks/seed`)
```bash
curl -X POST http://localhost:8080/api/mocks/generateData \
  -H "Content-Type: application/json" \
  -d '{"users": 6, "orders": 4, "deliveries": 4}'
```
*(También podés ejecutar `curl -X POST "http://localhost:8080/api/mocks/seed?qty=10"` para insertar 10 usuarios rápidamente).*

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
      "users": ["6749a200c9d8e70012340010", "6749a200c9d8e70012340011"],
      "orders": ["6749a200c9d8e70012340020", "6749a200c9d8e70012340021"],
      "deliveries": ["6749a200c9d8e70012340030", "6749a200c9d8e70012340031"]
    }
  }
}
```

#### 5) Verificar los registros insertados consultando las capas del dominio
- `GET http://localhost:8080/api/users` → Lista los usuarios y repartidores insertados (ocultando `password` por proyección del `UsersRepository`).
- `GET http://localhost:8080/api/orders` → Lista los pedidos insertados con `customer` populado.
- `GET http://localhost:8080/api/deliveries` → Lista las entregas insertadas con `order` y `driver` (`role: "DRIVER"`) populados.

---

## 4. Justificación Arquitectónica: Separación entre `Service` y `Repository`

| Capa | Responsabilidad en ShipNow | Qué NO hace |
| :--- | :--- | :--- |
| **Controller** (`src/controllers/`) | Única puerta de entrada HTTP. Extrae parámetros (`req.body`, `req.params`, `req.query`), invoca al `Service` y devuelve la respuesta JSON con `HTTP_STATUS`. | No importa Mongoose, no ejecuta queries y no genera mocks ni reglas de negocio. |
| **Service** (`src/services/`) | Concentra las decisiones de negocio: calcula `AVAILABLE` / `OUT_OF_STOCK` según stock, valida que un repartidor tenga `ROLES.DRIVER` antes de asignarle una entrega, sincroniza estados entre `Delivery` y `Order`, y orquesta en `MocksService` la relación `cliente → pedido → entrega + repartidor`. | No conoce objetos HTTP (`req`, `res`) ni métodos directos de Mongoose (`.find()`, `.insertMany()`). |
| **Repository** (`src/repositories/`) | Único lugar que conoce e importa los modelos de Mongoose (`ProductModel`, `UserModel`, `OrderModel`, `DeliveryModel`). Encapsula filtros por defecto (`isDeleted: false`, `isActive: true`), proyecciones seguras (`-__v -isActive -password`), `populate` de relaciones y operaciones por lote (`createMany`). | No toma decisiones de negocio ni calcula estados o totales. |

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
| `GET` | `/api/deliveries` | Lista entregas con pedido y repartidor populados (`?status=`) |
| `GET` | `/api/deliveries/:id` | Obtiene detalle de una entrega por ID |
| `POST` | `/api/deliveries` | Crea una entrega validando que el `driver` tenga rol `DRIVER` |
| `PATCH` | `/api/deliveries/:id/status` | Actualiza estado de entrega y sincroniza el estado del pedido |
