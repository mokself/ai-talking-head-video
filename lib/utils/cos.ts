import "server-only"

import COS from "cos-nodejs-sdk-v5"
import fs from "node:fs/promises"
import path from "node:path"
import os from "node:os"
import { randomUUID } from "node:crypto"
import { COS_SIGNED_URL_EXPIRES } from "@/lib/utils/consts"

let cosClient: COS | null = null

function getCosClient(): COS {
  if (cosClient) return cosClient

  const secretId = process.env.COS_SECRET_ID
  const secretKey = process.env.COS_SECRET_KEY

  if (!secretId || !secretKey) {
    throw new Error("COS_SECRET_ID 和 COS_SECRET_KEY 环境变量未配置")
  }

  cosClient = new COS({ SecretId: secretId, SecretKey: secretKey })
  return cosClient
}

function getBucket(): string {
  const bucket = process.env.COS_BUCKET
  if (!bucket) throw new Error("COS_BUCKET 环境变量未配置")
  return bucket
}

function getRegion(): string {
  const region = process.env.COS_REGION
  if (!region) throw new Error("COS_REGION 环境变量未配置")
  return region
}

export async function uploadToCos(key: string, buffer: Buffer): Promise<string> {
  const client = getCosClient()
  const bucket = getBucket()
  const region = getRegion()

  await client.putObject({
    Bucket: bucket,
    Region: region,
    Key: key,
    Body: buffer,
  })

  return key
}

export async function deleteFromCos(key: string): Promise<void> {
  const client = getCosClient()
  const bucket = getBucket()
  const region = getRegion()

  await client.deleteObject({
    Bucket: bucket,
    Region: region,
    Key: key,
  })
}

export async function getSignedUrl(key: string, expires = COS_SIGNED_URL_EXPIRES): Promise<string> {
  const client = getCosClient()
  const bucket = getBucket()
  const region = getRegion()

  return new Promise((resolve, reject) => {
    client.getObjectUrl(
      {
        Bucket: bucket,
        Region: region,
        Key: key,
        Sign: true,
        Expires: expires,
      },
      (err, data) => {
        if (err) return reject(err)
        resolve(data.Url)
      }
    )
  })
}

export async function downloadToTemp(url: string, extension = ""): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`下载文件失败，状态码：${response.status}`)
  }

  const buffer = Buffer.from(await response.arrayBuffer())
  const tempDir = path.join(os.tmpdir(), "ai-video-cos")
  await fs.mkdir(tempDir, { recursive: true })

  const tempFile = path.join(tempDir, `${randomUUID()}${extension}`)
  await fs.writeFile(tempFile, buffer)

  return tempFile
}
