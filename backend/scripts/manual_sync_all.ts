import { syncAllAssistants } from '../src/services/secondarySyncService'

async function run() {
  try {
    await syncAllAssistants()
    console.log('完成全部二级助手同步')
  } catch (e) {
    console.error('同步失败:', e)
    process.exit(1)
  }
}

run().then(() => process.exit(0))
