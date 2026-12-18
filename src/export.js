import { utils, writeFile } from "xlsx";

/**
 * Downloads all submissions of a form as an .xlsx file:
 * one column per field (labels from the plug-forms config,
 * in config order), plus date, language and page.
 */
export function exportSubmissions(form, entries, fields, formatDate) {
	const names = Object.keys(fields);

	for (const entry of entries) {
		for (const name of [...Object.keys(entry.data ?? {}), ...Object.keys(entry.files ?? {})]) {
			if (names.includes(name) === false) {
				names.push(name);
			}
		}
	}

	const text = (value) =>
		value === null || value === undefined
			? ""
			: Array.isArray(value)
				? value.map((item) => item?.name ?? item).join(", ")
				: String(value);

	const rows = entries.map((entry) => {
		const row = { Datum: formatDate(entry.date) };

		for (const name of names) {
			row[fields[name] ?? name] = text(entry.data?.[name] ?? entry.files?.[name]);
		}

		row.Taal = entry.language ?? "";
		row.Pagina = entry.page ?? "";

		return row;
	});

	const sheet = utils.json_to_sheet(rows);
	const book = utils.book_new();
	utils.book_append_sheet(book, sheet, "Inzendingen");

	const date = new Date().toISOString().slice(0, 10);
	writeFile(book, `${form}-${date}.xlsx`);
}
