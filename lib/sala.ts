type Wake = () => void;

type SalaState = {
  index: number;
  step: number;
  steps: number;
  title: string;
  total: number;
  seq: number;
  published: boolean;
};

type Command = { id: number; cmd: "next" | "prev" };

type Sala = {
  state: SalaState;
  commands: Command[];
  nextCommandId: number;
  lastMando: number;
  lastTap: number;
  stateWaiters: Wake[];
  commandWaiters: Wake[];
};

const globalStore = globalThis as typeof globalThis & { __presentacionSala?: Sala };

function create(): Sala {
  return {
    state: { index: 0, step: 0, steps: 1, title: "", total: 0, seq: 0, published: false },
    commands: [],
    nextCommandId: 1,
    lastMando: 0,
    lastTap: 0,
    stateWaiters: [],
    commandWaiters: [],
  };
}

function sala(): Sala {
  if (!globalStore.__presentacionSala) globalStore.__presentacionSala = create();
  return globalStore.__presentacionSala;
}

function wake(waiters: Wake[]) {
  const pending = waiters.splice(0);
  for (const waiter of pending) waiter();
}

export function touchMando() {
  sala().lastTap = Date.now();
}

export function mandoConectado() {
  const at = sala().lastTap ?? 0;
  return at > 0 && Date.now() - at < 10 * 60 * 1000;
}

export function publicar(input: { index: number; step: number; steps: number; title: string; total: number }) {
  const room = sala();
  const current = room.state;
  if (
    current.published &&
    current.index === input.index &&
    current.step === input.step &&
    current.steps === input.steps &&
    current.title === input.title &&
    current.total === input.total
  ) {
    return current;
  }
  room.state = { ...input, seq: current.seq + 1, published: true };
  wake(room.stateWaiters);
  return room.state;
}

export function leer() {
  return sala().state;
}

export function encolar(cmd: "next" | "prev") {
  const room = sala();
  room.commands.push({ id: room.nextCommandId, cmd });
  room.nextCommandId += 1;
  if (room.commands.length > 80) room.commands.splice(0, room.commands.length - 80);
  wake(room.commandWaiters);
}

export function ultimoComando() {
  return sala().nextCommandId - 1;
}

export function comandosDesde(id: number) {
  return sala().commands.filter((item) => item.id > id);
}

export function esperar(kind: "estado" | "comandos", listo: () => boolean, signal: AbortSignal, ms: number) {
  if (signal.aborted || listo()) return Promise.resolve();
  const room = sala();
  const waiters = kind === "estado" ? room.stateWaiters : room.commandWaiters;
  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      const index = waiters.indexOf(finish);
      if (index >= 0) waiters.splice(index, 1);
      resolve();
    };
    const timer = setTimeout(finish, ms);
    waiters.push(finish);
    signal.addEventListener("abort", finish);
    if (listo()) finish();
  });
}
