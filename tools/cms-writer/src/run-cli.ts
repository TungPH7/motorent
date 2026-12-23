import { parseArgs } from 'node:util';
import { ApiError, createApiClient, type ApiClient } from './api-client.js';
import {
  CommandError,
  createGuide,
  list,
  save,
  show,
  values,
  whoami,
  type CommandResult,
} from './commands.js';
import { readEnvironment } from './environment.js';

function envProblem(variable: string, reason: 'missing' | 'insecure' | 'malformed'): string {
  if (reason === 'missing') return `Missing environment variable ${variable}`;
  if (reason === 'malformed') {
    return `${variable} looks mistyped (quotes, spaces or a cut-off paste?); set it again from the token's copy button`;
  }
  return `${variable} must be an https address (http only for localhost, 127.0.0.1 or [::1])`;
}

export interface CliDeps {
  env: Record<string, string | undefined>;
  fetch: typeof fetch;
  readFile: (path: string) => string;
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

export const USAGE = [
  'Usage: pnpm --filter @motorent/cms-writer cms <command>',
  '  whoami                                  who the token belongs to',
  '  list                                    the articles and the state of each language',
  '  show <id> <locale>                      print the draft file of one language',
  '  values                                  the {{shop values}} an article can use',
  '  create-guide <locale> <file>            start a guide with that language',
  '  save <id> <locale> <file> [--back <f>]  save a draft (--back: ko, zh, ja, fr only)',
  'Environment: MOTORENT_API_URL, MOTORENT_API_TOKEN',
].join('\n');

const EXIT_USAGE = 2;
const EXIT_FAILURE = 1;

type Runner = (
  client: ApiClient,
  args: string[],
  back: string | undefined,
  deps: CliDeps,
) => Promise<CommandResult>;

function fileText(deps: CliDeps, path: string): string {
  try {
    return deps.readFile(path);
  } catch {
    throw new CommandError(`Cannot read the file ${path}`);
  }
}

/** Each command with the number of positional arguments it takes. */
const COMMANDS: Record<string, { args: number; run: Runner }> = {
  whoami: { args: 0, run: (client) => whoami(client) },
  list: { args: 0, run: (client) => list(client) },
  values: { args: 0, run: (client) => values(client) },
  show: { args: 2, run: (client, [id = '', locale = '']) => show(client, { id, locale }) },
  'create-guide': {
    args: 2,
    run: (client, [locale = '', file = ''], _back, deps) =>
      createGuide(client, { locale, file: fileText(deps, file) }),
  },
  save: {
    args: 3,
    run: (client, [id = '', locale = '', file = ''], back, deps) =>
      save(client, {
        id,
        locale,
        file: fileText(deps, file),
        ...(back === undefined ? {} : { backFile: fileText(deps, back) }),
      }),
  },
};

function write(sink: (text: string) => void, text: string): void {
  if (text !== '') sink(text.endsWith('\n') ? text : `${text}\n`);
}

function parseCommandLine(argv: readonly string[]) {
  try {
    return parseArgs({
      args: [...argv],
      options: { back: { type: 'string' } },
      allowPositionals: true,
    });
  } catch {
    return null;
  }
}

/** Runs one command line; returns the exit code (0 done, 1 failed, 2 wrong use or setup). */
export async function runCli(argv: readonly string[], deps: CliDeps): Promise<number> {
  const parsed = parseCommandLine(argv);
  if (parsed === null) {
    write(deps.stderr, USAGE);
    return EXIT_USAGE;
  }
  const [name = '', ...args] = parsed.positionals;
  const command = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : undefined;
  const back = parsed.values.back;
  if (
    command === undefined ||
    args.length !== command.args ||
    (back !== undefined && name !== 'save')
  ) {
    write(deps.stderr, USAGE);
    return EXIT_USAGE;
  }

  const env = readEnvironment(deps.env);
  if (!env.ok) {
    write(deps.stderr, envProblem(env.variable, env.reason));
    return EXIT_USAGE;
  }
  const client = createApiClient({ baseUrl: env.baseUrl, token: env.token, fetch: deps.fetch });
  try {
    const result = await command.run(client, args, back, deps);
    write(deps.stdout, result.out);
    if (result.note !== undefined) write(deps.stderr, result.note);
    return 0;
  } catch (error) {
    write(deps.stderr, describeFailure(error, env.token));
    return error instanceof CommandError ? error.exitCode : EXIT_FAILURE;
  }
}

function describeFailure(error: unknown, token: string): string {
  let text: string;
  if (error instanceof ApiError) {
    const fields = error.fields.map((field) => `  ${field.field ?? '-'}: ${field.message}`);
    text = [`Error: ${error.message}`, ...fields].join('\n');
  } else {
    text = `Error: ${error instanceof Error ? error.message : 'unknown failure'}`;
  }
  return text.split(token).join('[token]');
}
