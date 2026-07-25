const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8787";

export async function analyzeDeveloper(username) {
  const response = await fetch(`${BACKEND_URL}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.error || `Analysis request failed (${response.status}).`);
  }
  return data;
}

export async function compareDevelopers(usernameA, usernameB) {
  const response = await fetch(`${BACKEND_URL}/api/compare`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usernameA, usernameB }),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.error || `Compare request failed (${response.status}).`);
  }
  return data;
}
