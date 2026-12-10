import nodemailer from 'nodemailer';
import crypto from 'crypto';
import { db } from '../config/db';

interface ResetEntry {
  email: string;
  code: string;
  token: string;
  expiresAt: number;
  userName: string;
}

// Respaldo en memoria solo cuando MySQL no está conectado (desarrollo local JSON)
const resetStore = new Map<string, ResetEntry>();

const cleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of resetStore.entries()) {
    if (entry.expiresAt < now) {
      resetStore.delete(key);
    }
  }
}, 10 * 60 * 1000);
if (cleanupInterval.unref) {
  cleanupInterval.unref();
}

function getSmtpTransporter() {
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim().replace(/\s+/g, '');

  if (!smtpUser || !smtpPass) {
    throw new Error(
      'Faltan credenciales SMTP (SMTP_USER / SMTP_PASS) en las variables de entorno del servidor para enviar correos de recuperación.'
    );
  }

  const port = Number(process.env.SMTP_PORT) || 465;
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;

  return {
    smtpUser,
    transporter: nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    }),
  };
}

async function ensureResetTableIfMySQL() {
  if (!db.isMySQLConnected()) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      correo VARCHAR(150) NOT NULL,
      code VARCHAR(16) NOT NULL,
      token VARCHAR(128) NOT NULL,
      expires_at BIGINT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_password_resets_correo (correo)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

/**
 * Genera un código OTP de 6 dígitos y un token seguro, los guarda en BD (o memoria en fallback) y envía el correo.
 */
export async function createAndSendPasswordReset(
  email: string,
  userName: string,
  baseUrl?: string
): Promise<{ success: boolean; message: string }> {
  const normalizedEmail = email.trim().toLowerCase();

  const code = crypto.randomInt(100000, 1000000).toString();
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + 15 * 60 * 1000;

  if (db.isMySQLConnected()) {
    await ensureResetTableIfMySQL();
    await db.query('DELETE FROM password_resets WHERE correo = ?', [normalizedEmail]);
    await db.query(
      'INSERT INTO password_resets (correo, code, token, expires_at) VALUES (?, ?, ?, ?)',
      [normalizedEmail, code, token, expiresAt]
    );
  } else {
    resetStore.set(normalizedEmail, {
      email: normalizedEmail,
      code,
      token,
      expiresAt,
      userName,
    });
  }

  const defaultFrontend = process.env.NETLIFY ? 'https://giveandgoco.netlify.app' : 'http://localhost:3000';
  const frontendUrl = (baseUrl || process.env.FRONTEND_URL || defaultFrontend).replace(/\/+$/, '');
  const resetWebUrl = `${frontendUrl}/forgot-password?email=${encodeURIComponent(normalizedEmail)}&code=${code}&token=${token}`;

  const { smtpUser, transporter } = getSmtpTransporter();
  const fromSender = process.env.EMAIL_FROM || `"Give&Go Soporte" <${smtpUser}>`;

  const htmlContent = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Restablecer Contrasena - Give&Go</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 580px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);">
          <tr>
            <td style="background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%); padding: 36px 32px; text-align: center;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center">
                    <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.15); border-radius: 9999px; padding: 6px 16px; margin-bottom: 12px;">
                      <span style="color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px;">Seguridad de la Cuenta</span>
                    </div>
                    <h1 style="color: #ffffff; font-size: 28px; font-weight: 800; margin: 0 0 6px 0; letter-spacing: -0.5px;">Give&amp;Go</h1>
                    <p style="color: #fee2e2; font-size: 13px; margin: 0; font-weight: 500;">Plataforma Comunitaria de Voluntariado y Donaciones</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 36px 32px 28px 32px;">
              <h2 style="color: #0f172a; font-size: 20px; font-weight: 700; margin: 0 0 16px 0;">Recuperación de Contraseña</h2>
              <p style="color: #475569; font-size: 15px; line-height: 1.6; margin: 0 0 16px 0;">
                Hola <strong>${userName}</strong>,
              </p>
              <p style="color: #475569; font-size: 15px; line-height: 1.6; margin: 0 0 24px 0;">
                Hemos recibido una solicitud para restablecer la contraseña de acceso a tu cuenta asociada a <strong>${normalizedEmail}</strong>.
              </p>
              <table role="presentation" width="100%" style="background-color: #f1f5f9; border-radius: 12px; border: 1px solid #cbd5e1; margin-bottom: 28px;">
                <tr>
                  <td style="padding: 24px 20px; text-align: center;">
                    <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.2px; color: #64748b; margin-bottom: 8px;">
                      Tu Código de Verificación (Válido para Web y Móvil)
                    </div>
                    <div style="font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #b91c1c; padding: 4px 0;">
                      ${code}
                    </div>
                    <div style="font-size: 12px; color: #64748b; margin-top: 6px;">
                      Ingresa este código en la aplicación móvil o en la pantalla web.
                    </div>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 28px;">
                <tr>
                  <td align="center">
                    <p style="color: #64748b; font-size: 13px; margin: 0 0 12px 0;">O si estás en el navegador, puedes ingresar directamente con este botón:</p>
                    <a href="${resetWebUrl}" style="background-color: #b91c1c; color: #ffffff; padding: 14px 32px; font-size: 15px; font-weight: 700; text-decoration: none; border-radius: 10px; display: inline-block;">
                      Restablecer Contraseña en la Web
                    </a>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" style="background-color: #fef2f2; border-left: 4px solid #dc2626; border-radius: 6px; margin-bottom: 24px;">
                <tr>
                  <td style="padding: 14px 16px;">
                    <p style="color: #7f1d1d; font-size: 13px; line-height: 1.5; margin: 0;">
                      <strong>Información de Seguridad:</strong> Este código y enlace expirarán automáticamente en <strong>15 minutos</strong>. Si no solicitaste este cambio, puedes ignorar este mensaje.
                    </p>
                  </td>
                </tr>
              </table>
              <p style="color: #94a3b8; font-size: 12px; line-height: 1.5; margin: 0;">
                Si el botón no abre la página, copia y pega este enlace en tu navegador:<br>
                <a href="${resetWebUrl}" style="color: #b91c1c; text-decoration: underline; word-break: break-all;">${resetWebUrl}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 32px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="color: #64748b; font-size: 12px; margin: 0 0 4px 0;">
                Mensaje automático emitido por <strong>Give&amp;Go</strong>. Por favor, no respondas a este correo.
              </p>
              <p style="color: #94a3b8; font-size: 11px; margin: 0;">
                Contacto soporte: ${smtpUser} | Plataforma Give&amp;Go
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;

  await transporter.sendMail({
    from: fromSender,
    to: normalizedEmail,
    subject: 'Recuperación de Contraseña - Give&Go',
    html: htmlContent,
  });

  return {
    success: true,
    message: 'Código de verificación enviado a tu correo electrónico.',
  };
}

/**
 * Valida si el código o token provisto es correcto y aún no ha vencido.
 */
export async function verifyResetCode(email: string, codeOrToken: string): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase();
  const cleanInput = codeOrToken.trim();
  if (!cleanInput) return false;

  if (db.isMySQLConnected()) {
    await ensureResetTableIfMySQL();
    const [rows]: any = await db.query(
      'SELECT code, token, expires_at FROM password_resets WHERE correo = ? ORDER BY id DESC LIMIT 1',
      [normalizedEmail]
    );
    const entry = rows?.[0];
    if (!entry) return false;

    if (Date.now() > Number(entry.expires_at)) {
      await db.query('DELETE FROM password_resets WHERE correo = ?', [normalizedEmail]);
      return false;
    }

    return cleanInput === String(entry.code) || cleanInput === String(entry.token);
  }

  const entry = resetStore.get(normalizedEmail);
  if (!entry) return false;

  if (Date.now() > entry.expiresAt) {
    resetStore.delete(normalizedEmail);
    return false;
  }

  return cleanInput === entry.code || cleanInput === entry.token;
}

/**
 * Consume el código o token para evitar que sea reutilizado.
 */
export async function consumeResetCode(email: string, codeOrToken: string): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase();
  const isValid = await verifyResetCode(normalizedEmail, codeOrToken);
  if (!isValid) return false;

  if (db.isMySQLConnected()) {
    await db.query('DELETE FROM password_resets WHERE correo = ?', [normalizedEmail]);
  } else {
    resetStore.delete(normalizedEmail);
  }
  return true;
}
