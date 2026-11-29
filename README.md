# Panel Administrativo — Talleres Comunitarios Padre Hurtado (`talleresPH`)

Plataforma web administrativa desarrollada para la **Municipalidad / CESFAM de Padre Hurtado**, diseñada para la gestión operativa de talleres comunitarios de salud, administración de profesores/monitores y visualización de indicadores analíticos.

---

## 📋 Características Principales

* **Tablero Analítico (`General`):** Visualización de KPIs en tiempo real (Talleres Activos, Asistencia General vs. Meta, Tasa de Deserción, Usuarios Enrolados), gráficos interactivos de asistencia mensual, distribución demográfica por edad y resumen por programa de salud.
* **Gestión de Oferta de Talleres (`/talleres`):** CRUD completo con búsqueda en tiempo real, filtros combinados por programa y estado (`Activo` / `Suspendido`), asignación de monitores y control de cupos.
* **Gestión de Profesores (`/profesores`):** Administración de profesionales y monitores de salud, visualización de talleres asignados y panel de detalle expandible.
* **Sistema de Notificaciones:** Alertas rápidas en la cabecera sobre talleres sin profesor asignado o talleres suspendidos.

---

## 🛠️ Stack Tecnológico

* **Front-end:** Next.js 16.4 (App Router), React 19, TypeScript 5.6
* **Estilos:** CSS puro modularizado (`globals.css`, `dashboard.css`, `talleres.css`, `profesores.css`)
* **API Local (Modo Simulado):** Servidor HTTP nativo de Node.js (`api-server.js`)
* **Testing:** QUnit 2.26 + `tsx`

---

## 🚀 Instalación y Configuración Inicial

1. **Clonar el repositorio e ingresar al directorio del proyecto:**
   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd panel-talleres-api
   ```

2. **Instalar las dependencias:**
   ```bash
   npm install
   ```

3. **Configurar las variables de entorno:**
   Crea un archivo `.env.local` en la raíz del proyecto a partir del ejemplo incluido:
   ```bash
   cp .env.example .env.local
   ```

---

## 🔄 Modos de Funcionamiento

El sistema soporta dos modos de operación según el entorno de pruebas o despliegue:

### Modo 1: Ejecución con API Simulada Local (`api-server.js`)

Ideal para desarrollo front-end rápido, demostraciones y pruebas aisladas sin depender de la base de datos ni de los microservicios externos.

* **¿Cómo funciona?**
  Levanta un servidor Node.js nativo en el puerto `4000` que carga en **memoria RAM** los datos semilla ubicados en `data/db.json`, `data/config.json` y `data/stats.json`. Todas las operaciones CRUD (`POST`, `PUT`, `DELETE`) actualizan el estado en memoria mientras el proceso esté activo (al reiniciar el servidor, los datos vuelven a su estado inicial). Si la API en el puerto `4000` está apagada, el hook `useDB.ts` activa automáticamente un respaldo local (`SEED_DB`) para que la interfaz siga operando.

* **Pasos para ejecutar (requiere 2 terminales abiertas):**

  **Terminal 1 — Iniciar la API simulada (puerto 4000):**
  ```bash
  npm run api
  ```

  **Terminal 2 — Iniciar el portal web Next.js (puerto 3000):**
  ```bash
  npm run dev
  ```

* **URLs de verificación:**
  * Portal Web: `http://localhost:3000`
  * Estado de la API: `http://localhost:4000/api/health`
  * Datos completos en memoria: `http://localhost:4000/api/db`

---

### Modo 2: Conexión con Back-end Real (Microservicios / Base de Datos Compartida)

Diseñado para operar conectado al ecosistema real compartido con la aplicación móvil híbrida (`talleresPH` en Angular/Ionic), sincronizando talleres, profesores, inscripciones y asistencias contra una base de datos relacional.

* **¿Cómo funciona?**
  En este modo no se utiliza `api-server.js`. El front-end apunta directamente a la URL base de tus microservicios locales o remotos (a través de red privada VPN o entorno local Docker), consumiendo los endpoints reales de `Auth`, `Catalog` e `Inscriptions` y persistiendo cada cambio directamente en la base de datos.

* **Pasos para ejecutar:**

  1. **Asegúrate de tener levantados tus microservicios de back-end** (en Docker o en local) y verifica que tengan CORS habilitado para `http://localhost:3000`.

  2. **Configura `.env.local` apuntando a tu back-end:**
     * *Si pruebas contra tu back-end local (ejemplo puerto 8080 o 3001):*
       ```env
       NEXT_PUBLIC_API_URL=http://localhost:8080/api
       ```
     * *Si pruebas contra el servidor remoto de integración (vía VPN):*
       ```env
       NEXT_PUBLIC_API_URL=http://100.105.160.34:4000/api
       ```

  3. **Inicia únicamente el servidor web de Next.js:**
     ```bash
     npm run dev
     ```

---

## 🧪 Comandos Útiles

Ejecutar la suite completa de pruebas unitarias e integridad referencial (QUnit):
```bash
npm test
```

Verificar tipos de TypeScript sin compilar archivos:
```bash
npx tsc --noEmit
```

Generar compilación optimizada para producción:
```bash
npm run build
```

Iniciar el servidor en modo producción (requiere haber ejecutado `npm run build` previamente):
```bash
npm start
```

---

## 📁 Estructura del Proyecto

```text
panel-talleres-api/
├── .env.example              # Plantilla de variables de entorno
├── api-server.js             # Servidor API REST simulado en Node.js (puerto 4000)
├── app/
│   ├── layout.tsx            # Layout base con Sidebar persistente
│   ├── globals.css           # Variables institucionales, estilos globales y media queries
│   ├── page.tsx              # Vista "General" (Tablero Analítico y gráficos SVG)
│   ├── dashboard.css         # Estilos y animaciones del tablero analítico
│   ├── talleres/             # Vista CRUD y filtros de Talleres
│   └── profesores/           # Vista CRUD y detalle expandible de Profesores
├── components/
│   ├── Modal.tsx             # Modal accesible con cierre por tecla Escape y blur
│   ├── PageHeader.tsx        # Cabecera con fecha dinámica y campana de alertas
│   └── Sidebar.tsx           # Navegación lateral y menú responsivo móvil
├── data/
│   ├── config.json           # Programas de salud, días hábiles y paleta de colores
│   ├── db.json               # Datos semilla iniciales de talleres y profesores
│   └── stats.json            # Métricas históricas para el dashboard
├── lib/
│   ├── db.ts                 # Helpers de color y exportación de constantes semilla
│   ├── types.ts              # Definiciones de tipos e interfaces TypeScript
│   ├── useDB.ts              # Hook de estado y sincronización con la API
│   └── utils.ts              # Normalización de texto y generación de IDs
└── tests/
    ├── validators.ts         # Reglas de validación de formularios
    ├── validators.test.ts    # Pruebas unitarias de validadores
    └── db.test.ts            # Pruebas de integridad referencial de datos
```
