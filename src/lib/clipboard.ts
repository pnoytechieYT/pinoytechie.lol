/** Browser-side clipboard helpers shared by every "Copy" button on the site. */

/** Copies text. Uses the Clipboard API and falls back to a hidden textarea on old or locked-down browsers. */
export async function copyText(text: string): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		const area = document.createElement("textarea");
		area.value = text;
		area.style.position = "fixed";
		area.style.opacity = "0";
		document.body.appendChild(area);
		area.select();
		let ok = false;
		try {
			ok = document.execCommand("copy");
		} catch {}
		area.remove();
		return ok;
	}
}

/** Shows `text` on an element for a moment, then puts the old text back (e.g. "Copy" > "Copied!" > "Copy"). */
export function flashLabel(el: HTMLElement, text: string, ms = 1500): void {
	const original = el.textContent;
	el.textContent = text;
	setTimeout(() => (el.textContent = original), ms);
}
