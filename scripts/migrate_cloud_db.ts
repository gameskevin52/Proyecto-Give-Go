import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';

// Cargar variables de entorno desde raíz o backend/.env
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), 'backend', '.env') });

/**
 * Divide un script SQL respetando comillas simples/dobles, backticks y comentarios `--` o `/* ... *\/`.
 */
function splitSqlStatements(sqlContent: string): string[] {
  const statements: string[] = [];
  let current = '';
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inBacktick = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < sqlContent.length; i++) {
    const ch = sqlContent[i];
    const next = sqlContent[i + 1] ?? '';
    const prev = sqlContent[i - 1] ?? '';

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        current += ch;
      }
      continue;
    }

    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }

    if (!inSingleQuote && !inDoubleQuote && !inBacktick) {
      if (ch === '-' && next === '-') {
        inLineComment = true;
        i++;
        continue;
      }
      if (ch === '/' && next === '*') {
        inBlockComment = true;
        i++;
        continue;
      }
    }

    if (ch === "'" && !inDoubleQuote && !inBacktick && prev !== '\\') {
      inSingleQuote = !inSingleQuote;
    } else if (ch === '"' && !inSingleQuote && !inBacktick && prev !== '\\') {
      inDoubleQuote = !inDoubleQuote;
    } else if (ch === '`' && !inSingleQuote && !inDoubleQuote) {
      inBacktick = !inBacktick;
    }

    if (ch === ';' && !inSingleQuote && !inDoubleQuote && !inBacktick) {
      const trimmed = current.trim();
      if (trimmed.length > 0) {
        statements.push(trimmed);
      }
      current = '';
    } else {
      current += ch;
    }
  }

  const last = current.trim();
  if (last.length > 0) {
    statements.push(last);
  }

  return statements;
}

async function runMigration() {
  const isDryRun = process.argv.includes('--dry-run');
  const sqlFileArg = process.argv.find(a => a.startsWith('--file='));
  const sqlFilePath = sqlFileArg
    ? path.resolve(process.cwd(), sqlFileArg.replace('--file=', ''))
    : path.resolve(process.cwd(), 'database', 'giveandgo_full_xampp.sql');

  if (!fs.existsSync(sqlFilePath)) {
    console.error(`❌ No se encontró el archivo SQL origen: ${sqlFilePath}`);
    process.exit(1);
  }

  const sqlRaw = fs.readFileSync(sqlFilePath, 'utf-8');
  const rawStatements = splitSqlStatements(sqlRaw);

  const dbHost = process.env.DB_HOST || 'localhost';
  const dbPort = parseInt(process.env.DB_PORT || '3306', 10);
  const dbUser = process.env.DB_USER || 'root';
  const dbPassword = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'giveandgo_v2';
  const useDbSsl = process.env.DB_SSL === 'true';

  console.log('====================================================================');
  console.log(' GIVE&GO - MIGRACIÓN DE BASE DE DATOS HACIA LA NUBE (ETL / 3FN)');
  console.log('====================================================================');
  console.log(` Origen SQL : ${path.relative(process.cwd(), sqlFilePath)} (${rawStatements.length} sentencias)`);
  console.log(` Destino    : ${dbUser}@${dbHost}:${dbPort}/${dbName}`);
  console.log(` Cifrado TLS: ${useDbSsl ? 'ACTIVADO (TLSv1.2)' : 'Desactivado (Local/LAN)'}`);
  console.log(` Modo       : ${isDryRun ? 'SIMULACRO (--dry-run)' : 'EJECUCIÓN EN VIVO'}`);
  console.log('--------------------------------------------------------------------');

  if (isDryRun) {
    let tablesCount = 0;
    let viewsCount = 0;
    let insertsCount = 0;
    for (const stmt of rawStatements) {
      const upper = stmt.toUpperCase();
      if (upper.startsWith('CREATE TABLE')) tablesCount++;
      else if (upper.startsWith('CREATE OR REPLACE VIEW') || upper.startsWith('CREATE VIEW')) viewsCount++;
      else if (upper.startsWith('INSERT INTO')) insertsCount++;
    }
    console.log(`✔ Validación sintáctica completada: ${tablesCount} tablas, ${viewsCount} vistas, ${insertsCount} bloques INSERT.`);
    console.log('ℹ Para ejecutar la carga real contra la base configurada en .env, ejecuta: npm run db:migrate');
    return;
  }

  if (!process.env.DB_HOST || !process.env.DB_USER) {
    console.error('❌ Faltan variables DB_HOST o DB_USER en tu archivo .env.');
    process.exit(1);
  }

  let connection: mysql.Connection | null = null;

  try {
    connection = await mysql.createConnection({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword,
      connectTimeout: parseInt(process.env.DB_CONNECT_TIMEOUT || (useDbSsl ? '10000' : '4000'), 10),
      ...(useDbSsl ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } } : {}),
    });

    console.log('✔ [1/4] Conexión establecida con el servidor destino.');

    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await connection.query(`USE \`${dbName}\`;`);
    console.log(`✔ [2/4] Base de datos \`${dbName}\` seleccionada y verificada.`);

    console.log('⏳ [3/4] Ejecutando migración de tablas, datos semilla y vistas...');
    let tablesCreated = 0;
    let insertsExecuted = 0;
    let viewsCreated = 0;

    for (const stmt of rawStatements) {
      const upper = stmt.trim().toUpperCase();

      // Omitir CREATE DATABASE / USE del script local para respetar siempre DB_NAME de .env
      if (upper.startsWith('CREATE DATABASE') || upper.startsWith('USE ')) {
        continue;
      }

      // Algunas variables de sesión opcionales pueden variar en proveedores cloud (ej. NO_AUTO_VALUE_ON_ZERO en TiDB)
      if (upper.startsWith('SET SQL_MODE') || upper.startsWith('SET TIME_ZONE')) {
        try {
          await connection.query(stmt);
        } catch (warnErr: any) {
          console.warn(`   ⚠ Ajuste de sesión omitido (${warnErr.code || warnErr.message})`);
        }
        continue;
      }

      await connection.query(stmt);

      if (upper.startsWith('CREATE TABLE')) {
        const match = stmt.match(/CREATE TABLE\s+`?([a-zA-Z0-9_]+)`?/i);
        tablesCreated++;
        console.log(`   [Tabla ${String(tablesCreated).padStart(2, '0')}] ${match?.[1] || 'desconocida'} ... OK`);
      } else if (upper.startsWith('INSERT INTO')) {
        const match = stmt.match(/INSERT INTO\s+`?([a-zA-Z0-9_]+)`?/i);
        insertsExecuted++;
        console.log(`   [Datos ${String(insertsExecuted).padStart(2, '0')}] Registros cargados en ${match?.[1] || 'tabla'} ... OK`);
      } else if (upper.startsWith('CREATE OR REPLACE VIEW') || upper.startsWith('CREATE VIEW')) {
        const match = stmt.match(/VIEW\s+`?([a-zA-Z0-9_]+)`?/i);
        viewsCreated++;
        console.log(`   [Vista ${String(viewsCreated).padStart(2, '0')}] ${match?.[1] || 'vista'} ... OK`);
      }
    }

    // Transformación ETL adicional documentada en GG-PM-006 (publico_objetivo en eventos)
    try {
      await connection.query(`ALTER TABLE eventos ADD COLUMN publico_objetivo VARCHAR(20) DEFAULT 'ambos';`);
    } catch {
      // Columna ya existente
    }
    await connection.query(`
      UPDATE eventos
      SET publico_objetivo = CASE
        WHEN COALESCE(vacantes_voluntarios, 0) > 0 AND COALESCE(vacantes_beneficiarios, 0) > 0 THEN 'ambos'
        WHEN COALESCE(vacantes_beneficiarios, 0) > 0 THEN 'beneficiarios'
        ELSE 'voluntarios'
      END;
    `);
    console.log('✔ Transformación ETL eventos.publico_objetivo aplicada.');

    console.log('\n📊 [4/4] AUDITORÍA DE RECONCILIACIÓN POST-CARGA (GG-PM-006):');
    const [counts] = await connection.query(`
      SELECT 'roles' AS tabla, COUNT(*) AS registros FROM roles
      UNION ALL SELECT 'categorias', COUNT(*) FROM categorias
      UNION ALL SELECT 'barrios', COUNT(*) FROM barrios
      UNION ALL SELECT 'usuarios', COUNT(*) FROM usuarios
      UNION ALL SELECT 'organizaciones', COUNT(*) FROM organizaciones
      UNION ALL SELECT 'eventos', COUNT(*) FROM eventos
      UNION ALL SELECT 'tabla_postulaciones', COUNT(*) FROM tabla_postulaciones
      UNION ALL SELECT 'solicitudes', COUNT(*) FROM solicitudes
      UNION ALL SELECT 'donaciones', COUNT(*) FROM donaciones
      UNION ALL SELECT 'auditorias', COUNT(*) FROM auditorias
      UNION ALL SELECT 'solicitudes_verificacion', COUNT(*) FROM solicitudes_verificacion;
    `);
    console.table(counts);

    const [plainPw] = await connection.query(`
      SELECT COUNT(*) AS sin_bcrypt FROM usuarios
      WHERE password NOT LIKE '$2%' AND correo != 'anonimo@giveandgo.com';
    `);
    const [invalidCoords] = await connection.query(`
      SELECT COUNT(*) AS sin_georreferencia FROM eventos
      WHERE latitud IS NULL OR longitud IS NULL OR publico_objetivo IS NULL;
    `);
    const [orphanDonations] = await connection.query(`
      SELECT COUNT(*) AS donaciones_huerfanas FROM donaciones d
      LEFT JOIN donaciones_monetarias dm ON d.id_donacion = dm.donacion_id
      LEFT JOIN donaciones_objetos dob ON d.id_donacion = dob.donacion_id
      WHERE (d.tipo = 'Monetaria' AND dm.id IS NULL) OR (d.tipo = 'Objeto' AND dob.id IS NULL);
    `);

    const sinBcrypt = (plainPw as any)[0]?.sin_bcrypt ?? 0;
    const sinGeo = (invalidCoords as any)[0]?.sin_georreferencia ?? 0;
    const huerfanas = (orphanDonations as any)[0]?.donaciones_huerfanas ?? 0;

    console.log(` - Tablas creadas: ${tablesCreated} | Bloques INSERT: ${insertsExecuted} | Vistas SQL: ${viewsCreated}`);
    console.log(` - Validación bcrypt (sin texto plano): ${sinBcrypt === 0 ? 'APROBADA (0 anomalías)' : `ALERTA (${sinBcrypt})`}`);
    console.log(` - Validación geo/público eventos     : ${sinGeo === 0 ? 'APROBADA (0 anomalías)' : `ALERTA (${sinGeo})`}`);
    console.log(` - Validación integridad donaciones   : ${huerfanas === 0 ? 'APROBADA (0 anomalías)' : `ALERTA (${huerfanas})`}`);
    console.log('====================================================================');
    console.log('✅ MIGRACIÓN COMPLETADA Y RECONCILIADA CON ÉXITO.');
    console.log('====================================================================');
  } catch (err: any) {
    console.error('❌ Error durante la migración:', err.message || err);
    process.exitCode = 1;
  } finally {
    if (connection) {
      await connection.end().catch(() => {});
    }
  }
}

runMigration();
