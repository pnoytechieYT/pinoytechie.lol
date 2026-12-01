/** One line of the "On this page" box. depth 2 = main entry, depth 3 = indented sub-entry. */
export interface TocItem {
	id: string;
	label: string;
	depth?: 2 | 3;
}
