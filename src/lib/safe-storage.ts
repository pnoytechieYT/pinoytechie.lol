/**
 * sessionStorage that never throws (private mode, blocked storage). Values live for the browser tab only.
 */
export const safeSession = {
	get(key: string): string | null {
		try {
			return sessionStorage.getItem(key);
		} catch {
			return null;
		}
	},
	set(key: string, value: string): void {
		try {
			sessionStorage.setItem(key, value);
		} catch {}
	},
	remove(key: string): void {
		try {
			sessionStorage.removeItem(key);
		} catch {}
	},
};
