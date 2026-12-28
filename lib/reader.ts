/**
 * Safari's Reader drops a block that is short, or mostly links or lists. It
 * never drops one with this class. `article`, `header`, `hgroup` and `p` are
 * safe without it.
 */
export const KEPT_IN_READER = "footnotes";

/** Safari's Reader leaves out what has a class that begins with this word. It comes first. */
export const LEFT_OUT_OF_READER = "comment";
