# Frontend CampusLab

Aplicación Angular para gestionar recursos académicos, reservas, notificaciones, documentos y auditoría.

## Acceso

La aplicación se publica mediante API Gateway:

```text
https://wktaaga6j4.execute-api.us-east-1.amazonaws.com
```

El frontend también puede ejecutarse localmente durante el desarrollo.

## Tecnologías

- Angular y TypeScript.
- Microsoft Authentication Library (MSAL).
- Microsoft Entra ID.
- Angular Router y HttpClient.
- Nginx y Docker.

## Autenticación

MSAL permite iniciar y cerrar sesión con Microsoft Entra ID. El interceptor adjunta el Access Token a las solicitudes protegidas y los guards controlan la navegación según la sesión y el rol.

La autorización también se realiza en el BFF y en los microservicios.

Archivos principales:

```text
src/app/core/auth/msal-config.ts
src/app/core/auth/role.guard.ts
src/app/app.routes.ts
```

El scope solicitado es:

```text
api://3bdd9813-1e51-4686-a89a-760ac0531de9/access_as_user
```

El origen desde donde se abre la aplicación debe estar registrado como redirección SPA en Microsoft Entra ID.

## Módulos

- Dashboard con información del usuario y accesos según rol.
- Catálogo de recursos.
- Creación y gestión de reservas.
- Notificaciones y descarga de documentos PDF.
- Auditoría de eventos.
- Administración de colas, exchanges y bindings RabbitMQ.

La administración de tópicos Kafka se expone mediante la API administrativa protegida y la herramienta Kafka UI se utiliza por separado; no está integrada como una vista del frontend.

La reportería de indicadores de negocio continúa como módulo pendiente. Las métricas que muestran las interfaces de RabbitMQ o Kafka corresponden a la mensajería y no reemplazan la reportería del negocio.

## Roles

- Cliente: consulta el catálogo, administra el flujo permitido de sus reservas y consulta sus notificaciones y documentos.
- Operador: gestiona reservas y consulta notificaciones y documentos autorizados.
- Admin: administra recursos y reservas, accede a auditoría y administra la mensajería.
- Auditor: consulta auditoría.

Los permisos visuales del frontend no sustituyen la autorización del backend.

## Desarrollo local

Instala las dependencias desde el lockfile:

```powershell
npm ci
```

Inicia el servidor de desarrollo:

```powershell
npm start
```

Dirección local:

```text
http://localhost:4200
```

El backend se consume mediante API Gateway, configurado por la variable de entorno `API_BASE_URL`.

## Compilación

```powershell
npm run build
```

La salida utilizada por Docker es:

```text
dist/frontend-campuslab/browser
```

## Despliegue

El Dockerfile compila Angular y publica los archivos mediante Nginx. La configuración de Nginx incluye fallback a `index.html` para permitir recargar las rutas de Angular.

En EC2, el contenedor se publica en el puerto `4200` del host. API Gateway entrega el frontend por HTTPS.

La guía de despliegue de los servicios está en el repositorio `infra-campuslab`.
