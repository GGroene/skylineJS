import { readdirSync, readFileSync } from 'fs';
import type { Building } from './types';

export const INPUT_DIR: string = './inputs';

const STYLE: string = `
.inputs { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 20px; font-size: 13px; }
.inputs a { padding: 6px 14px; border-radius: 999px; color: inherit; text-decoration: none; box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 25%, transparent); }
.inputs a:hover { background: color-mix(in srgb, currentColor 8%, transparent); }
.inputs a[aria-current] { background: #257de0; color: #ffffff; box-shadow: none; }
.inputs a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
`;

/** Names of the available inputs: the JSON files in the inputs folder, without extension. */
export function listInputs(): string[] {
    return readdirSync(INPUT_DIR)
        .filter(file => file.endsWith('.json'))
        .map(file => file.slice(0, -'.json'.length))
        .sort();
}

/**
 * Reads the buildings of one input.
 * @param name - One of the names from listInputs(); never pass a name from a request unchecked.
 */
export function readInput(name: string): Building[] {
    return JSON.parse(readFileSync(`${INPUT_DIR}/${name}.json`, 'utf8'));
}

/** Renders a row of links that switch between the inputs. */
export function renderInputPicker(names: string[], current: string): string {
    const links: string = names.map(name => {
        const label: string = name.charAt(0).toUpperCase() + name.slice(1).replaceAll('-', ' ');
        const state: string = name === current ? ' aria-current="page"' : '';
        return `<a href="/?input=${encodeURIComponent(name)}"${state}>${Bun.escapeHTML(label)}</a>`;
    }).join('');
    return `<style>${STYLE}</style><nav class="inputs" aria-label="Input data">${links}</nav>`;
}
