import type { Locale } from "@/lib/types/cv";

/**
 * The address of the home page in each language, as a QR code of 25 by 25: one
 * number for each row, one bit for each module. Made with
 * `uvx segno -e m -b 0 --mode byte -o out.txt <address>`. Make them again when
 * the address changes, or the test stops you.
 */
export const siteQr: Record<Locale, { address: string; rows: string }> = {
	en: {
		address: "https://keyzh.pages.dev",
		rows: "1fdac7f 105b941 1756c5d 174d95d 175215d 1041841 1fd557f 0007800 13f0397 15ade3e 05e1a69 073715f 0240261 1a09f92 1bf4f1f 17956ed 16e79f6 0012116 1fdd951 1052912 17577f3 17551c3 174fb1f 104b0b7 1fd3d89",
	},
	zh: {
		address: "https://keyzh.pages.dev/zh",
		rows: "1fdbc7f 1042541 175b85d 1747c5d 174f85d 105b941 1fd557f 0009400 1462725 1a9ab6b 025334d 01ab098 12c5261 05943e3 1e53b8d 00303b8 1bdd1f2 0013111 1fd7951 104a511 17403f2 174b496 175e23b 104f170 1fd9589",
	},
	ja: {
		address: "https://keyzh.pages.dev/ja",
		rows: "1fdcc7f 105b941 1757c5d 174f95d 175515d 1044841 1fd557f 0004800 13f7397 073be3e 0141a69 1ebe15f 00ed261 1789f92 1b44f1f 13b96ed 14cb9f6 0010116 1fd7951 105f910 175b7f0 17561c3 1742b1f 10400b7 1fd5589",
	},
};

export const QR_SIZE = 25;

/** The dark modules as one path, with a module as the unit. */
export function qrPath(locale: Locale) {
	return siteQr[locale].rows
		.split(" ")
		.flatMap((row, y) =>
			[...Number.parseInt(row, 16).toString(2).padStart(QR_SIZE, "0")].map(
				(bit, x) => (bit === "1" ? `M${x} ${y}h1v1h-1z` : ""),
			),
		)
		.join("");
}
