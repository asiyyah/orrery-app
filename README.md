# Orrery · product prototype

A clickable prototype of Orrery, a visibility tool for a fictional shipping co-op (Tidewell Carriers Co-op). Port names are real; every route, ship, trip, container and customer is invented.

One self-contained `index.html`: no build step, no dependencies beyond Google Fonts.

## The flow

Network → Route → Trip → Container, plus:

- **Diagram / Map**: the same six routes as a schematic or on real geography.
- **Everything it affects**: what a port hold-up reaches (routes, trips, customers), with a bulk "warn customers" action.
- **Container search**: from the top bar or any trip; try `ORRU 204719 3`.
- **Delay notice**: an editable message, then a sent state that carries across screens.

## Scenarios

The **Prototype** pill (bottom left) switches how the network looks today:

| Scenario | What it shows |
| --- | --- |
| A normal day | FEN late from a Colombo hold-up; NEX has no recent data |
| All clear | Every route on time; empty states throughout |
| Live updates stopped | Last-known picture, dimmed, with a "Try again" banner |
| Port Said closed | Three routes disrupted at once |

## Keyboard

Routes on the diagram and map are focusable (Tab, then Enter). Esc goes up one level. Dialogs trap focus and close with Esc.

## Deploy

Static. On Vercel, import the repo with the **Other** preset and no build command.

## Source

`index.html` is generated. Edit the files in `src/`, then run `python3 src/build.py`.
