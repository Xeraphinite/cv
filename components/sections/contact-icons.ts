import type { IconifyIcon } from "@/components/ui/icon";

const icon = (body: string): IconifyIcon => ({ body, width: 24, height: 24 });
const outline =
	'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

export const quillPenLineIcon = icon(
	'<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" d="M5.93 16.865s6.189.174 9.899-3.536c.988-.988 1.7-2.152 2.214-3.328c.294-.673.523-1.35.7-2l.181-.702M5.93 16.865s.533-5.483 4.243-9.193c3.668-3.668 9.069-4.23 9.19-4.242q.004 0 .005.004c.066.095 1.091 1.63-.187 3.567a2 2 0 0 1-.256.298M5.93 16.865S5.5 20 5.5 21M14 10c1.349-.45 3.965-1.767 4.924-2.702"/>',
);

export const quillPenFillIcon = icon(
	'<path fill="currentColor" d="M19.262 2.435a1.01 1.01 0 0 1 .944.454c.94 1.412.768 3.478-.285 4.795l-.002-.001c-.264.342-.647.657-1.012.919c-.439.316-.962.636-1.499.933c-.443.246-.91.484-1.363.699c.916.043 1.972.018 3.039-.137q-.06.151-.125.304c-.552 1.263-1.328 2.54-2.424 3.635c-2.05 2.05-4.74 2.992-6.843 3.431c-1.175.246-2.199.34-2.882.377l-.102.831c-.11.927-.17 1.898-.208 2.325c-.047.54-.448 1-1 1a1 1 0 0 1-1-1c0-.571.117-1.669.222-2.56c.204-1.731.445-3.426.986-5.09c.625-1.92 1.75-4.379 3.757-6.385c3.933-3.933 9.649-4.515 9.797-4.53"/>',
);

// The mark of Google Scholar, a mortarboard over a round head, with even gaps at 16px.
export const scholarLineIcon = icon(
	`<path d="M5.8 12.9 1.6 9.7 12 1.8l10.4 7.9-4.2 3.2" ${outline}/><circle cx="12" cy="15.6" r="6.3" ${outline}/>`,
);

export const scholarFillIcon = icon(
	'<g fill="currentColor"><path d="M12 .8 23.7 9.6l-4.5 3.5a8.4 8.4 0 0 0-14.4 0L.3 9.6Z"/><circle cx="12" cy="16.2" r="6.7"/></g>',
);

// The long-tailed tit of Hokkaido, a snowball with a tail.
const tail = `<path class="cv-bird-tail" d="m18.2 9.2 3.5-5.6" ${outline}/>`;
const feet = `<path d="M8.2 21.7v1m4.8-1v1" ${outline}/>`;

export const birdLineIcon = icon(
	`${tail}${feet}<circle cx="10.8" cy="13" r="8.6" ${outline}/><g fill="currentColor"><path d="M15.4 11.6c1.9-1.3 4 .2 4 2.5 0 2.2-1.6 4.3-3.7 4.9-1.6-1.9-1.9-5.4-.3-7.4Z"/><circle cx="6.3" cy="12.4" r="1.5"/><circle cx="11.5" cy="12.4" r="1.5"/><ellipse cx="8.9" cy="14.4" rx="1.15" ry=".85"/></g>`,
);

export const birdFillIcon = icon(
	`${tail}${feet}<path fill="currentColor" fill-rule="evenodd" d="M1.2 13a9.6 9.6 0 1 0 19.2 0 9.6 9.6 0 0 0-19.2 0ZM4.7 12.4a1.6 1.6 0 1 1 3.2 0 1.6 1.6 0 0 1-3.2 0Zm5.2 0a1.6 1.6 0 1 1 3.2 0 1.6 1.6 0 0 1-3.2 0Zm-2.25 2.1a1.250.95 0 1 1 2.5 0 1.250.95 0 0 1-2.5 0Zm8.15-3.5c-2.3 2.2-1.8 6.200.2 8.5l.9-.7c-1.7-2-2.1-5.2-.3-7.1Z"/>`,
);
