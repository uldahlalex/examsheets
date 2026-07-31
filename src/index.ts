import {serve} from "bun";
import index from "./index.html";
import {getSheets, setSheets} from "./db.ts";

const server = serve({
    port: Number(process.env.PORT) || 3000,
    routes: {
        "/api/sheets": {
            async GET() {
                return Response.json(getSheets());
            },
            async PUT(req) {
                setSheets(await req.json());
                return Response.json({ok: true});
            },
        },
        "/*": index,
    },

    development: process.env.NODE_ENV !== "production" && {
        hmr: true,
        console: true,
    },
});

console.log(`Server running at ${server.url}`);
