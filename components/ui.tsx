import type {
  ButtonHTMLAttributes,
  CSSProperties,
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";

export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

/** Stagger delay for the `.mz-reveal` fade-up animation (sets the --d CSS var). */
export const revealDelay = (ms: number): CSSProperties => ({ ["--d" as string]: `${ms}ms` });

type Variant = "primary" | "outline" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-aurora-soft to-aurora text-night font-medium " +
    "shadow-[0_0_0_1px_rgba(139,127,214,0.35),0_10px_28px_-10px_rgba(139,127,214,0.6)] " +
    "hover:shadow-[0_0_0_1px_rgba(139,127,214,0.55),0_12px_34px_-10px_rgba(179,167,240,0.8)] " +
    "hover:-translate-y-px active:translate-y-0",
  outline: "border border-line/80 text-moon hover:border-aurora/60 hover:text-aurora-soft hover:bg-aurora/[0.06]",
  ghost: "text-muted hover:text-moon",
};

/** Shared button styling so <Link> and <button> can look identical. */
export function buttonClass(variant: Variant = "primary", className?: string): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm transition-all duration-200",
    "disabled:cursor-not-allowed disabled:opacity-40 disabled:translate-y-0 disabled:shadow-none",
    VARIANTS[variant],
    className,
  );
}

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button className={buttonClass(variant, className)} {...props} />;
}

export function Card({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={style}
      className={cn(
        "relative rounded-2xl border border-line/70 bg-panel/55 p-5 backdrop-blur-sm",
        "shadow-[inset_0_1px_0_rgba(236,233,247,0.05),0_24px_48px_-28px_rgba(0,0,0,0.7)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

const CONTROL =
  "w-full rounded-xl border border-line bg-night-deep/40 px-3.5 py-2.5 text-sm text-moon " +
  "outline-none transition-all placeholder:text-muted/40 " +
  "focus:border-aurora/60 focus:bg-night-deep/70 focus:ring-2 focus:ring-aurora/30";

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(CONTROL, props.className)} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(CONTROL, "resize-none leading-7", props.className)} />;
}
