import mongoose from 'mongoose'
import { config, mongoOptions } from './config'
import { app } from './app'
import { startJobs } from './lib/jobs'

async function main() {
  await mongoose.connect(config.MONGODB_URI, mongoOptions)
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()))
  app.listen(config.PORT, () => console.log(`API JORDY sur le port ${config.PORT}`))
  startJobs() // annulation automatique des commandes en attente trop anciennes
}
main().catch((e) => { console.error(e); process.exit(1) })
