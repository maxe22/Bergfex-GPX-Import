# Bergfex GPX Import

A Chrome extension (Manifest V3) that imports several GPX files into [Bergfex](https://www.bergfex.com) in one go and fixes two things Bergfex does not do on its own:

- **Sport:** GPX files without a sport type are imported as "Hiking" by default. The extension sets the sport you choose (default: skiing) for all files at once.
- **Names:** A trailing date is removed from the activity name, e.g. `Silvretta Montafon 2015-03-28` becomes `Silvretta Montafon`.

It was written for bulk-importing ski days exported from iSki Tracks (see [scristobal/iski-gpx](https://github.com/scristobal/iski-gpx)), but works with any GPX files.

> This is an unofficial tool and is not affiliated with Bergfex. It automates the normal Bergfex web pages in your own browser session, so it can break when Bergfex changes its site.

## Screenshots

The panel follows the language of the Bergfex site: English (`bergfex.com`) on the left, German (`bergfex.de`) on the right.

<p>
  <img src="docs/screenshot-en.png" alt="Bergfex GPX Import panel in English" width="360">
  <img src="docs/screenshot-de.png" alt="Bergfex GPX Import panel in German" width="360">
</p>

## Features

- Select **multiple `.gpx` files** and import them one after another.
- Set **sport** and **visibility** (Private / Friends / Public, default: Public) once for all files.
- **Date removal** from the end of the name (`2015-03-28`, `28.03.2015`, `(2015-03-28)`, with or without time). It applies to `<name>` in `<trk>`, `<rte>` and `<metadata>` and to the file name. If a file has no name, the cleaned file name is used.
- **Duplicate protection** using a local import history:
  - *Skip files already imported* (default).
  - *Overwrite files already imported*: re-import with the current settings, then delete the old activity.
  - *Only remember*: mark files as imported without uploading them.
  - *Clear history*: reset the local history (Bergfex is not touched).
- **18 languages** for the interface, tooltips and log messages. The language follows the Bergfex site you are on. Sports and visibility options are read from Bergfex itself, so they match the site language.
- Sets the list to **100 entries per page** before uploading, if Bergfex offers that setting.
- Keeps going across page reloads and shows progress in a log.

## Installation

The extension is not in the Chrome Web Store. Load it as an unpacked extension:

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the project folder (the one containing `manifest.json`).

When you update, replace the folder, click the reload icon on the extension card and refresh the Bergfex tab.

## Usage

1. Sign in to Bergfex in Chrome. The extension uses your existing session and never asks for or stores credentials.
2. Open your activity list at `https://www.bergfex.<tld>/mybergfex/activities.list/`. The import only runs on this page, but you do not have to go there yourself: if you start the import (or click ↻) on any other Bergfex page, the extension switches to the activity list automatically and continues there. If the page cannot be reached, for example because you are not signed in, it stops after two attempts with a message in the log.
3. Click **GPX import** at the bottom right.
4. Choose your GPX files, then check sport and visibility.
5. Click **Start import** and keep the tab in the foreground. Each file takes roughly 15 to 20 seconds.

Start with a single file to make sure everything works for your account before importing many.

### What happens per file

1. The file is uploaded on the activity list. The new activity ID is taken from the upload response.
2. The extension opens `mybergfex/activities.edit/?id_activity=<id>`, sets the sport and saves.
3. On the activity page it opens the arrow menu next to "Edit", chooses "Adjust visibility" and picks the visibility.
4. In overwrite mode only: the old activity is then deleted through the same menu.

### Panel buttons

| Button | Purpose |
| --- | --- |
| Only remember | Mark the selected files as already imported, without uploading. Useful for files imported earlier by hand. |
| Clear history | Delete the local list of imported files. Bergfex activities stay unchanged. |
| Start import / Cancel | Run or stop the import. |
| Clear log / Diagnostics | Empty the log, or print details of the current page for troubleshooting. |
| ↻ (top right) | Re-read language, sports and visibility options from Bergfex. |

## Languages and domains

Supported site languages: Deutsch, Français, Español, Svenska, Dansk, Magyar, Slovenčina, Hrvatski, Русский, English, Italiano, Nederlands, Norsk, Suomi, Čeština, Polski, Slovenščina, Română.

The language is detected from the domain first, then from `<html lang>`:

- `bergfex.de`, `.at`, `.ch`: German
- `bergfex.com`: English
- `bergfex.fr`, `.es`, `.cz`, `.sk`, `.si`, `.pl`: French, Spanish, Czech, Slovak, Slovenian, Polish
- Other languages are subdomains of `bergfex.com`, e.g. `dk.bergfex.com` (Danish)

The language and the available sports are read on the activity list only. After switching the site language on Bergfex, open the activity list and click ↻. The language of the Bergfex page must match the language you want, because the options are read from that page.

To support another domain, add it to `TLD_LANG` in `content.js` and to the `matches` lists in `manifest.json`.

## Privacy and permissions

- Everything runs locally in your browser. The extension sends no data to any third party and has no server.
- Permissions: `storage` and `unlimitedStorage` (settings, import history and the log are kept in `chrome.storage.local`) and host access to the Bergfex domains listed in `manifest.json`.
- The import history stores file fingerprints (SHA-256), start time and activity IDs, not file contents.

## Known limitations

- Bergfex has no public API for this. The extension finds buttons and fields by icon classes, field types and labels. If Bergfex changes its markup, steps can fail.
- Not verified on the live site: the "entries per page" setting (its location on Bergfex is not known to the author) and the visibility label guesses for some languages. Icon- and position-based detection is used as a fallback.
- The file picker window is drawn by Chrome and the operating system, so it uses their language, not the Bergfex language. The extension replaces only the text in its own panel.
- Only imports made with the extension are remembered, and only in the same browser profile. Use *Only remember* for files imported earlier.
- Technical diagnostic output (Diagnostics button, menu candidates, network lines, HTML snippets) is not translated.

## Troubleshooting

- Run **Diagnostics** on the page where a step fails (activity list, edit page or activity page) and look at the log lines.
- In overwrite mode, if deleting the old activity fails, the log names the activity so you can delete it by hand.
- If a step cannot find an element, the log prints the relevant HTML context. Include it when opening an issue.

## Project structure

```
manifest.json     Extension manifest (MV3, default locale: en)
content.js        Panel UI, import state machine, language detection
hook.js           Page-world script that reads the upload response (new activity ID)
i18n.js           UI texts in 18 languages
_locales/         Extension name and description for Chrome's language
icons/            Extension icons
docs/             Screenshots used in this README
```

If you change texts in `i18n.js`, keep every language on the same keys and `{placeholders}`.

## Contributing

Issues and pull requests are welcome, especially for corrections to translations, Bergfex markup changes and additional domains. When reporting a problem, please include the Bergfex domain, the browser language and the log from the panel.

## License

This project is licensed under the [GNU General Public License v3.0](LICENSE) (GPL-3.0).
