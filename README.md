# Specific Date Picker

> **Credits:** This control is a revamp of the [Specific Date Picker](https://github.com/rogerhillgsy/SpecificDateTimeControl) by **[Roger Hill](https://github.com/rogerhillgsy)**. The original idea, and the careful time zone handling this version keeps, are Roger's. This version rebuilds the control on Fluent UI v9 and adds clear validation. See [ORIGIN.md](ORIGIN.md).

A date and time picker that **never fills in a default time**. The standard Power Apps control quietly sets 08:00 when someone enters only a date. This one waits until the user enters the time, so appointment, arrival and deadline times are always deliberate.

![Preview](docs/preview.png)

## Works with
- [x] Model-driven apps
- [x] Canvas apps
- [ ] Power Pages (the original was designed to work there too; not tested yet)

## What's new compared with the original

| | Original (v1.1.0) | Revamp (v2.0.0) |
|---|---|---|
| Look | Plain browser inputs with custom CSS | Fluent UI v9 date and time boxes; follows the app's theme |
| Date without a time | Silently not saved | Not saved, and a warning says why |
| Outside earliest/latest | Silently not saved; the range shows only as a tooltip | Error message with the limit; the range shows under the boxes |
| Latest date `2025-06-30` | Read as midnight UTC, so most of that day was refused | Allows the whole of 30 June |
| Earliest date `2025-06-01` | Read as UTC, which could be a different day | Read in the user's local time |
| Time steps | No | ✅ e.g. only :00, :15, :30, :45 |
| Typing the year | Could save part-typed years (0002, 0020 …) | Waits for a pause, or for the user to leave the box |
| Read-only | Grey input, still focusable | Fluent disabled state; field security handled |
| Size | Plain DOM | 20 KB; React and Fluent from the platform |
| Time zones | User's Power Apps time zone | **Unchanged**: the same conversion as the original |

## Install
1. Download `SpecificDatePicker_managed.zip` from the latest release.
2. In [make.powerapps.com](https://make.powerapps.com): **Solutions → Import solution**, then pick the zip.

## Set up

### Model-driven app
1. In the form designer, select a **Date and Time** column whose format is *Date and time*.
2. **Components → + Component → Specific Date Picker**.
3. Optionally set **Earliest date**, **Latest date** and **Time step**.
4. Save and publish.

### Canvas app
1. **Insert → Get more components → Code → Specific Date Picker**.
2. Bind **Date and time field**, then read `SpecificDatePicker1.SpecificDateTimeField`.

## Properties

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| Date and time field | Date and Time | Yes | | The column to edit |
| Earliest date | Text | No | No limit | `2025-01-31`, `2025-01-31T09:00`, or days from now: `0` = now, `-7` = a week ago |
| Latest date | Text | No | No limit | Same formats. A date on its own allows the whole of that day. `30` = 30 days from now |
| Time step (minutes) | Whole number | No | Any minute | e.g. `15` allows only :00, :15, :30 and :45 |
| Appearance | Filled darker / Outline / Underline / Filled lighter | No | Filled darker | Input style. *Filled darker* matches modern model-driven forms |

### Rules
- Both boxes empty: the field is cleared.
- Only one box filled: the field is left **empty** and a warning asks for the other part. That's the point of the control: a date never gets a time nobody chose.
- Date and time outside the earliest/latest range, or not on the time step: the field is left empty and an error shows the limit.
- Changes are saved when the user leaves a box, or after a short pause in typing.

**Tip:** Make the column *Business required* if a missing time should block saving the record.

## Upgrading from the original
This is a **separate control** (namespace `PcfRevamp`). On each form, add **Specific Date Picker** to the same field, copy **Minimum Date** and **Maximum Date** into **Earliest date** and **Latest date**, then remove the old *SpecificDateTime* control.

Behaviour changes to know about: a *Latest date* given as a plain date now includes that whole day, and plain dates are read in local time instead of UTC.

## Build
```bash
npm install
npm run build      # build the control
npm start          # test harness at http://localhost:8181
npm test           # unit tests (try TZ=America/New_York npm test as well)
```
To package a solution:
```bash
pac solution init --publisher-name PcfRevamp --publisher-prefix pcfr --outputDirectory solution
cd solution
pac solution add-reference --path ..
dotnet build -c Release
```

The original repository also has Jest and Playwright tests, written for the original DOM-based control and the author's own environment. See [ORIGIN.md](ORIGIN.md) for the link.

## Changelog
- **2.0.0**: Fluent UI v9 revamp: visible validation, time steps, whole-day latest date, local-time date bounds, debounced saving, read-only handling.
- 1.1.0 and earlier: original control by Roger Hill.

## License
MIT. Original © 2024 Roger Hill. Revamp © 2026 PCF Revamp contributors. See [LICENSE](LICENSE).
