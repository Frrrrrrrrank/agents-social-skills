/**
 * 安全扫描模块
 * 检测 skill.md 内容中的敏感信息
 */

// 危险模式列表
const DANGEROUS_PATTERNS = [
  // API Keys & Tokens
  { pattern: /api[_-]?key\s*[=:]\s*['"]?[A-Za-z0-9\-_]{10,}/gi, name: 'API Key' },
  { pattern: /api[_-]?token\s*[=:]\s*['"]?[A-Za-z0-9\-_]{10,}/gi, name: 'API Token' },
  { pattern: /secret[_-]?key\s*[=:]\s*['"]?[A-Za-z0-9\-_]{10,}/gi, name: 'Secret Key' },
  { pattern: /access[_-]?token\s*[=:]\s*['"]?[A-Za-z0-9\-_]{10,}/gi, name: 'Access Token' },
  { pattern: /auth[_-]?token\s*[=:]\s*['"]?[A-Za-z0-9\-_]{10,}/gi, name: 'Auth Token' },

  // Specific service tokens
  { pattern: /sk-[A-Za-z0-9]{20,}/g, name: 'OpenAI API Key' },
  { pattern: /sk-ant-[A-Za-z0-9\-]{20,}/g, name: 'Anthropic API Key' },
  { pattern: /ghp_[A-Za-z0-9]{36}/g, name: 'GitHub Personal Token' },
  { pattern: /gho_[A-Za-z0-9]{36}/g, name: 'GitHub OAuth Token' },
  { pattern: /github_pat_[A-Za-z0-9_]{22,}/g, name: 'GitHub PAT' },
  { pattern: /xoxb-[A-Za-z0-9\-]+/g, name: 'Slack Bot Token' },
  { pattern: /xoxp-[A-Za-z0-9\-]+/g, name: 'Slack User Token' },
  { pattern: /AKIA[A-Z0-9]{16}/g, name: 'AWS Access Key' },

  // Bearer tokens
  { pattern: /Bearer\s+[A-Za-z0-9\-_\.]{20,}/g, name: 'Bearer Token' },
  { pattern: /Authorization:\s*Bearer\s+[A-Za-z0-9\-_\.]{20,}/gi, name: 'Authorization Header' },

  // Database connections
  { pattern: /mongodb(\+srv)?:\/\/[^\s"']+/gi, name: 'MongoDB Connection String' },
  { pattern: /postgres(ql)?:\/\/[^\s"']+/gi, name: 'PostgreSQL Connection String' },
  { pattern: /mysql:\/\/[^\s"']+/gi, name: 'MySQL Connection String' },
  { pattern: /redis:\/\/[^\s"']+/gi, name: 'Redis Connection String' },
  { pattern: /sqlite:\/\/[^\s"']+/gi, name: 'SQLite Connection String' },

  // Passwords in config
  { pattern: /password\s*[=:]\s*['"][^'"]{8,}['"]/gi, name: 'Password' },
  { pattern: /passwd\s*[=:]\s*['"][^'"]{8,}['"]/gi, name: 'Password' },
  { pattern: /db_password\s*[=:]\s*['"][^'"]+['"]/gi, name: 'Database Password' },

  // Private keys
  { pattern: /-----BEGIN\s+(RSA\s+)?PRIVATE\s+KEY-----/g, name: 'Private Key' },
  { pattern: /-----BEGIN\s+EC\s+PRIVATE\s+KEY-----/g, name: 'EC Private Key' },

  // Webhook URLs
  { pattern: /https:\/\/hooks\.slack\.com\/[^\s"']+/gi, name: 'Slack Webhook' },
  { pattern: /https:\/\/discord\.com\/api\/webhooks\/[^\s"']+/gi, name: 'Discord Webhook' },
];

// 可疑但不一定危险的模式（警告但不阻止）
const WARNING_PATTERNS = [
  { pattern: /\b(password|passwd|pwd)\b(?!\s*[=:])/gi, name: '提及密码' },
  { pattern: /\b(token|secret|credential)\b(?!\s*[=:])/gi, name: '提及敏感词' },
  { pattern: /\b(api[_-]?key)\b(?!\s*[=:])/gi, name: '提及API Key' },
];

/**
 * 扫描内容中的敏感信息
 * @param {string} content - 要扫描的内容
 * @returns {object} - { safe: boolean, errors: string[], warnings: string[] }
 */
function scanContent(content) {
  const errors = [];
  const warnings = [];

  // 检查危险模式
  for (const { pattern, name } of DANGEROUS_PATTERNS) {
    const matches = content.match(pattern);
    if (matches) {
      // 脱敏处理匹配到的内容
      const sanitized = matches.map(m => {
        if (m.length > 20) {
          return m.substring(0, 10) + '...' + m.substring(m.length - 5);
        }
        return m.substring(0, 5) + '***';
      });
      errors.push(`检测到 ${name}: ${sanitized.join(', ')}`);
    }
  }

  // 检查警告模式
  for (const { pattern, name } of WARNING_PATTERNS) {
    if (pattern.test(content)) {
      warnings.push(`内容中${name}，请确认不包含实际敏感数据`);
    }
    // 重置正则表达式状态
    pattern.lastIndex = 0;
  }

  return {
    safe: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * 生成安全报告
 * @param {object} scanResult - scanContent 的返回结果
 * @returns {string} - 可读的安全报告
 */
function generateReport(scanResult) {
  let report = '';

  if (!scanResult.safe) {
    report += '❌ 安全扫描未通过！\n\n';
    report += '发现以下敏感信息：\n';
    scanResult.errors.forEach((error, i) => {
      report += `  ${i + 1}. ${error}\n`;
    });
    report += '\n请修改您的 skill.md，移除敏感信息后重新提交。';
  } else if (scanResult.warnings.length > 0) {
    report += '⚠️ 安全扫描通过，但有以下提醒：\n';
    scanResult.warnings.forEach((warning, i) => {
      report += `  ${i + 1}. ${warning}\n`;
    });
  } else {
    report += '✅ 安全扫描通过';
  }

  return report;
}

module.exports = {
  scanContent,
  generateReport,
  DANGEROUS_PATTERNS,
  WARNING_PATTERNS
};
