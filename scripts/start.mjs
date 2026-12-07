// Sobe o sistema inteiro numa maquina so, para demonstracao:
// RabbitMQ (Docker), servidor do MOM, mediador, espiao e dois usuarios (Ana e Bruno).
// Ctrl+C encerra todos os processos. Em maquinas separadas, rode cada `pnpm <papel>` com
// MOM_HOST / ESPIAO_HOST / AMQP_URL apontando para a outra maquina.
import { spawn, spawnSync } from 'node:child_process';

const r = spawnSync('docker', ['compose', 'up', '-d', '--wait'], { stdio: 'inherit' });
if (r.status !== 0) process.exit(1);

const filhos = [];
function subir(nome, arquivo, env = {}) {
  const p = spawn('node', ['--import', 'tsx', arquivo], {
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  // Prefixa cada linha com o nome do processo, para ler o log misturado.
  for (const saida of ['stdout', 'stderr']) {
    let resto = '';
    p[saida].on('data', (d) => {
      const partes = (resto + d).split('\n');
      resto = partes.pop() ?? '';
      for (const l of partes) console.log(`[${nome}] ${l}`);
    });
  }
  filhos.push(p);
}

subir('mom', 'src/mom/index.ts');
subir('mediador', 'src/mediador/index.ts');
subir('espiao', 'src/espiao/index.ts');
setTimeout(() => {
  subir('ana', 'src/usuario/index.ts', { NOME: 'Ana', PORTA: '3001' });
  subir('bruno', 'src/usuario/index.ts', { NOME: 'Bruno', PORTA: '3002' });
}, 1000);

console.log(`
  Ana:      http://localhost:3001
  Bruno:    http://localhost:3002
  Espiao:   http://localhost:3100
  Mediador: http://localhost:3200
  RabbitMQ: http://localhost:15672 (guest/guest)
`);

const encerrar = () => {
  for (const p of filhos) p.kill('SIGTERM');
  setTimeout(() => process.exit(0), 500);
};
process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
