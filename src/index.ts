import {serve} from "bun";
import index from "./index.html";
import {getSheets, setSheets} from "./db.ts";

const writeToken = process.env.WRITE_TOKEN;

const server = serve({
    port: Number(process.env.PORT) || 3000,
    routes: {
        "/api/sheets": {
            async GET() {
                return Response.json(await getSheets());
            },
            async PUT(req) {
                if (writeToken && req.headers.get('authorization') !== `Bearer ${writeToken}`) {
                    return Response.json({error: 'Unauthorized'}, {status: 401});
                }
                await setSheets(await req.json());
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
