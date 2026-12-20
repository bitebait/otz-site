import type { Locale } from '../config';
import { releaseTag } from '../lib/release';

const archive = (system: 'linux' | 'macos' | 'windows', arch: 'amd64' | 'arm64') =>
  `otz-${releaseTag}-${system}-${arch}.${system === 'windows' ? 'zip' : 'tar.gz'}`;
const linuxAmd64 = archive('linux', 'amd64');
const linuxArm64 = archive('linux', 'arm64');
const macosArm64 = archive('macos', 'arm64');
const macosAmd64 = archive('macos', 'amd64');
const windowsAmd64 = archive('windows', 'amd64');

type Step = { text: string; command?: string };
type OsBlock = { title: string; note?: string; steps: Step[] };

export const downloadPage: Record<Locale, {
  lead: string;
  primaryCta: string;
  changelogLink: string;
  dockerShortcut: string;
  osSectionTitle: string;
  linux: OsBlock;
  windows: OsBlock;
  macos: OsBlock;
  firewallCallout: string;
  attestationSummary: string;
  attestationBody: string;
  dockerTitle: string;
  dockerIntro: string;
  dockerLocalSteps: Step[];
}> = {
  en: {
    lead: 'Try OTZ on a copy without changing your datapack: grab the standalone package from GitHub Releases, verify its SHA-256 hash and boot locally, or build from source with go build ./cmd/otz.',
    primaryCta: 'Download on GitHub Releases',
    changelogLink: 'Read the changelog',
    dockerShortcut: 'Or run with Docker Compose',
    osSectionTitle: 'Install and verify by operating system',
    linux: {
      title: 'Linux',
      steps: [
        { text: `Download ${linuxAmd64} (or ${linuxArm64}) and SHA256SUMS.txt into the same folder.` },
        { text: 'Verify the SHA-256 checksum (output should show OK):', command: 'sha256sum -c SHA256SUMS.txt --ignore-missing' },
        { text: 'Extract the package. The first boot creates config.lua and the SQLite database. Start on loopback and connect your 8.60 client to 127.0.0.1:7171:', command: 'TFS_FORCE_LOOPBACK=1 ./otz' },
        { text: 'After those files exist, or if this folder is already a TFS 0.4 server, validate it:', command: './otz --check' },
      ],
    },
    windows: {
      title: 'Windows (PowerShell)',
      steps: [
        { text: `Download ${windowsAmd64} and SHA256SUMS.txt, then open PowerShell in that folder.` },
        { text: 'Compute the SHA-256 hash and compare it with SHA256SUMS.txt:', command: `Get-FileHash -LiteralPath '.\\${windowsAmd64}' -Algorithm SHA256` },
        { text: 'Extract the package. The first boot creates config.lua and the SQLite database. Start on loopback (a double-click needs ports 7171 and 7172 closed in the firewall):', command: "$env:TFS_FORCE_LOOPBACK = '1'; .\\otz.exe" },
        { text: 'After those files exist, or if this folder is already a TFS 0.4 server, validate it:', command: '.\\otz.exe --check' },
      ],
    },
    macos: {
      title: 'macOS',
      note: 'macOS binaries for Apple Silicon and Intel still await broader community testing.',
      steps: [
        { text: `Download ${macosArm64} (Apple Silicon) or ${macosAmd64} (Intel) and SHA256SUMS.txt.` },
        { text: `Compute the SHA-256 hash (use ${macosAmd64} on Intel) and compare it with SHA256SUMS.txt:`, command: `shasum -a 256 ${macosArm64}` },
        { text: 'Extract the package. The first boot creates config.lua and the SQLite database. Start on loopback and connect to 127.0.0.1:7171:', command: 'TFS_FORCE_LOOPBACK=1 ./otz' },
        { text: 'After those files exist, or if this folder is already a TFS 0.4 server, validate it:', command: './otz --check' },
      ],
    },
    firewallCallout: 'The extracted package creates config.lua and a starter SQLite database with Account Manager (1/1) on first boot. See the installation and operations guides before opening ports to players.',
    attestationSummary: 'Optional: verify GitHub release signature',
    attestationBody: `Packages from ${releaseTag} include origin verification via the GitHub CLI:`,
    dockerTitle: 'Alternative: local setup with Docker Compose',
    dockerIntro: 'From a clone of the repository, copy .env.example to .env and set OTZ_DB_PASSWORD. On Linux and macOS, run chmod 600 .env before you edit it. The same commands work on Linux, macOS and Windows.',
    dockerLocalSteps: [
      { text: 'Start the local stack. It binds the ports on 127.0.0.1:', command: 'docker compose -f docker-compose.local.yml up -d --build' },
      { text: 'Read the startup logs:', command: 'docker compose -f docker-compose.local.yml logs --tail=100' },
      { text: 'Stop it when you are done:', command: 'docker compose -f docker-compose.local.yml stop' },
    ],
  },
  es: {
    lead: 'Prueba OTZ en una copia sin alterar tu datapack: descarga el paquete desde GitHub Releases, verifica su hash SHA-256 y arranca en local, o compila desde fuente con go build ./cmd/otz.',
    primaryCta: 'Descargar en GitHub Releases',
    changelogLink: 'Ver historial de cambios',
    dockerShortcut: 'O usa Docker Compose',
    osSectionTitle: 'Instalar y verificar según tu sistema',
    linux: {
      title: 'Linux',
      steps: [
        { text: `Descarga ${linuxAmd64} (o ${linuxArm64}) y SHA256SUMS.txt en la misma carpeta.` },
        { text: 'Comprueba la suma SHA-256 (debe mostrar OK):', command: 'sha256sum -c SHA256SUMS.txt --ignore-missing' },
        { text: 'Descomprime el paquete. El primer arranque crea config.lua y la base SQLite. Inicia en loopback y conecta tu cliente 8.60 a 127.0.0.1:7171:', command: 'TFS_FORCE_LOOPBACK=1 ./otz' },
        { text: 'Cuando esos archivos ya existan, o si la carpeta ya es un servidor TFS 0.4, valídala:', command: './otz --check' },
      ],
    },
    windows: {
      title: 'Windows (PowerShell)',
      steps: [
        { text: `Descarga ${windowsAmd64} y SHA256SUMS.txt, y abre PowerShell en esa carpeta.` },
        { text: 'Calcula el hash SHA-256 y compáralo con SHA256SUMS.txt:', command: `Get-FileHash -LiteralPath '.\\${windowsAmd64}' -Algorithm SHA256` },
        { text: 'Descomprime el paquete. El primer arranque crea config.lua y la base SQLite. Inicia en loopback (el doble clic exige los puertos 7171 y 7172 cerrados en el firewall):', command: "$env:TFS_FORCE_LOOPBACK = '1'; .\\otz.exe" },
        { text: 'Cuando esos archivos ya existan, o si la carpeta ya es un servidor TFS 0.4, valídala:', command: '.\\otz.exe --check' },
      ],
    },
    macos: {
      title: 'macOS',
      note: 'Los binarios para macOS (Apple Silicon e Intel) aún esperan más pruebas de la comunidad.',
      steps: [
        { text: `Descarga ${macosArm64} (Apple Silicon) o ${macosAmd64} (Intel) junto con SHA256SUMS.txt.` },
        { text: `Genera el hash SHA-256 (usa ${macosAmd64} en Intel) y compáralo con SHA256SUMS.txt:`, command: `shasum -a 256 ${macosArm64}` },
        { text: 'Descomprime el paquete. El primer arranque crea config.lua y la base SQLite. Inicia en loopback y conecta a 127.0.0.1:7171:', command: 'TFS_FORCE_LOOPBACK=1 ./otz' },
        { text: 'Cuando esos archivos ya existan, o si la carpeta ya es un servidor TFS 0.4, valídala:', command: './otz --check' },
      ],
    },
    firewallCallout: 'El paquete extraído crea config.lua y una base SQLite inicial con Account Manager (1/1) en el primer arranque. Consulta las guías de instalación y operación antes de abrir puertos al público.',
    attestationSummary: 'Opcional: verificar origen en GitHub',
    attestationBody: `Los paquetes de ${releaseTag} incluyen verificación de origen con la CLI de GitHub:`,
    dockerTitle: 'Alternativa: prueba local con Docker Compose',
    dockerIntro: 'Desde un clon del repositorio, copia .env.example a .env y define OTZ_DB_PASSWORD. En Linux y macOS, ejecuta chmod 600 .env antes de editarlo. Los mismos comandos valen en Linux, macOS y Windows.',
    dockerLocalSteps: [
      { text: 'Inicia la pila local. Publica los puertos en 127.0.0.1:', command: 'docker compose -f docker-compose.local.yml up -d --build' },
      { text: 'Lee los logs de arranque:', command: 'docker compose -f docker-compose.local.yml logs --tail=100' },
      { text: 'Deténla cuando termines:', command: 'docker compose -f docker-compose.local.yml stop' },
    ],
  },
  'pt-br': {
    lead: 'Teste o OTZ numa cópia sem alterar seu datapack: baixe o pacote pronto no GitHub Releases, confira o hash SHA-256 e inicie localmente, ou compile do código-fonte com go build ./cmd/otz.',
    primaryCta: 'Baixar no GitHub Releases',
    changelogLink: 'Ver changelog',
    dockerShortcut: 'Ou use Docker Compose',
    osSectionTitle: 'Instalar e conferir por sistema operacional',
    linux: {
      title: 'Linux',
      steps: [
        { text: `Baixe ${linuxAmd64} (ou ${linuxArm64}) e SHA256SUMS.txt na mesma pasta.` },
        { text: 'Confira o hash SHA-256 (a saída deve confirmar OK):', command: 'sha256sum -c SHA256SUMS.txt --ignore-missing' },
        { text: 'Extraia o pacote. O primeiro boot cria config.lua e o banco SQLite. Inicie em loopback e conecte seu cliente 8.60 em 127.0.0.1:7171:', command: 'TFS_FORCE_LOOPBACK=1 ./otz' },
        { text: 'Depois que esses arquivos existirem, ou se a pasta já for um servidor TFS 0.4, valide:', command: './otz --check' },
      ],
    },
    windows: {
      title: 'Windows (PowerShell)',
      steps: [
        { text: `Baixe ${windowsAmd64} e SHA256SUMS.txt, depois abra o PowerShell nessa pasta.` },
        { text: 'Gere o hash SHA-256 e compare com a linha em SHA256SUMS.txt:', command: `Get-FileHash -LiteralPath '.\\${windowsAmd64}' -Algorithm SHA256` },
        { text: 'Extraia o pacote. O primeiro boot cria config.lua e o banco SQLite. Inicie em loopback (o duplo clique exige as portas 7171 e 7172 fechadas no firewall):', command: "$env:TFS_FORCE_LOOPBACK = '1'; .\\otz.exe" },
        { text: 'Depois que esses arquivos existirem, ou se a pasta já for um servidor TFS 0.4, valide:', command: '.\\otz.exe --check' },
      ],
    },
    macos: {
      title: 'macOS',
      note: 'Os executáveis para macOS (Apple Silicon e Intel) ainda aguardam mais testes da comunidade.',
      steps: [
        { text: `Baixe ${macosArm64} (Apple Silicon) ou ${macosAmd64} (Intel) junto com SHA256SUMS.txt.` },
        { text: `Gere o hash SHA-256 (use ${macosAmd64} no Intel) e compare com SHA256SUMS.txt:`, command: `shasum -a 256 ${macosArm64}` },
        { text: 'Extraia o pacote. O primeiro boot cria config.lua e o banco SQLite. Inicie em loopback e conecte em 127.0.0.1:7171:', command: 'TFS_FORCE_LOOPBACK=1 ./otz' },
        { text: 'Depois que esses arquivos existirem, ou se a pasta já for um servidor TFS 0.4, valide:', command: './otz --check' },
      ],
    },
    firewallCallout: 'O pacote extraído cria config.lua e um banco SQLite inicial com Account Manager (1/1) no primeiro boot. Consulte os guias de instalação e operação antes de abrir portas para jogadores.',
    attestationSummary: 'Opcional: conferir procedência no GitHub',
    attestationBody: `Os pacotes da ${releaseTag} incluem verificação de procedência via GitHub CLI:`,
    dockerTitle: 'Alternativa: teste local com Docker Compose',
    dockerIntro: 'A partir de um clone do repositório, copie .env.example para .env e defina OTZ_DB_PASSWORD. No Linux e no macOS, execute chmod 600 .env antes de editá-lo. Os mesmos comandos valem no Linux, macOS e Windows.',
    dockerLocalSteps: [
      { text: 'Suba a pilha local. Ela publica as portas em 127.0.0.1:', command: 'docker compose -f docker-compose.local.yml up -d --build' },
      { text: 'Leia os logs de boot:', command: 'docker compose -f docker-compose.local.yml logs --tail=100' },
      { text: 'Pare quando terminar:', command: 'docker compose -f docker-compose.local.yml stop' },
    ],
  },
};
