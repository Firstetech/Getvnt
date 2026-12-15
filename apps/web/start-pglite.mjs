import { PGlite } from '@electric-sql/pglite';

const pg = new PGlite('./data/pglite');
await pg.waitReady();
console.log("PGlite ready");

// Keep process alive
setInterval(() => {}, 1000);
