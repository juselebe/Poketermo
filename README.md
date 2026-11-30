# Poketermo — RPG Educativo de Termodinámica para Ingeniería

**Poketermo** es un videojuego web 2D estilo Pokémon clásico diseñado para estudiantes universitarios de ingeniería. Incluye autenticación por cédula (con cupo máximo configurable de **300 estudiantes**), persistencia en base de datos SQLite y un **Panel Docente** para consultar, filtrar y exportar el progreso del curso.

---

## Cómo ejecutar en modo producción (local)

Requiere **Node.js 22.13+** (probado en Node 24) y **npm**.

```bash
npm install
npm run build
npm start
```

Luego abre `http://localhost:3000`.

Para desarrollo con recarga rápida de Vite + servidor backend:
- Terminal 1: `npm start` (puerto `3000`)
- Terminal 2: `npm run dev` (puerto `5173`, con proxy automático de `/api` hacia `3000`)

---

## Cuentas y Acceso

- **Estudiantes (máximo 300 usuarios registrados):**
  - **Usuario:** número de cédula (solo dígitos, entre 5 y 15 caracteres).
  - **Contraseña:** el mismo número de cédula.
  - **Nombre (opcional):** se guarda junto a la cédula para facilitar la identificación en el listado docente.
  - Al llegar a 300 cédulas registradas, los estudiantes existentes pueden seguir ingresando normalmente, pero no se aceptarán nuevos registros hasta liberar cupos desde el Panel Docente.
- **Docente / Administrador:**
  - **Usuario:** `Juselebe` (o el definido en `ADMIN_USER`).
  - **Contraseña:** `1098711808` (o la definida en `ADMIN_PASS`).
  - Permite ver todos los estudiantes registrados, buscar/ordenar por precisión o actividad, inspeccionar el desglose por las 6 unidades temáticas, eliminar registros, **descargar el reporte general en CSV** y abrir una vista previa del juego.

---

## Cómo publicar Poketermo en Internet

Como Poketermo guarda las sesiones y los registros de los 300 estudiantes en una base de datos SQLite (`data/poketermo.db`), necesita un hosting Node.js con almacenamiento persistente (no basta un hosting puramente estático).

### Opción 1 (Recomendada): Render.com usando GitHub
El repositorio ya incluye [`render.yaml`](render.yaml) y [`Dockerfile`](Dockerfile) listos:
1. Sube esta carpeta `Poketermo` a un repositorio en tu cuenta de **GitHub** (el `.gitignore` ya excluye `node_modules/`, `dist/`, `data/` y `.env`).
2. Crea una cuenta en [Render.com](https://render.com) y elige **New → Blueprint** conectando tu repositorio de GitHub (Render detectará automáticamente `render.yaml` con disco persistente en `/data`).
   - *Nota:* En Render, los discos persistentes requieren un plan de pago básico (~USD $7/mes). Si prefieres probar temporalmente sin disco persistente en plan gratuito, ten en cuenta que los registros se reiniciarían cuando Render recicle el contenedor, por lo que se recomienda activar disco persistente o usar un VPS/Railway con volumen.
3. Antes de compartir el enlace público con tus estudiantes, verifica en el panel de variables de entorno de tu servicio:
   - `MAX_STUDENTS=300`
   - `ADMIN_USER=Juselebe`
   - `ADMIN_PASS` (cámbiala si deseas reforzarla en producción)
   - `SESSION_SECRET` (clave aleatoria larga; `render.yaml` la genera automáticamente)
   - `COOKIE_SECURE=1` (cuando uses HTTPS)
4. Render te entregará una URL HTTPS pública (por ejemplo `https://poketermo.onrender.com`) lista para compartir con tus estudiantes.

### Opción 2: Railway o VPS con Docker
1. En **Railway**, conecta el repo de GitHub, agrega un **Volume** montado en `/data` y define las variables de [`.env.example`](.env.example).
2. En cualquier **VPS** (DigitalOcean, Hetzner, servidor universitario) con Docker:
   ```bash
   docker build -t poketermo .
   docker run -d -p 3000:3000 -v poketermo_data:/data --env-file .env poketermo
   ```
   Luego coloca Nginx o Caddy delante con HTTPS para tu dominio.

---

## Controles del juego

- **Mover personaje:** `W A S D` o teclas de **Flecha** (también incluye cruceta táctil/ratón en pantalla).
- **Interactuar / Hablar / Curar:** `E`, `Enter` o `Espacio` frente a un NPC, letrero o Estación de Equilibrio Térmico (cruz roja).
- **Formulario de Termodinámica (libre en exploración o batalla):** `F`
- **Termodex (catálogo de 15 criaturas):** `T`
- **Reporte de desempeño académico:** `P`
- **Activar / silenciar audio retro:** `M`
- **Atajos en preguntas de combate:** teclas `1`, `2`, `3`, `4` y `Enter` para continuar tras la explicación.

---

## Verificación de calidad

```bash
npm run verify:questions
npm run build
npm run verify:backend
```

Todas las preguntas viven separadas en [`src/data/questions.json`](src/data/questions.json) para poder editarlas o ampliarlas fácilmente.
