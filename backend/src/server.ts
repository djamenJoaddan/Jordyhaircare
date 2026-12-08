import mongoose from 'mongoose'
import { config } from './config'
import { app } from './app'

async function main() {
  await mongoose.connect(config.MONGODB_URI)
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()))
  app.listen(config.PORT, () => console.log(`API JORDY sur le port ${config.PORT}`))
}
main().catch((e) => { console.error(e); process.exit(1) })
