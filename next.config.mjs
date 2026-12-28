import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
	typescript: {
		ignoreBuildErrors: true,
	},
	turbopack: {
		rules: {
			"*.md": {
				loaders: ["raw-loader"],
				as: "*.js",
			},
			"*.toml": {
				loaders: ["raw-loader"],
				as: "*.js",
			},
		},
	},
	experimental: {
		// components/layout/turning-page.tsx
		viewTransition: true,
	},
	images: {
		// Cloudflare Pages has no image optimizer. Serve the prepared files directly.
		unoptimized: true,
		qualities: [75, 85],
		remotePatterns: [
			{ protocol: "https", hostname: "avatars.githubusercontent.com" },
			{ protocol: "https", hostname: "cdn.bsky.app" },
		],
		dangerouslyAllowSVG: true,
		contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
	},
	async redirects() {
		// The CV page was called "full" until December 2026.
		return ["", "/:locale(en|zh|ja)"].map((locale) => ({
			source: `${locale}/full`,
			destination: `${locale}/cv`,
			permanent: true,
		}));
	},
	async headers() {
		return [
			{
				source: "/:path*.:ext(svg|jpg|jpeg|png|webp|avif|ico)",
				headers: [
					{
						key: "Cache-Control",
						value: "public, max-age=31536000, immutable",
					},
				],
			},
			{
				source: "/files/:name*.pdf",
				headers: [{ key: "Cache-Control", value: "public, no-cache" }],
			},
		];
	},
	webpack(config) {
		config.module.rules.push({
			test: /\.(md|toml)$/,
			type: "asset/source",
		});

		return config;
	},
};

export default withNextIntl(nextConfig);
