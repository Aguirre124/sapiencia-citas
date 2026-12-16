// Busca citas de legalización disponibles en el portal de Sapiencia (Fondos).
// Credenciales: variables de entorno SAPIENCIA_DOCUMENTO y SAPIENCIA_CONTRASENA
// (en GitHub Actions vienen de los Secrets del repositorio; nunca las escribas aquí).
// AUTO_AGENDAR=true -> además solicita la primera hora disponible.

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// Carga credenciales locales desde .env si existe (en GitHub Actions vienen de Secrets).
const ARCHIVO_ENV = path.join(__dirname, '.env');
if (fs.existsSync(ARCHIVO_ENV) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(ARCHIVO_ENV);
}

const LOGIN_URL =
  'https://fondos.sapiencia.gov.co/convocatorias/acceso/index.php/Acceso_controller/fc_cargarvista?id=2';
const PAGINA_CITAS = /frontend_adjuntar_legalizacion/;

const DOCUMENTO = process.env.SAPIENCIA_DOCUMENTO;
const CONTRASENA = process.env.SAPIENCIA_CONTRASENA;
const AUTO_AGENDAR = String(process.env.AUTO_AGENDAR || '').toLowerCase() === 'true';
const SALIDA = path.join(__dirname, 'salida');

function escribirSalidaGithub(clave, valor) {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${clave}=${valor}\n`);
}

// En GitHub Actions los registros del repositorio público los ve cualquiera:
// allí el resumen solo se guarda en salida/resumen.txt (que va por correo), no en la consola.
const EN_CI = process.env.GITHUB_ACTIONS === 'true';

function resumen(texto) {
  if (!EN_CI) console.log(texto);
  fs.mkdirSync(SALIDA, { recursive: true });
  fs.appendFileSync(path.join(SALIDA, 'resumen.txt'), texto.replace(/[#*]/g, '').trim() + '\n\n');
}

// Estado final: agendada | ya_existia | sin_citas | no_asignada | encontradas | error
function estado(valor, asunto) {
  escribirSalidaGithub('estado', valor);
  escribirSalidaGithub('asunto', asunto);
}

function fechasEntre(min, max) {
  const out = [];
  const d = new Date(min + 'T12:00:00Z');
  const fin = new Date(max + 'T12:00:00Z');
  while (d <= fin) {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

async function horasParaFecha(page, fecha) {
  const respuesta = page.waitForResponse((r) => r.url().includes('fc_buscarHora'), { timeout: 30000 });
  await page.evaluate((f) => {
    const input = document.getElementById('fechaCita');
    input.value = f;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, fecha);
  await respuesta;
  await page.waitForTimeout(500);
  return page.$$eval('#horaCita option', (opts) =>
    opts.filter((o) => o.value.trim() !== '').map((o) => ({ valor: o.value, texto: o.textContent.trim() }))
  );
}

async function main() {
  if (!DOCUMENTO || !CONTRASENA) {
    throw new Error('Faltan las variables SAPIENCIA_DOCUMENTO y/o SAPIENCIA_CONTRASENA.');
  }
  fs.mkdirSync(SALIDA, { recursive: true });

  const browser = await chromium.launch({ headless: process.env.HEADED !== 'true' });
  const page = await browser.newPage({ locale: 'es-CO', timezoneId: 'America/Bogota' });
  page.on('dialog', (d) => d.accept());

  try {
    // 1. Inicio de sesión
    await page.goto(LOGIN_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.fill('#documentologin', DOCUMENTO);
    await page.fill('#contrasenalogin', CONTRASENA);
    await Promise.all([
      page.waitForURL(PAGINA_CITAS, { timeout: 60000 }).catch(() => null),
      page.click('#entrar'),
    ]);

    if (!PAGINA_CITAS.test(page.url())) {
      await page.screenshot({ path: path.join(SALIDA, 'despues-login.png'), fullPage: true });
      const alerta = await page.locator('.swal-modal').innerText().catch(() => '');
      throw new Error(
        `Después del login no se llegó a la página de citas (URL: ${page.url()}). ${alerta}`.trim()
      );
    }

    // 2. Pestaña "Agendar cita"
    await page.waitForSelector('#fechaCita', { state: 'attached', timeout: 30000 });
    await page.click('a[href="#agendarCita"]');
    await page.waitForTimeout(1000);

    const citaActual = (await page.locator('#mensajeCitaActual').innerText()).trim();
    if (!/no tienes cita asignada/i.test(citaActual)) {
      resumen(`## Ya tienes una cita asignada\n\n${citaActual}`);
      estado('ya_existia', 'Ya tienes una cita asignada');
      return;
    }

    // 3. Revisar cada fecha permitida
    const min = await page.getAttribute('#fechaCita', 'min');
    const max = await page.getAttribute('#fechaCita', 'max');
    const fechas = min && max ? fechasEntre(min, max) : [];
    const disponibles = [];
    for (const fecha of fechas) {
      const horas = await horasParaFecha(page, fecha);
      console.log(`${fecha}: ${horas.length ? horas.map((h) => h.texto).join(', ') : 'sin citas'}`);
      if (horas.length) disponibles.push({ fecha, horas });
    }
    fs.writeFileSync(path.join(SALIDA, 'resultado.json'), JSON.stringify({ min, max, disponibles }, null, 2));

    if (!disponibles.length) {
      resumen(`## Sin citas disponibles\n\nFechas revisadas: ${fechas.join(', ') || '(ninguna habilitada)'}`);
      estado('sin_citas', '❌ No se creó la cita: no hay citas disponibles');
      return;
    }

    let texto = '## ¡Hay citas disponibles!\n\n';
    for (const d of disponibles) texto += `- **${d.fecha}**: ${d.horas.map((h) => h.texto).join(', ')}\n`;
    resumen(texto);

    // 4. (Opcional) solicitar la primera hora disponible
    if (!AUTO_AGENDAR) {
      estado('encontradas', 'Hay citas disponibles (no se agendó: AUTO_AGENDAR=false)');
      return;
    }

    for (const d of disponibles) {
      for (const h of d.horas) {
        await horasParaFecha(page, d.fecha);
        await page.selectOption('#horaCita', h.valor).catch(() => null);
        if ((await page.inputValue('#horaCita')) !== h.valor) continue; // ya no está
        const resp = page.waitForResponse((r) => r.url().includes('Citas_controller/index'), { timeout: 30000 });
        await page.click('#botonAsigna');
        const data = await (await resp).json().catch(() => null);
        const r = data && data.response && data.response[0];
        await page.screenshot({ path: path.join(SALIDA, 'solicitud.png'), fullPage: true });
        if (r && String(r.Valor) === '1') {
          resumen(`\n## ✅ Cita asignada\n\n${r.Resultado} (${d.fecha} ${h.texto})`);
          estado('agendada', `✅ Cita creada: ${d.fecha} ${h.texto}`);
          return;
        }
        resumen(`No se asignó ${d.fecha} ${h.texto}: ${r ? r.Resultado : 'sin respuesta'}`);
        await page.click('.swal-button').catch(() => null);
      }
    }
    resumen('\n## ⚠️ Había cupos pero no se pudo asignar ninguno');
    estado('no_asignada', '❌ No se creó la cita: había cupos pero no se pudo asignar');
  } catch (e) {
    await page.screenshot({ path: path.join(SALIDA, 'error.png'), fullPage: true }).catch(() => null);
    resumen(`## Error\n\n${e.message}`);
    estado('error', '⚠️ Error al buscar/crear la cita');
    throw e;
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error('ERROR:', e.message);
  process.exit(1);
});
