# IndCut Pro

[![Tests](https://github.com/josemejias081/industrial-cuts-app/actions/workflows/tests.yml/badge.svg)](https://github.com/josemejias081/industrial-cuts-app/actions/workflows/tests.yml)
[![Deploy to GitHub Pages](https://github.com/josemejias081/industrial-cuts-app/actions/workflows/pages.yml/badge.svg)](https://github.com/josemejias081/industrial-cuts-app/actions/workflows/pages.yml)
![Version](https://img.shields.io/badge/version-0.2.0-blue)
![License](https://img.shields.io/badge/license-proprietary-lightgrey)

[Español](README.md) · **English**

Cutting and bending planning for metal workshops: lay out bars and sheets with the least waste, calculate curved parts and produce shop-ready drawings.

**[Open the demo →](https://josemejias081.github.io/industrial-cuts-app/)**

- **Bars and profiles:** distributes linear cuts over stock bars, with kerf, and shows the offcut of each bar.
- **Sheets and boards:** places rectangular parts on standard sheets using guillotine cuts and flags reusable offcuts.
- **Tube and plate bending:** splits a ring into segments, calculates the chord, the sagitta and the cut length including the straight ends left by the bending machine, and produces a dimensioned drawing as PDF and, for laser, as DXF.

It runs in the browser with no installation and no server. Data never leaves the device.

> The user interface and the PDF reports are in Spanish.

![IndCut Pro home page](docs/img/index.png)

## Contents

- [Project status](#project-status)
- [Features](#features)
- [Usage](#usage)
- [Calculation rules](#calculation-rules)
- [Requirements and compatibility](#requirements-and-compatibility)
- [Running locally](#running-locally)
- [Privacy and data](#privacy-and-data)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Dependencies](#dependencies)
- [Development](#development)
- [Troubleshooting](#troubleshooting)
- [Limitations](#limitations)
- [Roadmap](#roadmap)
- [Glossary](#glossary)
- [License and ownership](#license-and-ownership)

## Project status

**Version 0.2.0 — working MVP.** The three tools, local persistence, on-screen drawings and PDF and DXF export are implemented and covered by automated tests. There are no user accounts, server or database yet. See [`CHANGELOG.md`](CHANGELOG.md) for the change history.

**Devices:** the app is designed for desktop and laptop. On tablets and phones the layout adapts and is meant for **viewing** drawings and results; entering orders and exporting PDF and DXF are recommended on desktop.

## Features

### Bars and profiles

Page [`tubular.html`](tubular.html).

![Bars and profiles](docs/img/tubular.png)

- Configurable stock length and kerf.
- Order of lengths and quantities.
- Automatic distribution of cuts over bars (First Fit Decreasing).
- Bars drawn to scale, with cuts and kerf.
- Offcut per bar and total offcut.
- Warning when kerf forces more bars than a cut without kerf.
- PDF report: header, kerf and stock length, table of bars with lengths and offcuts, notes, and operator signature and date.

### Sheets and boards

Page [`plate.html`](plate.html).

![Sheets and boards](docs/img/plate.png)

- Standard sheets of `3000 x 1500 mm` and `2000 x 1000 mm`, with an informative thickness.
- Cost per sheet, kerf and an option to allow part rotation.
- Order with description, length, width and quantity.
- Automatic placement over one or more sheets, always with guillotine cuts.
- Scaled layouts, investment, efficiency and waste cost.
- Reusable offcuts larger than 300 x 300 mm.
- PDF report with the parts table and a vector layout of each sheet (sharp at any zoom, selectable text), notes and signature.

### Tube and plate bending

Page [`bending.html`](bending.html). Full design (in Spanish) in [`docs/curvado/diseno_modulo_curvado.md`](docs/curvado/diseno_modulo_curvado.md).

![Tube and plate bending](docs/img/bending.png)

- **Five material types:**
  - round tube;
  - square tube;
  - rectangular tube, stating which side lies in the plane of the circle;
  - rolled plate: bent through its thickness and fitted on edge;
  - laser plate: flat ring segments cut by laser, not bent.
- **Inputs:** diameter measured on the inner face, the centreline or the outer face (for laser, inner and outer Ø), total angle (partial arcs allowed), number of equal segments and straight end per side.
- **Results:** segment angle, developed length, cut length, and the chord, sagitta and arc of each face (inner, centreline and outer).
- **Live calculation:** results and drawing update as you type. Input errors are shown on the page.
- **Dimensioned drawing** on screen (SVG) and in the PDF: the full ring with numbered segments and diameters, and one segment on its own with chord, sagitta and straight ends.
- **Cutting plan inside the module:** tube segments are laid out on bars, as in Bars and profiles, and rolled plate segments on standard sheets, as in Sheets and boards.
- **Continuous piece:** compares with bending a single piece and cutting it afterwards, which loses the straight ends only twice.
- **Outputs:** PDF with the drawing, the tables and the cutting plan. For laser plate, also a **DXF** of the segment at 1:1 scale in millimetres.

### Interface

- Navigation between the three tools from the header of any page, with the current one highlighted.
- Light and dark mode: the initial choice follows the system (`prefers-color-scheme`) and the chosen one is saved in the browser.
- Visible focus states and keyboard-accessible controls.
- Icons by [Lucide](https://lucide.dev).

## Usage

### Bars and profiles, and sheets and boards

1. Open the app and choose a tool.
2. Set the material (stock length or sheet size) and the kerf **before** entering the order.
3. Add the parts: the plan is recalculated with every change.
4. Check the layout, offcuts and reusable pieces.
5. Export the PDF and fill in the notes and operator signature on paper.

### Bending

1. Choose the material type and fill in the section.
2. Enter the diameter and the face it is measured on, the total angle, the segments and the straight end of your bending machine.
3. Check the cut length, the chord and sagitta of the reference face, and the segment drawing.
4. For tubes and rolled plate, enter the stock (bar length or standard sheet) and the kerf, and review the cutting plan.
5. Export the PDF and, for laser plate, the DXF.

## Calculation rules

### Linear cuts

The length used on a bar is:

```text
sum of cut lengths + (number of cuts - 1) x kerf
```

Kerf is applied between cuts, not after the last cut on the bar.

### Sheets and boards

The algorithm works with free rectangular spaces and **guillotine cuts** (edge to edge, suitable for saws, shears or cutting discs). It accounts for kerf when checking whether a part fits in normal or rotated orientation, and opens a new sheet when a part fits in none of the open ones.

- **Strategies:** 10 strategies are tried for each order. Each combines a part order (by area, interleaved, by longest side or by perimeter), a way of choosing the space and orientation, and a way of splitting the leftover. The first two are the original algorithm, so the result never uses more sheets than before; the other eight were chosen by measuring 3,000 random orders.
- **Tie-break:** the plan with fewer sheets wins; on a tie, the one with **fewer cuts** (in guillotine cutting, cuts = parts + offcuts − 1 per sheet), which is simpler to cut; and if still tied, the one with the largest offcut.
- **Result:** about 4.5% fewer sheets. For example, 3 parts of 1200 x 800 with rotation fit side by side on one 3000 x 1500 sheet instead of two. Calculation takes a few milliseconds per order and under half a second with 800 parts.

As with bars, kerf only counts between parts and not at the sheet edge: a part the exact size of the sheet fits, and two parts of 1498.5 mm with 3 mm kerf take exactly 3000 mm. Offcuts are shown at their real size, after kerf.

### Bending

Everything is calculated on the **neutral axis**, the line that is neither stretched nor compressed when bending:

| Material | Neutral radius (Rn) |
|---|---|
| Round tube | inner R + Ø / 2 |
| Square tube | inner R + side / 2 |
| Rectangular tube | inner R + side in the plane / 2 |
| Rolled plate | inner R + thickness / 2 |

For each segment, with N segments and a total angle α:

```text
angle          θ = α / N
developed      L = Rn · θ            (θ in radians)
chord          c = 2 · R · sin(θ / 2)
sagitta        h = R · (1 − cos(θ / 2))
cut length     = L + 2 × straight end, rounded up to 0.1 mm
```

Chord and sagitta are given for the reference face (the one the diameter was entered for) and for the other two. The continuous piece counts N developed lengths, one kerf between segments and the straight end only at both ends.

**Example checked in the tests:** square tube 50 x 50 x 3, inner Ø 2000, 4 segments and 150 mm straight ends → Rn = 1025 mm, developed length 1610.1 mm, **cut length 1910.1 mm**, inner chord 1414.2 mm.

### Measurements, kerf and warnings

- Measurements and kerf accept decimals with a comma or a dot (for example 2,5 or 3.2 mm). Quantities are whole numbers greater than 0.
- Negative or zero measurements are rejected, as are parts that do not fit the selected stock.
- The bar cannot be shortened, the sheet size changed or rotation disabled if any part of the order would stop fitting.
- **Strict rule:** a part is never planned shorter. If kerf forces more bars or sheets than a cut without kerf, or a bent part does not fit the stock, the screen and the PDF say so, so the planner can record it in the notes.

## Requirements and compatibility

- A current desktop browser: Chrome, Edge or Firefox. Recent Safari versions should work but are not tested systematically.
- JavaScript, `localStorage`, CSS Grid and Flexbox enabled.
- **Offline:** all libraries are bundled in the repository. Only the Inter typeface is loaded from Google Fonts; offline, the system font is used.
- Running the app needs no Node.js, no build step and no application server.

## Running locally

Serve the project folder with any static HTTP server. From the root:

```bash
python3 -m http.server 8000
```

Or, with Ruby:

```bash
ruby -run -e httpd . -p 8000
```

Then open `http://localhost:8000/`.

> Use a local server rather than opening the files by double-clicking (`file://`): in that mode `localStorage` and downloads behave differently from browser to browser, and it is not tested.

### Published demo

The app is published automatically at **https://josemejias081.github.io/industrial-cuts-app/** with every change merged into `main`, by the [`.github/workflows/pages.yml`](.github/workflows/pages.yml) workflow.

## Privacy and data

- **Data never leaves the browser.** There is no server, no accounts, no tracking cookies and no analytics.
- Orders and settings are stored in the `localStorage` of the browser and device in use.
- Clearing site data deletes the saved projects, and they are not synced between devices. Keep the exported PDF as the record of each job.
- The "Limpiar" (bars) and "Borrar todo" (sheets) buttons ask for confirmation and clear only that tool's order: they keep the settings, the other tools' data and the theme. Bending saves its data automatically and has no clear button.
- If any saved data is corrupt or invalid, the app discards it and uses the defaults.

<details>
<summary><code>localStorage</code> keys</summary>

| Key | Purpose |
| --- | --- |
| `indcut-theme` | Light or dark mode. |
| `wf_longitud` | Stock bar length. |
| `wf_kerf` | Kerf for bars and profiles. |
| `wf_kerf_configured` | Marks that the user has set the bar kerf. |
| `wf_cortes` | Linear cutting order. |
| `wf_tipo_chapa` | Selected standard sheet size. |
| `wf_espesor_chapa` | Informative sheet thickness. |
| `wf_biz_2d` | Sheets and boards order. |
| `wf_kerf_2d` | Kerf for sheets and boards. |
| `wf_precio_tablero` | Cost per sheet. |
| `wf_rotar_2d` | Allow part rotation (`1` or `0`). |
| `wf_curvado` | Bending data: type, dimensions, stock and kerf. |

</details>

## Architecture

```text
Pages (HTML + js/*.js)          read the form, render results and export
        │
        ▼
Core (js/core/*.js)             pure calculation, no DOM or localStorage, tested with node:test
  linear.js · packing.js        bar distribution and guillotine packing
  bending.js                    bending geometry and cutting plan
  input.js · storage.js         input validation and safe reading of saved data
        │
        ▼
Outputs
  report.js · plano-pdf.js      shared PDF parts and vector sheet layout (jsPDF)
  plano-curvado.js              bending drawing: shared primitives → SVG (screen) and PDF
  dxf.js                        DXF R12 of the laser plate segment
  logo.js                       logo: one geometry for the SVG and the PDF header
```

Each core module is loaded as a classic script in the browser (exposing `window.IndCutCore`) and with `require()` in Node for the tests. The bending drawing is described once as primitives (arc, circle, line, dimension, text), and two renderers turn them into SVG and PDF, so what is on screen and what is printed always match.

## Project structure

```text
industrial-cuts-app/
├── index.html                home
├── tubular.html              bars and profiles
├── plate.html                sheets and boards
├── bending.html              bending
├── css/
│   ├── common.css            shared theme and styles
│   ├── index.css
│   ├── tubular.css
│   ├── plate.css             also the base theme of bending.html
│   ├── bending.css
│   └── tailwind.css          generated with npm run build:css
├── img/logo/              logo, favicon and mobile icon
├── js/
│   ├── common.js             light/dark theme and icons
│   ├── tubular.js            bars and profiles page
│   ├── plate.js              sheets and boards page
│   ├── bending.js            bending page
│   ├── core/                 DOM-free logic (see Architecture)
│   └── vendor/               third-party libraries, pinned versions
│       └── licencias/        licenses of those libraries
├── tests/                    automated tests (npm test)
├── docs/                     design notes, audits and screenshots (not published)
│   ├── curvado/
│   ├── marca/                full logo in light and dark, and proposals
│   └── img/
├── .github/workflows/
│   ├── tests.yml             tests on every pull request
│   └── pages.yml             tests and deploy to GitHub Pages
├── package.json              development only
├── tailwind.config.js        Tailwind configuration (development)
├── tailwind.input.css        Tailwind input (development)
├── CHANGELOG.md
├── LICENSE
├── README.md
└── README.en.md
```

## Dependencies

Libraries are served from the repository itself, in `js/vendor/`, with the version pinned in the file name:

| Library | Version | File | Purpose |
| --- | --- | --- | --- |
| [Lucide](https://lucide.dev) | 1.89.0 | `lucide-1.89.0.min.js` | Interface icons. |
| [jsPDF](https://github.com/parallax/jsPDF) | 4.2.1 | `jspdf-4.2.1.umd.min.js` | PDF generation. |
| [jsPDF AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable) | 5.0.9 | `jspdf-autotable-5.0.9.min.js` | PDF tables. |

Their licenses are in `js/vendor/licencias/`. They were downloaded from the npm registry and their integrity was checked. To update one, replace the file with the new version, with the new number in its name, and update the reference in the pages.

[Tailwind CSS](https://tailwindcss.com) 3.4.17 styles are compiled into `css/tailwind.css`, also committed. The only external runtime dependency is the [Inter](https://fonts.google.com/specimen/Inter) typeface.

## Development

### Setup

Node.js 18 or later, for development only:

```bash
npm install
```

### Commands

| Command | What it does | Needs `npm install`? |
| --- | --- | --- |
| `npm test` | Runs the tests in `tests/` with Node's built-in test runner. | No |
| `npm run check` | Checks the syntax of every script. | No |
| `npm run build:css` | Regenerates `css/tailwind.css`. Run it after adding or changing Tailwind classes. | Yes |
| `npm run check:css` | Fails if `css/tailwind.css` is out of date. | Yes |

### Continuous integration

GitHub Actions runs `check`, `test` and `check:css` on Node 18 and 24 for every pull request ([`tests.yml`](.github/workflows/tests.yml)), and again before every deploy to GitHub Pages ([`pages.yml`](.github/workflows/pages.yml)): if anything fails, nothing is published. Only the HTML files, `css/`, `js/` and `img/` are published; tests, `docs/` and configuration are left out.

### Workflow

1. Create one branch per change from `main`.
2. Add or update the core tests together with the change.
3. Open a pull request and wait for the tests to pass.
4. Merge with a **merge commit** (not squash). Once in `main`, the app is published.
5. Check the published page.
6. Record the change in [`CHANGELOG.md`](CHANGELOG.md).

### Manual check before publishing

1. All four pages open with no errors in the browser console.
2. Navigation between `index.html`, `tubular.html`, `plate.html` and `bending.html` works from the logo and from the module menu, which highlights the current page.
3. Light and dark mode look right.
4. Kerf works with zero, with a positive value and with decimals.
5. Sheets: both standard sizes and rotated parts.
6. Bending: all five types, a partial arc and a segment that does not fit the bar or sheet.
7. A part that does not fit shows a clear message.
8. The three PDF types show tables, drawings, notes and signature correctly, and the DXF opens in a CAD program.
9. The layout works on desktop and in a narrow window.

## Troubleshooting

| Problem | Likely cause and fix |
| --- | --- |
| Saved orders are gone | Site data was cleared, or another browser or device is being used. Data is local: keep the PDFs as a record. |
| The PDF or DXF does not download | The browser blocks downloads from the site: allow them in its settings. If you opened the page with `file://`, use a local server. |
| The typeface looks different | There is no connection to Google Fonts, so the system font is used. Calculations are not affected. |
| CI fails on "Comprobar CSS de Tailwind generado" | Classes were changed without regenerating the CSS. Run `npm run build:css` and commit `css/tailwind.css`. |
| The Pages deploy fails with "No artifacts named github-pages" | A transient failure. Start a fresh run of the workflow (*Run workflow* on `main`). Do **not** use "Re-run failed jobs": it uploads a second artifact with the same name and fails with "Multiple artifacts". |

## Limitations

- Storage is local: no collaboration, accounts or permissions.
- Sheet placement uses heuristics and does not guarantee the mathematical optimum for every order.
- Bending:
  - no springback compensation: the operator adjusts the machine until the chord and sagitta match the drawing;
  - no minimum bending radius warning per profile;
  - laser segments are not nested on the sheet inside the app: the laser software does that from the DXF;
  - the DXF has not yet been validated in a CAD program or the laser software.
- Before manufacturing, confirm tolerances, cutting direction, material, tooling and technical allowance.

## Roadmap

- Validate the DXF and the results with workshops and operators.
- Import and export orders in a structured format.
- Job history and backups.
- Bending: springback compensation per material, a profile library with minimum radius, and reverse mode (from chord and sagitta to radius).
- Users, permissions and remote storage for a multi-user version.

## Glossary

| Term | Meaning |
| --- | --- |
| **Kerf** | Material lost in each cut due to the tool's width (disc, saw, laser). |
| **Offcut** | Material left unused on a bar or sheet. A reusable offcut is large enough for another job. |
| **Guillotine cut** | A straight cut from edge to edge of the part or sheet piece, like a saw or shear cut. |
| **Neutral axis** | The line of the section that is neither stretched nor compressed when bending. Its length is the developed length. |
| **Developed length** | Length of the arc on the neutral axis: the straight length of material that becomes the bent part. |
| **Chord** | Straight-line distance between the two ends of an arc. Used to check the part in the workshop. |
| **Sagitta** | Maximum distance between the chord and the arc. |
| **Straight end** | The length at each end that the bending machine cannot bend. It is cut off and discarded. |
| **Reference face** | The face (inner, centreline or outer) on which the diameter is measured and the chord and sagitta are checked. |

## License and ownership

**IndCut Pro** is owned by **Mejias Group C.A.** It is offered as a standalone service or integrated into the **Invertya** platform.

Proprietary software. © 2026 Mejias Group C.A. All rights reserved. See [`LICENSE`](LICENSE) (in Spanish). The code is visible in this repository, but that grants no right to use, copy or distribute it.
