import tailwind from "bun-plugin-tailwind";

await Bun.build({
    entrypoints: ["./src/index.html"],
    outdir: "./dist",
    target: "browser",
    sourcemap: "linked",
    minify: true,
    define: {
        "process.env.NODE_ENV": '"production"',
    },
    plugins: [tailwind],
});
