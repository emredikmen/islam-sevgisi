import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

function readDotEnv(filePath) {
  if (!existsSync(filePath)) return {};

  return Object.fromEntries(
    readFileSync(filePath, 'utf8')
      .split(/\r?\n/u)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#') && line.includes('='))
      .map((line) => {
        const separator = line.indexOf('=');
        const key = line.slice(0, separator).trim();
        const value = line.slice(separator + 1).trim().replace(/^(['"])(.*)\1$/u, '$2');
        return [key, value];
      }),
  );
}

const localEnvironment = readDotEnv(resolve('.env'));
const environment = { ...localEnvironment, ...process.env };
const requiredKeys = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const missingKeys = requiredKeys.filter((key) => !environment[key]);

if (missingKeys.length > 0) {
  console.error(`Eksik database ayarları: ${missingKeys.join(', ')}. .env.example dosyasını .env olarak kopyalayıp değerleri düzenleyin.`);
  process.exit(1);
}

const liquibaseEnvironment = {
  ...process.env,
  LIQUIBASE_SEARCH_PATH: resolve('database/liquibase'),
  LIQUIBASE_COMMAND_CHANGELOG_FILE: 'db.changelog-master.yaml',
  LIQUIBASE_COMMAND_URL: `jdbc:postgresql://${environment.DB_HOST}:${environment.DB_PORT}/${environment.DB_NAME}`,
  LIQUIBASE_COMMAND_USERNAME: environment.DB_USER,
  LIQUIBASE_COMMAND_PASSWORD: environment.DB_PASSWORD,
};

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Bir Liquibase komutu belirtin.');
  process.exit(1);
}

const locator = spawnSync(process.platform === 'win32' ? 'where.exe' : 'which', ['liquibase'], {
  encoding: 'utf8',
});
if (locator.status !== 0) {
  console.error('Liquibase CLI bulunamadı. Java 17+ ve Liquibase CLI kurup liquibase komutunu PATH üzerine ekleyin.');
  process.exit(1);
}

const result = spawnSync('liquibase', args, {
  env: liquibaseEnvironment,
  shell: process.platform === 'win32',
  stdio: 'inherit',
});

if (result.error) {
  console.error(`Liquibase CLI başlatılamadı: ${result.error.message}`);
  process.exit(1);
}

process.exit(result.status ?? 1);
