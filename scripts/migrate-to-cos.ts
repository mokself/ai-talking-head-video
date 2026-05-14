/**
 * 数据迁移脚本：将本地文件上传到腾讯云 COS 并更新数据库路径
 *
 * 使用方式：npx tsx scripts/migrate-to-cos.ts
 *
 * 环境变量要求：
 * - DB_URL: PostgreSQL 连接字符串
 * - COS_SECRET_ID, COS_SECRET_KEY, COS_BUCKET, COS_REGION: COS 配置
 */

import { neon } from "@neondatabase/serverless"
import COS from "cos-nodejs-sdk-v5"
import fs from "node:fs/promises"
import path from "node:path"

// 读取 .env 文件
async function loadEnv() {
  try {
    const envFile = process.env.ENV_FILE || ".env.production"
    const envContent = await fs.readFile(path.resolve(envFile), "utf-8")
    for (const line of envContent.split("\n")) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith("#")) continue
      const eqIndex = trimmed.indexOf("=")
      if (eqIndex === -1) continue
      const key = trimmed.slice(0, eqIndex).trim()
      const value = trimmed.slice(eqIndex + 1).trim()
      if (!process.env[key]) {
        process.env[key] = value
      }
    }
  } catch {
    console.log("未找到 .env 文件，使用系统环境变量")
  }
}

async function main() {
  await loadEnv()

  const dbUrl = process.env.DB_URL
  if (!dbUrl) {
    console.error("DB_URL 环境变量未配置")
    process.exit(1)
  }

  const secretId = process.env.COS_SECRET_ID
  const secretKey = process.env.COS_SECRET_KEY
  const bucket = process.env.COS_BUCKET
  const region = process.env.COS_REGION

  if (!secretId || !secretKey || !bucket || !region) {
    console.error("COS 环境变量未完整配置")
    process.exit(1)
  }

  const cos = new COS({ SecretId: secretId!, SecretKey: secretKey! })
  const cosBucket = bucket!
  const cosRegion = region!
  const sql = neon(dbUrl!)

  async function uploadFileToCos(localPath: string, cosKey: string): Promise<boolean> {
    try {
      await fs.access(localPath)
    } catch {
      console.log(`  跳过（文件不存在）: ${localPath}`)
      return false
    }

    try {
      const buffer = await fs.readFile(localPath)
      await cos.putObject({
        Bucket: cosBucket,
        Region: cosRegion,
        Key: cosKey,
        Body: buffer,
      })
      console.log(`  上传成功: ${localPath} -> ${cosKey}`)
      return true
    } catch (err) {
      console.error(`  上传失败: ${localPath}`, err)
      return false
    }
  }

  function localPathToCosKey(localPath: string, prefix: string): string {
    const fileName = path.basename(localPath)
    return `${prefix}/${fileName}`
  }

  // 迁移 avatar 表
  console.log("\n=== 迁移 avatar 表 ===")
  const avatars = await sql`SELECT id, name, avatar_path, voice_path FROM avatar WHERE deleted = false`
  for (const avatar of avatars) {
    console.log(`处理 avatar [${avatar.id}] ${avatar.name}`)

    if (avatar.avatar_path && avatar.avatar_path.includes("D:")) {
      // 本地路径，需要迁移
      const cosKey = localPathToCosKey(avatar.avatar_path as string, `avatars/${avatar.name}`)
      const ok = await uploadFileToCos(avatar.avatar_path as string, cosKey)
      if (ok) {
        await sql`UPDATE avatar SET avatar_path = ${cosKey} WHERE id = ${avatar.id}`
      }
    } else if (avatar.avatar_path) {
      console.log(`  avatar_path 已是 COS key: ${avatar.avatar_path}`)
    }

    if (avatar.voice_path && avatar.voice_path.includes("D:")) {
      const cosKey = localPathToCosKey(avatar.voice_path as string, `voices/${avatar.name}`)
      const ok = await uploadFileToCos(avatar.voice_path as string, cosKey)
      if (ok) {
        await sql`UPDATE avatar SET voice_path = ${cosKey} WHERE id = ${avatar.id}`
      }
    } else if (avatar.voice_path) {
      console.log(`  voice_path 已是 COS key: ${avatar.voice_path}`)
    }
  }

  // 迁移 runninghub_task 表
  console.log("\n=== 迁移 runninghub_task 表 ===")
  const tasks = await sql`SELECT id, output_path FROM runninghub_task WHERE output_path IS NOT NULL AND output_path != ''`
  for (const task of tasks) {
    console.log(`处理 runninghub_task [${task.id}]`)

    if (task.output_path && task.output_path.includes("D:")) {
      const today = new Date().toISOString().split("T")[0]
      const ext = path.extname(task.output_path as string)
      const cosKey = `videos/${today}/${task.id}${ext}`
      const ok = await uploadFileToCos(task.output_path as string, cosKey)
      if (ok) {
        await sql`UPDATE runninghub_task SET output_path = ${cosKey} WHERE id = ${task.id}`
      }
    } else if (task.output_path) {
      console.log(`  output_path 已是 COS key: ${task.output_path}`)
    }
  }

  // 迁移 bgm 表
  console.log("\n=== 迁移 bgm 表 ===")
  const bgms = await sql`SELECT id, name, file_path FROM bgm`
  for (const bgm of bgms) {
    console.log(`处理 bgm [${bgm.id}] ${bgm.name}`)

    if (bgm.file_path && bgm.file_path.includes("D:")) {
      const cosKey = localPathToCosKey(bgm.file_path as string, "bgm")
      const ok = await uploadFileToCos(bgm.file_path as string, cosKey)
      if (ok) {
        await sql`UPDATE bgm SET file_path = ${cosKey} WHERE id = ${bgm.id}`
      }
    } else if (bgm.file_path) {
      console.log(`  file_path 已是 COS key: ${bgm.file_path}`)
    }
  }

  console.log("\n=== 迁移完成 ===")
}

main().catch((err) => {
  console.error("迁移失败:", err)
  process.exit(1)
})
