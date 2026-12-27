/**
 * Safari's Reader drops a block that is short, or mostly links or lists. It
 * never drops one with this class. `article`, `header`, `hgroup` and `p` are
 * safe without it.
 */
export const KEPT_IN_READER = "footnotes";
