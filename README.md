# plug-panelforms

Panel area **Web Forms** that lists the form submissions logged by
[plug-forms](https://github.com/remysiri/plug-forms), with a detail view and an Excel export.
In-house plugin of Plug Branding Agency.

- **Kirby 6** only (the Panel is Vue 3). Version 1.x was for Kirby 4/5 + Uniform.
- Needs **plug-forms 0.2+**: all data comes from its Panel API, this plugin reads no files.

## Installation

As a git submodule, like the other Plug plugins:

```bash
git submodule add https://github.com/remysiri/plug-panelforms.git site/plugins/plug-panelforms
```

No Composer or npm needed on the site: the built `index.js` and `index.css` are committed.

## What it does

The area appears in the Panel menu as **Web Forms** (`/panel/webforms`).

| Part | Behaviour |
|---|---|
| Tabs | One per form (configured forms and forms that still have a log). Only shown with more than one form; the badge is the number of submissions. |
| Table | Date, e-mail and a short excerpt of the message, newest first, 20 per page. |
| Detail | Click a row (or *Weergeven* in its menu): a drawer with every field under its label, uploaded file names, and date, language, page, IP address and browser. Values are HTML-escaped. |
| Export | **Export** downloads `<form>-<date>.xlsx` with **all** submissions of the current form: one column per field (labels and order from the plug-forms config), plus date, language and page. |

Who can see it: every Panel user. The plug-forms API refuses users without Panel access, and
returns 401 when not logged in.

## Where the data comes from

| Request | Used for |
|---|---|
| `GET /api/plug-forms/forms` | tabs: `[{ name, count }]` |
| `GET /api/plug-forms/forms/<form>/submissions?page=&limit=` | table and export: `{ total, page, limit, fields, data }` |

`fields` maps field names to their labels (resolved with `t()`) in config order. A form that
is no longer configured but still has a log returns `fields: []`; its columns then use the raw
field names. See the plug-forms README for the log format.

## Development

```
index.php               the Panel area and view (PHP)
src/index.js            registers the component
src/PanelFormsView.js   the view: data loading, table, drawer (template string, no .vue)
src/export.js           the Excel export (SheetJS)
index.js / index.css    what the Panel loads — index.js is built, index.css is written by hand
```

Kirby 6 compiles component templates at runtime, so the component is plain JS with a
`template` string: no Vue build step. esbuild only bundles the files and SheetJS into one
ES module (Kirby 6 loads plugin scripts with `import()`).

```bash
npm install        # esbuild + SheetJS (from the SheetJS CDN, not npm)
npm run build      # writes index.js — commit it
npm run dev        # rebuilds on change
```

Panel APIs used: `window.panel.plugin()`, `this.$panel.api.get()`,
`this.$panel.drawer.open()`, `this.$panel.notification`, and the core components
`k-panel-inside`, `k-header`, `k-tabs`, `k-table`, `k-pagination`, `k-options-dropdown`,
`k-text-drawer`, `k-box`, `k-empty`, `k-button`. (`k-view` and the global `$api` are gone or
legacy in Kirby 6.)

Before a release: build, check the area in a Kirby 6 Panel with a few logged submissions
(table, pagination, drawer, export, a second form), bump the version in `index.php` and
`composer.json`, and add a `CHANGELOG.md` entry.
