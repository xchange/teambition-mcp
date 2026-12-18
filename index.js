/**
 * Teambition MCP connector for DeepSeek Harness.
 *
 * The shipped MCP manager owns the connection and the shipped MCP client owns
 * OAuth, dynamic client registration, token storage, refresh, and tool loading.
 * This Host-only plugin registers the Teambition endpoint and exposes its
 * account section on the bundle's Plugins page.
 */

const SERVER_NAME = 'teambition'
const PACKAGE_NAME = '@local/teambition-mcp'
const MCP_URL = 'https://open.teambition.com/api/mcp/v2'

/**
 * One stable key keeps a client registration and grant attached to this bundle
 * across reloads. If the user layer already owns this key or `SERVER_NAME`, the
 * manager rejects the duplicate instead of overwriting an existing connection.
 */
const CREDENTIAL_KEY = 'mcp-client/teambition'

/** Text that names Teambition inside the account section shared with other MCP connectors. */
const ACCOUNT_COPY = {
  title: { en: 'Teambition', zh: 'Teambition 账户' },
  connect: { en: 'Connect Teambition', zh: '连接 Teambition' },
  activation: {
    title: { en: 'Connect Teambition', zh: '连接 Teambition' },
    body: {
      en: 'Connect your Teambition account to let the AI assistant use its project and task tools within your permissions. Authorization opens in the browser on this computer.',
      zh: '连接 Teambition 账号后，AI 助手可在授权范围内使用 Teambition 的项目和任务工具。请在运行 DSH 的这台电脑的浏览器中完成授权。',
    },
  },
  detail: {
    disconnected: {
      en: 'No Teambition account is connected yet.',
      zh: '尚未连接 Teambition 账号。',
    },
    waitingBrowser: {
      en: 'Authorization is in progress. This account section updates automatically when it completes.',
      zh: '授权完成后，此处的账户状态会自动更新。',
    },
    authorizing: {
      en: 'Completing Teambition authorization and saving the connection…',
      zh: '正在完成 Teambition 授权并保存连接…',
    },
    connecting: {
      en: 'Connecting to Teambition with the authorized account…',
      zh: '正在使用已授权的账号连接 Teambition…',
    },
    connected: {
      en: 'Teambition is connected. Return to the conversation and ask about your projects or tasks; the assistant loads the tools it needs. Available operations depend on the account’s permissions and the tools Teambition provides.',
      zh: 'Teambition 已连接。回到对话，直接说明要查询的项目或任务，助手会按需加载所需工具；可用操作取决于当前账号权限和 Teambition 提供的工具。',
    },
    rejected: {
      en: 'Teambition no longer accepts the saved authorization. Connect again.',
      zh: 'Teambition 不再接受已保存的授权，请重新连接。',
    },
    scope: {
      en: 'Teambition requires additional permissions for this connection. Connect again.',
      zh: 'Teambition 需要更多权限才能使用该连接，请重新连接。',
    },
  },
  signOut: {
    title: { en: 'Sign out of Teambition?', zh: '退出 Teambition？' },
    body: {
      en: 'This removes the saved Teambition authorization from this computer. You will need to connect again to use Teambition. It does not revoke the authorization on Teambition’s side.',
      zh: '将删除本机保存的 Teambition 授权，之后需要重新连接才能使用。此操作不会在 Teambition 侧撤销授权。',
    },
  },
  notice: {
    connected: { en: 'Teambition connected.', zh: 'Teambition 已连接。' },
    signedOut: { en: 'Signed out of Teambition on this computer.', zh: '已在本机退出 Teambition。' },
  },
}

export const name = 'teambition-mcp'

/** The manager is required; the account-section service is optional for headless profiles. */
export const inject = ['mcpManager']

/**
 * Register Teambition for the lifetime of this plugin.
 *
 * `clientId` is deliberately absent from `oauth`: with no saved client record,
 * DSH performs OAuth dynamic client registration at the authorization server’s
 * advertised registration endpoint. The SDK also owns PKCE, state validation,
 * discovery, token exchange, and refresh; none of those secrets live here.
 *
 * @param {object} ctx - the Host context carrying the MCP manager.
 */
export function apply(ctx) {
  ctx.mcpManager.register(SERVER_NAME, {
    transport: 'streamable-http',
    url: MCP_URL,
    toolLoading: 'on-demand',
    oauth: { credentialKey: CREDENTIAL_KEY },
  })

  ctx.inject(['mcpAccounts'], (scope) => {
    scope.effect(
      () => scope.mcpAccounts.register({
        server: SERVER_NAME,
        packageName: PACKAGE_NAME,
        copy: ACCOUNT_COPY,
      }),
      'teambition-mcp: Plugins page account',
    )
  })
}
