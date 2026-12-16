# Ciudad Responde

Plataforma de reporte ciudadano (tipo 311) para municipios.

- **Ciudadano** (celular, se instala como app): reporta con foto y ubicación, recibe su número de caso, ve el avance, califica y reabre.
- **Municipio** (`#municipio`, con usuario y contraseña): bandeja de casos, validar y asignar, atender, foto del después, resolver, derivar, rechazar e indicadores.

Es una página web estática (HTML, CSS y JavaScript, sin servidor propio) y guarda los datos en **Supabase** (PostgreSQL en la nube, plan gratuito).

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | La página. |
| `app.js` | Pantallas del ciudadano y del municipio. Categorías, plazos y barrios están al inicio. |
| `datos.js` | Conexión con los datos: Supabase o modo local. |
| `config.js` | **Lo único que se edita para instalar**: URL y clave pública de Supabase y nombre del municipio. |
| `app.css` | Diseño (colores en `:root`). |
| `manifest.webmanifest`, `sw.js`, `iconos/` | Lo que la hace instalable en iPhone y Android. |
| `supabase/esquema.sql` | Tablas, seguridad y funciones de la base de datos. |

## Puesta en marcha (unos 20 minutos)

### 1. Base de datos en Supabase
1. Crea una cuenta en https://supabase.com → **New project** (región: la más cercana, por ejemplo *East US*). Guarda la contraseña de la base.
2. Menú **SQL Editor** → **New query** → pega todo `supabase/esquema.sql` → **Run**.
3. Menú **Authentication → Users → Add user → Create new user**: tu correo y una contraseña, marca **Auto Confirm User**.
4. De nuevo en **SQL Editor**, ejecuta (con tu correo):
   ```sql
   insert into public.personal (email, nombre) values ('tu.correo@ejemplo.com', 'Tu nombre');
   ```
5. Menú **Project Settings → API**: copia **Project URL** y la clave **anon public**.

### 2. Conectar la página
Abre `config.js` y pega los dos datos:
```js
supabaseUrl: 'https://xxxxxxxx.supabase.co',
supabaseAnonKey: 'eyJhbGciOi...',
```
La clave *anon* es pública por diseño (va en la página); la seguridad la dan las reglas de `esquema.sql`. **Nunca** pongas la clave *service_role*.

### 3. Publicar con enlace público
**Opción A, GitHub Pages:** en este repositorio → **Settings → General → Change visibility → Public**. Luego **Settings → Pages → Source: Deploy from a branch → main → / (root) → Save**. En 1 a 2 minutos queda en `https://<tu-usuario>.github.io/ciudad-responde/`.

**Opción B, Netlify (sin GitHub):** entra a https://app.netlify.com/drop y arrastra la carpeta del proyecto. Te da un enlace al instante.

### 4. Usarla
- Ciudadano: abre el enlace en el celular → "Agregar a inicio" (iPhone, Safari → Compartir) o "Instalar" (Android, Chrome).
- Municipio: el mismo enlace terminado en `#municipio`, con el usuario del paso 1.3.

## Probar sin Supabase
Si `config.js` está vacío, funciona en **modo local**: los datos quedan solo en ese navegador (útil para probar el diseño). En VS Code: extensión **Live Server** → clic derecho en `index.html` → *Open with Live Server*.

## Seguridad y límites de esta versión
- El ciudadano no puede leer la tabla de casos: solo ve los suyos con su número de caso y su teléfono (funciones `ver_caso` y `mis_casos`).
- El panel del municipio exige sesión y que el correo esté en la tabla `personal`.
- Para producción falta: confirmar el teléfono con un código por WhatsApp o SMS, roles por dirección y guardar las fotos en *Supabase Storage* en vez de en la tabla.
