# 授权与 DCR 流程

插件把 Teambition 公有云入口、稳定的凭证键和按需加载策略注册到 `ctx.mcpManager`，并通过 `ctx.mcpAccounts` 把账户区挂到本 bundle 的插件详情。OAuth 业务由 DSH `0.3.0-rc.3` 的 MCP 客户端实现；本插件不自行实现或绕过它。

## 端点与配置

| 项目 | 值或来源 |
| --- | --- |
| MCP Server | `https://open.teambition.com/api/mcp/v2`，Streamable HTTP |
| 服务端名称 / 工具命名空间 | `teambition`，远程工具以 `mcp__teambition__` 开头 |
| OAuth Server | 从受保护资源元数据获得：`https://account.teambition.com` |
| 授权地址 | 从 OAuth Server 元数据获得：`https://account.teambition.com/oauth2/mcp/authorize` |
| 令牌地址 | 从 OAuth Server 元数据获得：`https://account.teambition.com/oauth2/mcp/token` |
| 动态客户端注册地址 | 从 OAuth Server 元数据获得：`https://account.teambition.com/oauth2/mcp/register` |
| 客户端 ID | **不配置**；首次显式授权且没有已保存客户端记录时，由 DSH 动态注册并保存 |
| 凭证记录键 | `mcp-client/teambition`（只指定记录位置，不含任何秘密） |
| 工具加载 | `on-demand` |

`index.js` 中的 `oauth` 只有 `credentialKey`，没有 `clientId`，也没有静态 `Authorization` 头。这是启用 DCR 的关键：MCP SDK 发现授权服务器后，如果本地没有已保存的客户端信息，会向元数据中的 `registration_endpoint` 注册客户端，再保存返回的信息。

## 授权流程

1. 点击 **连接 Teambition** 后，DSH 的 `mcpManager.startAuthorization('teambition')` 启动显式授权；插件页通过宿主自带的账户组件发起该操作并打开授权页。
2. DSH 在不带令牌的情况下探测 MCP 端点，收到 `401` 和 `WWW-Authenticate` 中的 `resource_metadata` 地址。对公开端点的实测指向 `https://open.teambition.com/.well-known/oauth-protected-resource/api/mcp/v2`。
3. DSH 读取受保护资源元数据，得到 `authorization_servers` 和权限范围。实测声明的范围为 `user:read project:read project:write task:read task:write dingtalk:read`；本插件不额外收窄或扩大范围。
4. DSH 读取授权服务器的 `.well-known/oauth-authorization-server` 元数据，确认其支持授权码流程、刷新令牌、`none` 客户端认证和 `S256` PKCE，并从元数据中取得授权、令牌和注册地址。插件不硬编码这些 OAuth 端点，因此服务端更新元数据时无需为此改代码。
5. DSH 的 MCP SDK 在需要时动态注册客户端：向元数据公布的注册地址发送 `client_name: "DeepSeek Harness"`、回环重定向 URI、`grant_types: ["authorization_code", "refresh_token"]`、`response_types: ["code"]`、`token_endpoint_auth_method: "none"`，以及从服务端挑战中解析出的 `scope`。向公开注册端点发出的核验请求返回 `201` 和 `client_id`，`application_type` 为 `native`；该端点不需要预注册的客户端 ID。实际 DSH 授权启动时也在本机凭证库新增了一条 `mcp-client/teambition-client-…` 记录。
6. DSH 生成 PKCE 验证码与 `state`，在浏览器中完成 Teambition 登录和同意授权，通过本机回环回调用授权码换取令牌。DSH 校验授权响应中的 issuer（实测授权服务器声明支持该参数），并把令牌和刷新令牌存入 DSH 凭证库。
7. 连接与工具调用只读取已提交的本地授权，过期时使用刷新令牌。插件代码、`package.json` 与本地 bundle 补丁均不含令牌；SDK 的诊断会遮蔽授权码、验证码、令牌与客户端秘密。

> [!NOTE]
> `https://account.teambition.com/.well-known/oauth-authorization-server` 还公布了 `revocation_endpoint`，但 DSH 的退出登录行为是删除本地授权，不调用该端点。需要真正撤销授权时，请在 Teambition 的账号或应用授权管理中处理。

## DSH 宿主行为与限制

- 自动打开授权页与成功通知只发生在**发起该操作的浏览器**。授权状态由 Host 共享，其他浏览器也能看到当前账户状态；若原浏览器的自动打开被拦截，可在任意已打开 DSH 窗口的账户区点击 **打开授权页面** 继续。取消操作不会自动关闭已经打开的 Teambition 授权页。
- 回调 URI 的 origin 来自 DSH 的 WebServer，路径由稳定凭证键派生。改变监听地址或端口后，下次授权会把新的重定向 URI 视为新客户端并重新做 DCR；旧客户端记录可能保留。不要把随机端口用作长期回调地址。
- DSH 的客户端注册记录与授权绑定到 MCP 端点、OAuth 配置范围和可信授权服务器。改变 MCP 地址或配置的客户端 ID 会使既有授权不再匹配。
- 已连接时重新授权，旧授权在新授权成功提交前保留；重新授权失败或取消不会撤销旧授权。在本机退出登录或切换权限范围后，按账户区提示重新连接。
- 账户区状态由 `mcp-manager/status` 事件驱动。插件的 `waiting-browser` 提示仅说明「授权完成后自动更新」，不重复宿主固定的「请在本机浏览器完成授权」提示。
- 本插件面向 Teambition 公有云入口。私有部署、额外的客户端元数据要求，或非 `S256` 的授权服务，尚未在此版本中做端到端验证。

## 实测范围

2026-12-18 在 DSH `0.3.0-rc.3` Desktop 上核对：

- OAuth 发现元数据与 MCP 的 `401` 挑战、受保护资源元数据相符；
- 使用 DSH 配置中的回环重定向 URI 调用公开注册端点成功（`201`）；
- 在运行中的 DSH 上，真实账户注册表显示初始未连接；通过其 `connect` 操作启动授权后进入 `waiting-browser`，授权 URL 指向 `https://account.teambition.com/oauth2/mcp/authorize`，并新增客户端注册记录；取消后回到 `waiting-authorization/missing`，没有授权记录（grant）。

未进行真实 Teambition 登录、授权码交换、令牌刷新和业务工具调用，这些需要账号持有人操作并在真实授权下验收。
