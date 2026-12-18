// Update this constant to change the GoalLine contact email address across the app.
export const CONTACT_EMAIL = 'play.goalline@gmail.com';
export const DEFAULT_CONTACT_SUBJECT = 'GoalLine — Inquiry';

function assembleContactAddress(): string {
  const [localPart, domainPart] = CONTACT_EMAIL.split('@');
  if (!localPart || !domainPart) return CONTACT_EMAIL;
  return `${localPart}@${domainPart}`;
}

export async function triggerContactEmail(
  subject: string = DEFAULT_CONTACT_SUBJECT,
  body?: string,
): Promise<{ copied: boolean }> {
  const address = assembleContactAddress();
  const params = [`subject=${encodeURIComponent(subject)}`];
  if (body && body.trim().length > 0) {
    params.push(`body=${encodeURIComponent(body)}`);
  }
  const mailtoHref = ['mail', 'to:', address, '?', params.join('&')].join('');

  let copied = false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(address);
      copied = true;
    }
  } catch {
    copied = false;
  }

  if (!copied && typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = address;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      textarea.style.pointerEvents = 'none';
      document.body.appendChild(textarea);
      textarea.select();
      copied = document.execCommand('copy');
      document.body.removeChild(textarea);
    } catch {
      copied = false;
    }
  }

  if (typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = mailtoHref;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return { copied };
}
