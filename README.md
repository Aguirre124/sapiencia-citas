# Citas Sapiencia (Playwright + GitHub Actions)

Inicia sesión en el portal de Sapiencia, revisa las fechas habilitadas en **Agendar cita**,
solicita la **primera hora disponible** y envía un **correo** con el resultado
(cita creada, sin citas, ya tenías cita, o error) al correo guardado en el secreto `EMAIL_DESTINO`.

Horario: **cada 10 minutos, todos los días**.

Correos — se envía cuando:
- se creó la cita, había cupos pero no se pudo asignar, o hubo un error;
- en la ejecución de las **6:00 a. m.** (resumen diario, aunque no haya citas);
- al ejecutarlo manualmente con **Run workflow**.

Para recibir correo en **todas** las ejecuciones: Settings → Secrets and variables → Actions →
pestaña **Variables** → `CORREO_SIEMPRE` = `true`.

> GitHub puede retrasar o saltarse ejecuciones programadas cuando tiene mucha carga.
> Si el repositorio no tiene commits en 60 días, GitHub desactiva el horario: vuelve a activarlo en Actions.

### Privacidad (repositorio público)

- Las credenciales y el correo de destino van en **Secrets**: no aparecen en el código ni en los registros.
- En GitHub Actions **no se suben capturas** y el resumen de la cita **no se escribe en los registros**
  públicos; el detalle solo llega por correo.

## 1. Subir el código

```powershell
git add .
git commit -m "Cambios"
git push
```

## 2. Secrets (Settings → Secrets and variables → Actions → New repository secret)

| Secret | Valor |
|---|---|
| `SAPIENCIA_DOCUMENTO` | Tu número de documento |
| `SAPIENCIA_CONTRASENA` | Tu contraseña de Sapiencia |
| `SMTP_USUARIO` | Correo Gmail que envía (ej. `tucorreo@gmail.com`) |
| `SMTP_CONTRASENA` | **Contraseña de aplicación** de Gmail (no tu contraseña normal) |
| `EMAIL_DESTINO` | Correo que recibe el resultado |

Contraseña de aplicación de Gmail: activa la verificación en dos pasos y crea una en
<https://myaccount.google.com/apppasswords>.

Opcional (pestaña **Variables**): `AUTO_AGENDAR` = `false` si solo quieres que avise sin agendar.

## 3. Probar

Pestaña **Actions** → *Buscar y agendar cita Sapiencia* → **Run workflow**. Te debe llegar un correo.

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
Resultado y capturas quedan en la carpeta `salida/` (solo en tu PC).

## Notas

- Solo se asigna una cita por persona. Si ya tienes una, el script no hace nada y te lo informa por correo.
- Si el sitio cambia, el correo dirá "Error". Para ver dónde falla, ejecútalo en tu PC y revisa `salida/error.png`.
