export type PasswordRule = {
  message: string;
  isValid: boolean;
};

export function validateNewPassword(password: string): PasswordRule[] {
  const rules: PasswordRule[] = [];

  rules.push({
    message: 'At least 10 characters',
    isValid: password.length >= 10,
  });

  rules.push({
    message: 'At least one uppercase letter',
    isValid: /[A-Z]/.test(password),
  });

  rules.push({
    message: 'At least one lowercase letter',
    isValid: /[a-z]/.test(password),
  });

  rules.push({
    message: 'At least one number',
    isValid: /[0-9]/.test(password),
  });

  rules.push({
    message: 'At least one special character (@#$*&)',
    isValid: /[@#$*&]/.test(password),
  });

  const charCounts: Record<string, number> = {};
  let repetitionValid = true;
  for (const char of password) {
    charCounts[char] = (charCounts[char] || 0) + 1;
    if (charCounts[char] > 2) {
      repetitionValid = false;
      break;
    }
  }
  rules.push({
    message: 'No character repeated more than twice',
    isValid: repetitionValid,
  });

  const lower = password.toLowerCase();
  const sequences = ['0123', '1234', 'abcd', 'qwer', 'asdf', 'zxcv'];
  const hasSequence = sequences.some((seq) => lower.includes(seq));
  rules.push({
    message: 'No sequences like 0123, abcd, qwer, asdf, zxcv',
    isValid: !hasSequence,
  });

  return rules;
}
