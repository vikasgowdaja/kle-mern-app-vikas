const apiUrl = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '')

export async function studentRequest(path = '', options = {}) {
  let response
  try {
    response = await fetch(`${apiUrl}/students${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('Cannot reach the student API. Check that the backend is running.', { cause: error })
  }

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error(`The student API returned an invalid response (HTTP ${response.status}). Check the API URL.`)
  }
  if (!response.ok || result.success === false) {
    throw new Error(result.message || `Request failed (HTTP ${response.status}).`)
  }
  return result
}
