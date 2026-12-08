const dns = require('node:dns');

dns.setServers(['8.8.8.8']);

require('node:child_process').spawn(
  process.execPath,
  [
    require.resolve('tsx/cli'),
    'src/seed.ts'
  ],
  {
    stdio: 'inherit',
    env: process.env
  }
);