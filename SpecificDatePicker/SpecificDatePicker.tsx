import * as React from "react";
import { Field, FluentProvider, Input, InputProps, makeStyles, shorthands, Theme, tokens } from "@fluentui/react-components";
import { sameMinute, toDateInput, toTimeInput, validate, ValidationError } from "./datetime";

export type Appearance = NonNullable<InputProps["appearance"]>;

export interface SpecificDatePickerProps {
    /** Current value as wall-clock time in the user's time zone, or null. */
    value: Date | null;
    min?: Date;
    max?: Date;
    minuteStep?: number | null;
    appearance: Appearance;
    disabled: boolean;
    masked: boolean;
    theme: Theme;
    getString: (key: string) => string;
    formatDateTime: (d: Date) => string;
    onChange: (value: Date | null) => void;
}

const DEBOUNCE_MS = 600; // native date inputs report each typed year digit; wait for a pause before saving

const useStyles = makeStyles({
    root: { width: "100%", backgroundColor: "transparent" },
    row: { display: "flex", ...shorthands.gap(tokens.spacingHorizontalS), width: "100%" },
    date: { flexGrow: 3, flexBasis: 0, minWidth: "9em" },
    time: { flexGrow: 2, flexBasis: 0, minWidth: "6.5em" },
});

export const SpecificDatePicker: React.FC<SpecificDatePickerProps> = (p) => {
    const styles = useStyles();
    const [date, setDate] = React.useState(p.value ? toDateInput(p.value) : "");
    const [time, setTime] = React.useState(p.value ? toTimeInput(p.value) : "");
    const [error, setError] = React.useState<ValidationError | undefined>();
    const lastSaved = React.useRef<Date | null>(p.value);
    const timer = React.useRef<number | undefined>();
    const focused = React.useRef(false);

    // Follow outside changes (scripts, refresh, another control on the same field) unless the user is editing.
    const valueKey = p.value ? p.value.getTime() : null;
    React.useEffect(() => {
        lastSaved.current = p.value;
        if (focused.current) return;
        setDate(p.value ? toDateInput(p.value) : "");
        setTime(p.value ? toTimeInput(p.value) : "");
        setError(undefined);
    }, [valueKey]);

    React.useEffect(() => () => window.clearTimeout(timer.current), []);

    const commit = (d: string, t: string) => {
        window.clearTimeout(timer.current);
        const r = validate(d, t, p.min, p.max, p.minuteStep);
        setError(r.error);
        if (!sameMinute(r.value, lastSaved.current)) {
            lastSaved.current = r.value;
            p.onChange(r.value);
        }
    };

    const later = (d: string, t: string) => {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => commit(d, t), DEBOUNCE_MS);
    };

    const message = (e: ValidationError | undefined): string | undefined => {
        if (!e) return undefined;
        const s = p.getString(e.key);
        if (e.key === "Error_Before" || e.key === "Error_After") return s.replace("{0}", p.formatDateTime(e.bound));
        if (e.key === "Error_Step") return s.replace("{0}", String(e.step));
        return s;
    };

    const hint = (() => {
        if (p.min && p.max) return p.getString("Hint_Between").replace("{0}", p.formatDateTime(p.min)).replace("{1}", p.formatDateTime(p.max));
        if (p.min) return p.getString("Hint_From").replace("{0}", p.formatDateTime(p.min));
        if (p.max) return p.getString("Hint_Until").replace("{0}", p.formatDateTime(p.max));
        return undefined;
    })();

    const locked = p.disabled || p.masked;
    const common = {
        appearance: p.appearance,
        disabled: locked,
        onFocus: () => (focused.current = true),
        onBlur: () => {
            focused.current = false;
            commit(date, time);
        },
    };

    return (
        <FluentProvider theme={p.theme} className={styles.root}>
            <Field validationState={error ? (error.key === "Error_NeedTime" || error.key === "Error_NeedDate" ? "warning" : "error") : "none"} validationMessage={message(error)} hint={error ? undefined : hint}>
                <div className={styles.row}>
                    <Input
                        {...common}
                        className={styles.date}
                        type={p.masked ? "text" : "date"}
                        value={p.masked ? "****" : date}
                        min={p.min ? toDateInput(p.min) : undefined}
                        max={p.max ? toDateInput(p.max) : undefined}
                        aria-label={p.getString("Aria_Date")}
                        onChange={(_, d) => {
                            setDate(d.value);
                            later(d.value, time);
                        }}
                    />
                    <Input
                        {...common}
                        className={styles.time}
                        type={p.masked ? "text" : "time"}
                        value={p.masked ? "****" : time}
                        step={p.minuteStep && p.minuteStep > 1 ? p.minuteStep * 60 : undefined}
                        aria-label={p.getString("Aria_Time")}
                        onChange={(_, d) => {
                            setTime(d.value);
                            later(date, d.value);
                        }}
                    />
                </div>
            </Field>
        </FluentProvider>
    );
};
