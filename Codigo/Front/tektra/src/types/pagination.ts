export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  first: boolean
  last: boolean
}

export function parsePageResponse<T>(data: unknown): PageResponse<T> {
  if (data && typeof data === 'object' && Array.isArray((data as PageResponse<T>).content)) {
    const page = data as PageResponse<T>
    return {
      content: page.content,
      totalElements: page.totalElements ?? page.content.length,
      totalPages: page.totalPages ?? 1,
      number: page.number ?? 0,
      size: page.size ?? page.content.length,
      first: page.first ?? true,
      last: page.last ?? true,
    }
  }
  if (Array.isArray(data)) {
    const arr = data as T[]
    return {
      content: arr,
      totalElements: arr.length,
      totalPages: 1,
      number: 0,
      size: arr.length,
      first: true,
      last: true,
    }
  }
  return {
    content: [],
    totalElements: 0,
    totalPages: 0,
    number: 0,
    size: 0,
    first: true,
    last: true,
  }
}

export async function fetchAllPages<T>(
  fetchPage: (page: number, size: number) => Promise<PageResponse<T>>,
  pageSize = 500,
): Promise<T[]> {
  const all: T[] = []
  let page = 0
  let totalPages = 1
  while (page < totalPages) {
    const result = await fetchPage(page, pageSize)
    all.push(...result.content)
    totalPages = Math.max(result.totalPages, 1)
    page += 1
  }
  return all
}
