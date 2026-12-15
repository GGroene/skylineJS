/**
 * Checks a running server: every input should render a chart, and an unknown one
 * should give a 404. Usage: start the server, then `bun smoke.ts`.
 */
import { listInputs } from './inputs';

const BASE: string = 'http://localhost:42069';

/** Fetches a page, waiting up to 10 seconds for the server to start. */
async function get(path: string): Promise<{ status: number; body: string }> {
    for (let attempt: number = 1; ; attempt++) {
        try {
            const res: Response = await fetch(BASE + path);
            return { status: res.status, body: await res.text() };
        } catch (err) {
            if (attempt === 50) throw err;
            await Bun.sleep(200);
        }
    }
}

function check(what: string, ok: boolean): void {
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
    if (!ok) process.exitCode = 1;
}

for (const name of listInputs()) {
    const { status, body } = await get(`/?input=${encodeURIComponent(name)}`);
    check(`${name} renders`, status === 200 && body.includes('<svg') && body.trimEnd().endsWith('</div>'));
}
check('unknown input gives a 404', (await get('/?input=does-not-exist')).status === 404);
