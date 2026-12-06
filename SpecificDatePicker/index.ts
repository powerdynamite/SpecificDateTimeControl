import * as React from "react";
import { webLightTheme } from "@fluentui/react-components";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { Appearance, SpecificDatePicker as SpecificDatePickerView } from "./SpecificDatePicker";
import { parseBound, toUserWallClock } from "./datetime";

/**
 * Date and time picker that never fills in a default time.
 *
 * Time zones work exactly as in Roger Hill's original control: the platform's value is shown as
 * wall-clock time in the user's Power Apps time zone (see toUserWallClock), and what the user
 * types is returned as a local Date. While the user hasn't changed anything, the platform's own
 * value is passed back untouched.
 */
export class SpecificDatePicker implements ComponentFramework.ReactControl<IInputs, IOutputs> {
    private notifyOutputChanged: () => void;
    private output: Date | null = null;

    public init(context: ComponentFramework.Context<IInputs>, notifyOutputChanged: () => void): void {
        this.notifyOutputChanged = notifyOutputChanged;
    }

    public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
        const p = context.parameters;
        const field = p.SpecificDateTimeField;
        const raw = asDate(field.raw);
        this.output = raw;
        const shown = raw ? toUserWallClock(raw, context.userSettings.getTimeZoneOffsetMinutes(raw)) : null;

        // Bounds are local wall-clock dates, so format them as they are (the platform formatter could shift time zones).
        const formatDateTime = (d: Date) => d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

        return React.createElement(SpecificDatePickerView, {
            value: shown,
            min: parseBound(p.MinDate.raw, "min"),
            max: parseBound(p.MaxDate.raw, "max"),
            minuteStep: p.MinuteStep.raw,
            appearance: (p.appearance.raw as Appearance) || "filled-darker",
            disabled: context.mode.isControlDisabled || field.security?.editable === false,
            masked: field.security?.readable === false,
            theme: context.fluentDesignLanguage?.tokenTheme ?? webLightTheme,
            getString: (key: string) => context.resources.getString(key),
            formatDateTime,
            onChange: (v: Date | null) => {
                this.output = v;
                this.notifyOutputChanged();
            },
        });
    }

    public getOutputs(): IOutputs {
        // null clears the field; the generated type only says Date | undefined.
        return { SpecificDateTimeField: this.output as Date };
    }

    public destroy(): void {
        // Nothing to clean up: the platform unmounts the React tree.
    }
}

/** The platform gives a Date or null; test hosts sometimes give a string. Anything unusable counts as empty. */
function asDate(v: unknown): Date | null {
    const d = v instanceof Date ? v : typeof v === "string" && v.trim() ? new Date(v) : null;
    return d && !Number.isNaN(d.getTime()) ? d : null;
}
