import { z } from 'zod'
import { publishedTaskDescriptions, taskDescriptionSchema, taskDescriptionsSchema } from '@/content/task-description'

const owner = 'AndreyZayzew01'
const repository = `${owner}/DevAcademy`
const file = 'src/content/task-description-overrides.json'
const endpoint = `https://api.github.com/repos/${repository}/contents/${file}`

export const taskDescriptions: Record<string, string | undefined> = { ...publishedTaskDescriptions }
export class TaskDescriptionError extends Error {}

const githubFile = z.object({
  sha: z.string().min(1),
  encoding: z.literal('base64'),
  content: z.string(),
})

async function github(url: string, token: string, payload?: object) {
  const response = await fetch(url, {
    method: payload ? 'PUT' : 'GET',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      ...(payload && { 'Content-Type': 'application/json' }),
    },
    body: payload && JSON.stringify(payload),
  })
  if (response.status === 401) throw new TaskDescriptionError('GitHub отклонил токен. Проверьте срок его действия.')
  if (response.status === 403 || response.status === 404) {
    throw new TaskDescriptionError('Проверьте, что токен выдан для DevAcademy с правом Contents: Read and write.')
  }
  if (response.status === 409 || response.status === 422) {
    throw new TaskDescriptionError('GitHub не принял правку. Возможно, файл изменился. Проверьте актуальное описание перед повтором.')
  }
  if (!response.ok) throw new TaskDescriptionError(`Ошибка GitHub (HTTP ${response.status}). Попробуйте ещё раз.`)
  return response
}

export async function publishTaskDescription(id: string, previous: string | undefined, value: string, token: string) {
  const validated = taskDescriptionSchema.safeParse(value)
  if (!validated.success) throw new TaskDescriptionError('Введите описание длиной от 1 до 8000 символов.')
  if (!token.startsWith('github_pat_')) throw new TaskDescriptionError('Введите fine-grained токен GitHub.')
  const identity = await (await github('https://api.github.com/user', token)).json()
  if (typeof identity.login !== 'string' || identity.login.toLowerCase() !== owner.toLowerCase()) {
    throw new TaskDescriptionError('Только владелец DevAcademy может публиковать описания.')
  }

  const response = await github(`${endpoint}?ref=main`, token)
  const stored = githubFile.parse(await response.json())
  const bytes = Uint8Array.from(atob(stored.content.replace(/\s/g, '')), char => char.charCodeAt(0))
  const descriptions = taskDescriptionsSchema.parse(JSON.parse(new TextDecoder().decode(bytes)))
  if (descriptions[id] !== previous) {
    throw new TaskDescriptionError('Описание уже изменилось в GitHub. Скопируйте свой текст и дождитесь новой версии сайта.')
  }

  const text = JSON.stringify({ ...descriptions, [id]: validated.data }, null, 2) + '\n'
  const encoded = new TextEncoder().encode(text)
  const chunks: string[] = []
  for (let start = 0; start < encoded.length; start += 8192) {
    chunks.push(String.fromCharCode(...encoded.subarray(start, start + 8192)))
  }

  await github(endpoint, token, {
    message: `Уточнить описание задачи ${id}`,
    branch: 'main',
    sha: stored.sha,
    content: btoa(chunks.join('')),
  })
  taskDescriptions[id] = validated.data
  return validated.data
}
