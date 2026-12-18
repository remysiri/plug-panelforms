import { exportSubmissions } from "./export.js";

/**
 * Panel view listing the submissions that plug-forms logged.
 * Data comes from the plug-forms API:
 * - GET plug-forms/forms                     forms with their counts
 * - GET plug-forms/forms/<form>/submissions  newest first, paginated, with field labels
 *
 * Plain JS with a template string: Kirby 6 compiles it at runtime (Vue 3).
 */
export default {
	props: {
		form: {
			type: String,
			default: null
		},
		installed: {
			type: Boolean,
			default: true
		}
	},
	data() {
		return {
			forms: [],
			fields: {},
			submissions: [],
			total: 0,
			page: 1,
			limit: 20,
			loading: true,
			exporting: false,
			error: null
		};
	},
	computed: {
		current() {
			return this.form ?? this.forms[0]?.name ?? null;
		},
		tabs() {
			return this.forms.map((form) => ({
				name: form.name,
				label: form.name,
				link: "webforms/" + form.name,
				badge: form.count
			}));
		},
		columns() {
			return {
				date: { label: "Datum", type: "text", width: "1/4", mobile: true },
				email: { label: "E-mail", type: "text", width: "1/4", mobile: true },
				summary: { label: "Bericht", type: "text", width: "1/2" }
			};
		},
		rows() {
			return this.submissions.map((submission) => ({
				id: submission.id,
				date: this.formatDate(submission.date),
				email: this.text(submission.data?.email),
				summary: this.summary(submission),
				submission
			}));
		},
		index() {
			return (this.page - 1) * this.limit + 1;
		}
	},
	watch: {
		form() {
			this.page = 1;
			this.load();
		}
	},
	created() {
		this.load();
	},
	methods: {
		async load() {
			if (this.installed === false) {
				this.loading = false;
				return;
			}

			this.loading = true;
			this.error = null;

			try {
				this.forms = await this.$panel.api.get("plug-forms/forms");

				if (this.current) {
					const response = await this.$panel.api.get(
						"plug-forms/forms/" + encodeURIComponent(this.current) + "/submissions",
						{ page: this.page, limit: this.limit }
					);

					this.fields = Array.isArray(response.fields) ? {} : response.fields;
					this.submissions = response.data;
					this.total = response.total;
				} else {
					this.fields = {};
					this.submissions = [];
					this.total = 0;
				}
			} catch (error) {
				this.error = error.message ?? String(error);
			} finally {
				this.loading = false;
			}
		},
		paginate({ page }) {
			this.page = page;
			this.load();
		},
		/**
		 * Field names in config order, then any logged field
		 * that is no longer configured
		 */
		names(submission) {
			const names = Object.keys(this.fields);

			for (const name of Object.keys(submission.data ?? {})) {
				if (names.includes(name) === false) {
					names.push(name);
				}
			}

			return names;
		},
		label(name) {
			return this.fields[name] ?? name;
		},
		text(value) {
			if (value === null || value === undefined) {
				return "";
			}

			return Array.isArray(value) ? value.join(", ") : String(value);
		},
		summary(submission) {
			const value =
				submission.data?.message ??
				submission.data?.boodschap ??
				Object.entries(submission.data ?? {}).find(
					([name]) => name !== "email"
				)?.[1];

			const text = this.text(value).replace(/\s+/g, " ");

			return text.length > 80 ? text.slice(0, 80) + "…" : text;
		},
		formatDate(date) {
			if (!date) {
				return "";
			}

			const locale = (this.$panel.translation.code ?? "nl").replace("_", "-");

			try {
				return new Intl.DateTimeFormat(locale, {
					dateStyle: "short",
					timeStyle: "short"
				}).format(new Date(date));
			} catch {
				return date;
			}
		},
		escape(value) {
			return this.text(value)
				.replaceAll("&", "&amp;")
				.replaceAll("<", "&lt;")
				.replaceAll(">", "&gt;")
				.replaceAll('"', "&quot;")
				.replaceAll("\n", "<br>");
		},
		open(row) {
			const submission = row.submission;
			const parts = [];

			for (const name of this.names(submission)) {
				parts.push(
					`<p><strong>${this.escape(this.label(name))}</strong><br>${this.escape(submission.data[name]) || "—"}</p>`
				);
			}

			for (const [name, files] of Object.entries(submission.files ?? {})) {
				parts.push(
					`<p><strong>${this.escape(this.label(name))}</strong><br>${this.escape(files.map((file) => file.name))}</p>`
				);
			}

			const meta = [
				["Datum", row.date],
				["Taal", submission.language],
				["Pagina", submission.page],
				["IP-adres", submission.ip],
				["Browser", submission.userAgent]
			].filter(([, value]) => value);

			parts.push(
				"<hr>" +
					meta
						.map(([label, value]) => `<p><strong>${label}</strong><br>${this.escape(value)}</p>`)
						.join("")
			);

			// Kirby 6 escapes plain strings in `text`; every value above is
			// escaped already, so the markup is marked as trusted HTML
			this.$panel.drawer.open({
				component: "k-text-drawer",
				props: {
					icon: "email",
					title: row.date,
					text: this.$panel.html(parts.join(""))
				}
			});
		},
		options(row) {
			return [
				{
					text: "Weergeven",
					icon: "preview",
					click: () => this.open(row)
				}
			];
		},
		async exportToExcel() {
			if (!this.current || this.total === 0) {
				return;
			}

			this.exporting = true;

			try {
				const entries = [];
				let page = 1;
				let response;

				do {
					response = await this.$panel.api.get(
						"plug-forms/forms/" + encodeURIComponent(this.current) + "/submissions",
						{ page, limit: 500 }
					);
					entries.push(...response.data);
					page++;
				} while (entries.length < response.total && response.data.length > 0);

				const fields = Array.isArray(response.fields) ? {} : response.fields;

				exportSubmissions(this.current, entries, fields, (date) => this.formatDate(date));
			} catch (error) {
				this.$panel.notification.error(error);
			} finally {
				this.exporting = false;
			}
		}
	},
	template: `
		<k-panel-inside class="k-panelforms-view">
			<k-header>
				Web Forms

				<template #buttons>
					<k-button
						v-if="current && total > 0"
						:disabled="exporting"
						:icon="exporting ? 'loader' : 'download'"
						text="Export"
						variant="filled"
						size="sm"
						@click="exportToExcel"
					/>
				</template>
			</k-header>

			<k-box v-if="installed === false" theme="negative" icon="alert">
				plug-forms is niet geïnstalleerd. Deze weergave leest de inzendingen via de plug-forms API.
			</k-box>

			<k-box v-else-if="error" theme="negative" icon="alert" :text="error" />

			<template v-else>
				<k-tabs v-if="tabs.length > 1" :tab="current" :tabs="tabs" />

				<k-empty v-if="!loading && forms.length === 0" icon="email">
					Er zijn nog geen formulieren of inzendingen.
				</k-empty>

				<template v-else-if="current">
					<k-table
						:columns="columns"
						:index="index"
						:rows="rows"
						:empty="loading ? 'Laden…' : 'Nog geen inzendingen'"
						class="k-panelforms-table"
						@cell="open($event.row)"
					>
						<template #options="{ row }">
							<k-options-dropdown :options="options(row)" />
						</template>
					</k-table>

					<footer v-if="total > limit" class="k-bar k-panelforms-pagination" data-align="end">
						<k-pagination
							:details="true"
							:limit="limit"
							:page="page"
							:total="total"
							@paginate="paginate"
						/>
					</footer>
				</template>
			</template>
		</k-panel-inside>
	`
};
