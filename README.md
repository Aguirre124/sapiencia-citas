# Citas Sapiencia (Playwright + GitHub Actions)

Inicia sesión en el portal de Sapiencia, revisa las fechas habilitadas en **Agendar cita**,
solicita la **primera hora disponible** y envía un **correo** con el resultado
(cita creada, sin citas, ya tenías cita, o error) a **camiloaguirre24@gmail.com**
(se cambia en el campo `to:` de `.github/workflows/buscar-citas.yml`).

Horario: **cada 30 minutos, todos los días**.

Correos (para no recibir 48 al día) — se envía cuando:
- se creó la cita, había cupos pero no se pudo asignar, o hubo un error;
- en la ejecución de las **6:00 a. m.** (resumen diario, aunque no haya citas);
- al ejecutarlo manualmente con **Run workflow**.

Para recibir correo en **todas** las ejecuciones: Settings → Secrets and variables → Actions →
pestaña **Variables** → `CORREO_SIEMPRE` = `true`.

> GitHub puede retrasar o saltarse ejecuciones programadas cuando tiene mucha carga.
> Si el repositorio no tiene commits en 60 días, GitHub desactiva el horario: vuelve a activarlo en Actions.
>
> Cada ejecución gasta ~1 minuto de GitHub Actions (≈1.500 min/mes). Los repositorios privados
> gratuitos tienen 2.000 min/mes; revisa el consumo en Settings → Billing.

## 1. Crear el repositorio (privado)

1. En GitHub: **New repository** → nombre `sapiencia-citas` → **Private** → Create.
2. Sube esta carpeta (sin `node_modules`):

```powershell
git init
git add .
git commit -m "Automatizacion citas Sapiencia"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/sapiencia-citas.git
git push -u origin main
```

## 2. Secrets (Settings → Secrets and variables → Actions → New repository secret)

| Secret | Valor |
|---|---|
| `SAPIENCIA_DOCUMENTO` | Tu número de documento |
| `SAPIENCIA_CONTRASENA` | Tu contraseña de Sapiencia |
| `SMTP_USUARIO` | Correo Gmail que envía (ej. `tucorreo@gmail.com`) |
| `SMTP_CONTRASENA` | **Contraseña de aplicación** de Gmail (no tu contraseña normal) |

Contraseña de aplicación de Gmail: activa la verificación en dos pasos y crea una en
<https://myaccount.google.com/apppasswords>.

Opcional (pestaña **Variables**): `AUTO_AGENDAR` = `false` si solo quieres que avise sin agendar.

## 3. Probar

Pestaña **Actions** → *Buscar y agendar cita Sapiencia* → **Run workflow**.
Te debe llegar un correo. Las capturas de pantalla quedan en el artefacto `salida` de cada ejecución.

## Probar en tu PC

1. Abre el archivo `.env` (si no existe, copia `.env.example` como `.env`) y completa
   `SAPIENCIA_DOCUMENTO` y `SAPIENCIA_CONTRASENA`. Este archivo está en `.gitignore` y no se sube a GitHub.
2. Ejecuta:

```powershell
npm install
npx playwright install chromium
npm run local
```

Con `AUTO_AGENDAR=false` solo busca; cámbialo a `true` para que solicite la cita.
Resultado y capturas quedan en la carpeta `salida/`.

## Notas

- Solo se asigna una cita por persona. Si ya tienes una, el script no hace nada y te lo informa por correo.
- Si el sitio cambia, el correo dirá "Error" y la captura `error.png` mostrará dónde falló.
