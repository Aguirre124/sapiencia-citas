# Citas Sapiencia (Playwright + GitHub Actions)

Inicia sesión en el portal de Sapiencia, revisa las fechas habilitadas en **Agendar cita**,
solicita la **primera hora disponible** y envía un **correo** con el resultado
(cita creada, sin citas, ya tenías cita, o error) a **camiloaguirre24@gmail.com**
(se cambia en el campo `to:` de `.github/workflows/buscar-citas.yml`).

Horario (hora Colombia):
- Todos los días a las **6:00 a. m.**
- Viernes a las **4:00 p. m.**

> GitHub puede retrasar las ejecuciones programadas unos minutos.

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

```powershell
npm install
npx playwright install chromium
$env:SAPIENCIA_DOCUMENTO="..."; $env:SAPIENCIA_CONTRASENA="..."; $env:AUTO_AGENDAR="false"; $env:HEADED="true"; node buscar-citas.js
```

## Notas

- Solo se asigna una cita por persona. Si ya tienes una, el script no hace nada y te lo informa por correo.
- Si el sitio cambia, el correo dirá "Error" y la captura `error.png` mostrará dónde falló.
