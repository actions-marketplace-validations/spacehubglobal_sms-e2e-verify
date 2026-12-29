import { run } from './commands.js';

run().catch((e) => {
  console.log(`::error::${e.message.replace(/%/g, '%25').replace(/\r?\n/g, '%0A')}`);
  process.exitCode = 1;
});
