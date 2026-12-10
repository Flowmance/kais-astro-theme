/**
 * Fonts, self-hosted through Fontsource (same families and weights the original loads).
 * fontPreloads: the files the first screen needs, preloaded by the layout.
 */
import "@fontsource/inter/latin-300.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import inter400 from "@fontsource/inter/files/inter-latin-400-normal.woff2?url";
import inter500 from "@fontsource/inter/files/inter-latin-500-normal.woff2?url";
import "@fontsource/anton/latin-400.css";
import anton400 from "@fontsource/anton/files/anton-latin-400-normal.woff2?url";
export const fontPreloads: string[] = [inter400, inter500, anton400];
