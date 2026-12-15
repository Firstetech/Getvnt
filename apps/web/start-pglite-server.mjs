import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const pg = new PGlite('./data/pglite');
await pg.ready;
console.log("PGlite ready");

// Start the socket server
const server = new PGLiteSocketServer({
  db: pg,
  port: 5432,
  host: '127.0.0.1'
});

await server.start();
console.log("Socket server started on 127.0.0.1:5432");

// Keep process alive
setInterval(() => {}, 1000);
