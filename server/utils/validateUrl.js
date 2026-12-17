export function validateUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, error: 'URL is required.' };
  }

  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'URL must start with http:// or https://.' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, error: 'Please enter a valid URL (e.g., https://example.com).' };
  }
}

export function validateWebsiteInput({ name, url }) {
  if (typeof name !== 'string' || !name.trim()) {
    return { valid: false, error: 'Website name is required.' };
  }
  const trimmedName = name.trim();
  if (trimmedName.length > 60) {
    return { valid: false, error: 'Website name must be 60 characters or fewer.' };
  }

  const urlCheck = validateUrl(url);
  if (!urlCheck.valid) {
    return urlCheck;
  }

  return { valid: true, name: trimmedName, url: urlCheck.url };
}
