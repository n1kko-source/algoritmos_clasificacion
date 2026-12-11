import { Redis } from "@upstash/redis";

const SEQ_KEY = "mando:seq";
const CMD_PREFIX = "mando:cmd:";
const TTL_SECONDS = 4 * 60 * 60;
const PAGE_SIZE = 50;

export const REDIS_MISSING = "Falta Redis: UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN, o KV_REST_API_URL y KV_REST_API_TOKEN.";

export type MandoCommand = "next" | "prev";

export type MandoPage = {
  scanned: number;
  commands: { seq: number; cmd: MandoCommand }[];
};

const RESERVE = `
local seq = redis.call('INCR', KEYS[1])
redis.call('SET', ARGV[1] .. seq, ARGV[2], 'EX', ARGV[3])
return seq
`;

export function redisConfigured() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return Boolean(url && token);
}

function redis() {
  return Redis.fromEnv();
}

function asSeq(value: unknown) {
  const seq = typeof value === "number" || typeof value === "string" ? Number(value) : 0;
  return Number.isFinite(seq) && seq > 0 ? Math.floor(seq) : 0;
}

function asCommand(value: unknown): MandoCommand | null {
  if (value === "next" || value === "prev") return value;
  return null;
}

export async function currentSeq() {
  const value = await redis().get(SEQ_KEY);
  return asSeq(value);
}

export async function pushCommand(cmd: MandoCommand) {
  const seq = await redis().eval<[string, string, string], number>(
    RESERVE,
    [SEQ_KEY],
    [CMD_PREFIX, cmd, String(TTL_SECONDS)],
  );
  const number = asSeq(seq);
  if (!number) throw new Error("No se pudo reservar el número del toque");
  return number;
}

export async function commandsAfter(after: number): Promise<MandoPage> {
  const scanned = Math.max(0, Math.floor(after));
  const latest = await currentSeq();
  const start = scanned + 1;
  if (latest < start) return { scanned, commands: [] };
  const end = Math.min(latest, start + PAGE_SIZE - 1);
  const keys = Array.from({ length: end - start + 1 }, (_, index) => `${CMD_PREFIX}${start + index}`);
  const values = await redis().mget(keys);
  const commands: MandoPage["commands"] = [];
  values.forEach((value, index) => {
    const cmd = asCommand(value);
    if (cmd) commands.push({ seq: start + index, cmd });
  });
  return { scanned: end, commands };
}
