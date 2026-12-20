import type { Locale } from '../config';

type Guide = { slug: string; title: string; text: string };

export const docsLanding: Record<Locale, {
  intro: string;
  startTitle: string;
  startBefore: string;
  installLabel: string;
  startMid: string;
  migrationLabel: string;
  startAfter: string;
  secondaryBefore: string;
  operationsLabel: string;
  secondaryAfter: string;
  guides: Guide[];
}> = {
  en: {
    intro: 'Step-by-step guides to try OTZ on a copy of your 8.60 server: install the single binary, run read-only --check, migrate SQL and AACs with rollback safety, and operate on Windows, Linux, macOS or Docker.',
    startTitle: 'First time with OTZ?',
    startBefore: 'Start with',
    installLabel: 'Installation',
    startMid: 'to download, verify SHA-256, and boot locally, then follow',
    migrationLabel: 'Migration',
    startAfter: 'to run `--check` on a copy of your TFS 0.4 server.',
    secondaryBefore: 'Already tested locally? Jump to',
    operationsLabel: 'Operations',
    secondaryAfter: 'for Docker Compose, systemd, backups, and metrics.',
    guides: [
      { slug: 'docs/install', title: 'Installation', text: 'Download the package, verify SHA256SUMS.txt and start a local test.' },
      { slug: 'docs/migration', title: 'Migration', text: 'Validate config.lua, data/, SQL schemas, and your AAC website on a copy before switching a live server.' },
      { slug: 'docs/upgrading', title: 'Upgrading OTZ', text: 'Back up, switch the binary and roll back between OTZ releases, including v0.1.0 to v0.2.0.' },
      { slug: 'docs/operations', title: 'Operations', text: 'Deploy with Docker Compose or systemd, lock down ports, schedule safe backups, and enable loopback metrics.' },
      { slug: 'docs/compatibility', title: 'Compatibility', text: 'Check validated TFS 0.4 revisions, SQLite, MySQL and MariaDB support, built-in safeguards and current limits (OTX2 and 0.3.7).' },
      { slug: 'docs/configuration', title: 'config.lua Reference', text: 'All 318 keys and 20 legacy aliases with defaults, /reload config support, CLI flags and ready examples.' },
      { slug: 'docs/security', title: 'Security', text: 'Harden login ports, passwords, rate limits, and admin protocols, and see how to report vulnerabilities privately.' },
      { slug: 'docs/contributing', title: 'Contributing', text: 'Build OTZ from source, run the test suite, and submit code or documentation improvements.' },
    ],
  },
  es: {
    intro: 'Guías paso a paso para probar OTZ en una copia de tu servidor 8.60: instalar el binario único, ejecutar --check en solo lectura, migrar SQL y AACs con vuelta atrás segura, y operar en Windows, Linux, macOS o Docker.',
    startTitle: '¿Primera vez con OTZ?',
    startBefore: 'Empieza por',
    installLabel: 'Instalación',
    startMid: 'para descargar, verificar SHA-256 y arrancar en local, y sigue con',
    migrationLabel: 'Migración',
    startAfter: 'para ejecutar `--check` en una copia de tu servidor TFS 0.4.',
    secondaryBefore: '¿Ya probaste en local? Ve directo a',
    operationsLabel: 'Operación',
    secondaryAfter: 'para Docker Compose, systemd, copias de seguridad y métricas.',
    guides: [
      { slug: 'docs/install', title: 'Instalación', text: 'Descarga el paquete, comprueba SHA256SUMS.txt y levanta una prueba local.' },
      { slug: 'docs/migration', title: 'Migración', text: 'Valida config.lua, data/, esquemas SQL y tu sitio AAC en una copia antes de migrar un servidor activo.' },
      { slug: 'docs/upgrading', title: 'Actualizar OTZ', text: 'Respalda, cambia el binario y vuelve atrás entre versiones de OTZ, incluida v0.1.0 a v0.2.0.' },
      { slug: 'docs/operations', title: 'Operación', text: 'Despliega con Docker Compose o systemd, cierra puertos, programa respaldos seguros y activa métricas en loopback.' },
      { slug: 'docs/compatibility', title: 'Compatibilidad', text: 'Consulta revisiones TFS 0.4 validadas, soporte para SQLite, MySQL y MariaDB, protecciones integradas y límites actuales (OTX2 y 0.3.7).' },
      { slug: 'docs/configuration', title: 'Referencia de config.lua', text: 'Las 318 claves y 20 alias legados con valores por defecto, soporte de /reload config, flags CLI y ejemplos listos.' },
      { slug: 'docs/security', title: 'Seguridad', text: 'Refuerza puertos, contraseñas, límites por IP y protocolos de administración, y aprende a reportar fallos en privado.' },
      { slug: 'docs/contributing', title: 'Contribuir', text: 'Compila OTZ desde el código fuente, ejecuta las pruebas y envía mejoras de código o documentación.' },
    ],
  },
  'pt-br': {
    intro: 'Guias passo a passo para testar o OTZ numa cópia do seu servidor 8.60: instalar o executável único, rodar --check somente leitura, migrar SQL e AACs com reversão segura e operar em Windows, Linux, macOS ou Docker.',
    startTitle: 'Primeira vez com o OTZ?',
    startBefore: 'Comece por',
    installLabel: 'Instalação',
    startMid: 'para baixar, conferir o SHA-256 e subir um teste local, e depois siga para',
    migrationLabel: 'Migração',
    startAfter: 'para rodar o `--check` numa cópia do seu servidor TFS 0.4.',
    secondaryBefore: 'Já testou localmente? Vá direto para',
    operationsLabel: 'Operação',
    secondaryAfter: 'para Docker Compose, systemd, backups e métricas.',
    guides: [
      { slug: 'docs/install', title: 'Instalação', text: 'Baixe o pacote, confira o SHA256SUMS.txt e faça seu primeiro teste local.' },
      { slug: 'docs/migration', title: 'Migração', text: 'Valide config.lua, data/, schemas SQL e seu site AAC numa cópia antes de trocar o servidor em produção.' },
      { slug: 'docs/upgrading', title: 'Atualizar o OTZ', text: 'Faça backup, troque o executável e volte atrás entre versões do OTZ, inclusive da v0.1.0 para a v0.2.0.' },
      { slug: 'docs/operations', title: 'Operação', text: 'Configure Docker Compose ou systemd, firewall, backups online e métricas em loopback.' },
      { slug: 'docs/compatibility', title: 'Compatibilidade', text: 'Veja revisões TFS 0.4 validadas, suporte a SQLite, MySQL e MariaDB, proteções integradas e limites atuais (OTX2 e 0.3.7).' },
      { slug: 'docs/configuration', title: 'Referência do config.lua', text: 'Todas as 318 chaves e 20 aliases legados com padrões, suporte a /reload config, flags de CLI e exemplos prontos.' },
      { slug: 'docs/security', title: 'Segurança', text: 'Proteja portas, senhas, limites por IP e protocolos administrativos, e saiba como relatar falhas em privado.' },
      { slug: 'docs/contributing', title: 'Contribuir', text: 'Compile o OTZ pelo código-fonte, rode os testes e envie melhorias de código ou documentação.' },
    ],
  },
};
