export const panelClass = "rounded-lg border border-line bg-tile text-ink";
/** A card that only groups content: on phones it loses its frame. */
export const groupClass = "text-ink sm:rounded-lg sm:border sm:border-line sm:bg-tile";
/** Rule between two groups on phones. */
export const ruleClass = "max-sm:border-t-2 max-sm:border-line max-sm:pt-7";
/** The same rule, only under a previous card. */
export const betweenRuleClass = "max-sm:[section+&]:border-t-2 max-sm:[section+&]:border-line max-sm:[section+&]:pt-7";
/** Thin rules between the rows of a list on phones. */
export const listRuleClass = "max-sm:[&>li+li]:border-t max-sm:[&>li+li]:border-line max-sm:[&>li+li]:pt-2";
export const linkClass = "text-sm font-semibold text-data underline underline-offset-4 hover:no-underline";
export const quietLinkClass = "text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink";
