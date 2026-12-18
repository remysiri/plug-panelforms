# Changelog

## 2.0.0 – 2026-12-18

Rewritten for Kirby 6 and plug-forms. **Breaking:** requires Kirby 6 and plug-forms 0.2+;
the old Uniform `site/logs/*.log` files are no longer read.

- Reads submissions through the plug-forms Panel API instead of parsing log files
- Built for the Kirby 6 Panel (Vue 3): plain JS component with a template string, bundled
  with esbuild (kirbyup and the Vue 2 single-file component are gone)
- Server-side pagination (20 per page); the Excel export fetches every submission
- Columns and the export use the field labels from the plug-forms config, in config order
- Detail drawer shows every field, uploaded file names, date, language, page, IP and browser
- Submission values are HTML-escaped in the detail drawer (they were inserted raw before);
  the drawer markup is passed as trusted HTML (`$panel.html()`), as Kirby 6 escapes plain strings
- Tabs only appear with more than one form; each tab shows its submission count
- Clear messages when plug-forms is missing or there are no submissions yet

## 1.0.0

First version: Panel area reading the Uniform `.log` files (Kirby 4/5).
